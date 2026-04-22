import { IUserRepository } from "../../../domain/repositories";
import { PasswordHasher } from "../../../infrastructure/security/PasswordHasher";
import { JwtService } from "../../../infrastructure/security/JwtService";
import { AppError } from "../../../shared/errors/AppError";
import { loginAttemptsTotal } from "../../../shared/metrics";

interface LoginInput {
  email: string;
  password: string;
}

interface LoginOutput {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export class LoginUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly jwtService: JwtService,
  ) {}

  async execute(input: LoginInput): Promise<LoginOutput> {
    const user = await this.userRepository.findByEmail(input.email);
    if (!user) {
      loginAttemptsTotal.inc({ method: "email", status: "failure" });
      throw AppError.unauthorized("E-mail ou senha inválidos");
    }

    if (!user.passwordHash) {
      loginAttemptsTotal.inc({ method: "email", status: "failure" });
      throw AppError.unauthorized("Esta conta usa login pelo Google. Use o botão 'Entrar com Google'.");
    }

    const passwordValid = await this.passwordHasher.compare(
      input.password,
      user.passwordHash,
    );
    if (!passwordValid) {
      loginAttemptsTotal.inc({ method: "email", status: "failure" });
      throw AppError.unauthorized("E-mail ou senha inválidos");
    }

    if (!user.isActive) {
      loginAttemptsTotal.inc({ method: "email", status: "blocked" });
      throw AppError.forbidden("Sua conta está desativada. Contate o administrador.");
    }

    loginAttemptsTotal.inc({ method: "email", status: "success" });

    const tokenPayload = { userId: user.id, role: user.role };
    const accessToken = this.jwtService.generateAccessToken(tokenPayload);
    const refreshToken = this.jwtService.generateRefreshToken(tokenPayload);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}
