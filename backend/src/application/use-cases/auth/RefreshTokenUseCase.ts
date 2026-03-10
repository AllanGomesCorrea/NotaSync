import { IUserRepository } from "../../../domain/repositories";
import { JwtService } from "../../../infrastructure/security/JwtService";
import { AppError } from "../../../shared/errors/AppError";

interface RefreshOutput {
  accessToken: string;
  refreshToken: string;
}

export class RefreshTokenUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly jwtService: JwtService,
  ) {}

  async execute(currentRefreshToken: string): Promise<RefreshOutput> {
    let payload;
    try {
      payload = this.jwtService.verifyRefreshToken(currentRefreshToken);
    } catch {
      throw AppError.unauthorized("Refresh token inválido ou expirado");
    }

    const user = await this.userRepository.findById(payload.userId);
    if (!user) {
      throw AppError.unauthorized("Usuário não encontrado");
    }

    const tokenPayload = { userId: user.id, role: user.role };
    return {
      accessToken: this.jwtService.generateAccessToken(tokenPayload),
      refreshToken: this.jwtService.generateRefreshToken(tokenPayload),
    };
  }
}
