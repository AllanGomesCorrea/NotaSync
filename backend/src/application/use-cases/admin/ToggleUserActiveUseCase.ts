import { IUserRepository } from "../../../domain/repositories";
import { UserPublic } from "../../../domain/entities";
import { AppError } from "../../../shared/errors/AppError";
import { UserRole } from "../../../domain/enums";

export class ToggleUserActiveUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(targetUserId: string, isActive: boolean): Promise<UserPublic> {
    const user = await this.userRepository.findById(targetUserId);
    if (!user) {
      throw AppError.notFound("Usuário não encontrado");
    }

    if (user.role === UserRole.SUPER_ADMIN) {
      throw AppError.forbidden("Não é permitido desativar um Super Admin");
    }

    return this.userRepository.toggleActive(targetUserId, isActive);
  }
}
