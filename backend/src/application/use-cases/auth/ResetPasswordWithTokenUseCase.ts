import crypto from "crypto";
import { IUserRepository } from "../../../domain/repositories";
import { JwtService } from "../../../infrastructure/security/JwtService";
import { PasswordHasher } from "../../../infrastructure/security/PasswordHasher";
import { AppError } from "../../../shared/errors/AppError";

export class ResetPasswordWithTokenUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly jwtService: JwtService,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(token: string, newPassword: string): Promise<void> {
    if (!newPassword || newPassword.length < 6) {
      throw AppError.badRequest("A nova senha deve ter no mínimo 6 caracteres");
    }

    let payload: { userId: string; fp: string };
    try {
      payload = this.jwtService.verifyResetToken(token);
    } catch {
      throw AppError.unauthorized("Link de redefinição inválido ou expirado");
    }

    const user = await this.userRepository.findById(payload.userId);
    if (!user || !user.isActive) {
      throw AppError.unauthorized("Link de redefinição inválido ou expirado");
    }

    if (!user.passwordHash) {
      throw AppError.badRequest("Esta conta usa login pelo Google e não possui senha para redefinir");
    }

    const currentFp = crypto
      .createHash("sha256")
      .update(user.passwordHash)
      .digest("hex")
      .slice(0, 16);

    if (currentFp !== payload.fp) {
      throw AppError.unauthorized("Este link já foi utilizado ou a senha já foi alterada");
    }

    const hash = await this.passwordHasher.hash(newPassword);
    await this.userRepository.update(user.id, { passwordHash: hash });
  }
}
