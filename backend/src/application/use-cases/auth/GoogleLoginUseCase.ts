import { IUserRepository } from "../../../domain/repositories";
import { JwtService } from "../../../infrastructure/security/JwtService";
import { AppError } from "../../../shared/errors/AppError";
import { loginAttemptsTotal } from "../../../shared/metrics";

interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified: boolean;
  name: string;
  picture?: string;
}

interface GoogleLoginOutput {
  accessToken: string;
  refreshToken: string;
  user: { id: string; name: string; email: string; role: string };
  isNewUser: boolean;
}

export class GoogleLoginUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly jwtService: JwtService,
  ) {}

  async execute(googleAccessToken: string): Promise<GoogleLoginOutput> {
    const googleUser = await this.fetchGoogleUserInfo(googleAccessToken);

    let isNewUser = false;
    let user = await this.userRepository.findByGoogleId(googleUser.sub);

    if (!user) {
      user = await this.userRepository.findByEmail(googleUser.email);
      if (user) {
        await this.userRepository.update(user.id, { googleId: googleUser.sub });
        user = await this.userRepository.findById(user.id);
      }
    }

    if (!user) {
      const created = await this.userRepository.create({
        name: googleUser.name || googleUser.email.split("@")[0],
        email: googleUser.email,
        googleId: googleUser.sub,
        passwordHash: null,
      });
      user = await this.userRepository.findById(created.id);
      isNewUser = true;
    }

    if (!user) {
      throw AppError.internal("Falha ao criar/obter usuário");
    }

    if (!user.isActive) {
      loginAttemptsTotal.inc({ method: "google", status: "blocked" });
      throw AppError.forbidden("Sua conta está desativada. Contate o administrador.");
    }

    loginAttemptsTotal.inc({ method: "google", status: "success" });

    const tokenPayload = { userId: user.id, role: user.role };
    const accessToken = this.jwtService.generateAccessToken(tokenPayload);
    const refreshToken = this.jwtService.generateRefreshToken(tokenPayload);

    return {
      accessToken,
      refreshToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      isNewUser,
    };
  }

  private async fetchGoogleUserInfo(accessToken: string): Promise<GoogleUserInfo> {
    const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      throw AppError.unauthorized("Token Google inválido ou expirado");
    }

    const data = await res.json() as GoogleUserInfo;

    if (!data.email || !data.sub) {
      throw AppError.unauthorized("Token Google não contém informações necessárias");
    }

    if (!data.email_verified) {
      throw AppError.unauthorized("E-mail do Google não está verificado");
    }

    return data;
  }
}
