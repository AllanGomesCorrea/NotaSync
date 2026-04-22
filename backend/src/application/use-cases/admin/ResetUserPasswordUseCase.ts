import { IUserRepository } from "../../../domain/repositories";
import { UserPublic } from "../../../domain/entities";
import { PasswordHasher } from "../../../infrastructure/security/PasswordHasher";
import { AppError } from "../../../shared/errors/AppError";
import { UserRole } from "../../../domain/enums";

export class ResetUserPasswordUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(targetUserId: string, newPassword: string): Promise<UserPublic> {
    if (!newPassword || newPassword.length < 6) {
      throw AppError.badRequest("A nova senha deve ter no mínimo 6 caracteres");
    }

    const user = await this.userRepository.findById(targetUserId);
    if (!user) {
      throw AppError.notFound("Usuário não encontrado");
    }

    if (user.role === UserRole.SUPER_ADMIN) {
      throw AppError.forbidden("Não é permitido resetar a senha de um Super Admin");
    }

    const passwordHash = await this.passwordHasher.hash(newPassword);
    return this.userRepository.update(targetUserId, { passwordHash });
  }
}
