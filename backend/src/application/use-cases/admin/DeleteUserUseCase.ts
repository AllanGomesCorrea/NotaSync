import { IUserRepository } from "../../../domain/repositories";
import { AppError } from "../../../shared/errors/AppError";
import { UserRole } from "../../../domain/enums";

export class DeleteUserUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(targetUserId: string): Promise<void> {
    const user = await this.userRepository.findById(targetUserId);
    if (!user) {
      throw AppError.notFound("Usuário não encontrado");
    }

    if (user.role === UserRole.SUPER_ADMIN) {
      throw AppError.forbidden("Não é permitido excluir um Super Admin");
    }

    await this.userRepository.delete(targetUserId);
  }
}
