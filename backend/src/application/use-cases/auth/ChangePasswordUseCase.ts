import { IUserRepository } from "../../../domain/repositories";
import { PasswordHasher } from "../../../infrastructure/security/PasswordHasher";
import { AppError } from "../../../shared/errors/AppError";

interface ChangePasswordInput {
  userId: string;
  currentPassword: string;
  newPassword: string;
}

export class ChangePasswordUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(input: ChangePasswordInput): Promise<void> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw AppError.notFound("Usuário não encontrado");
    }

    const isValid = await this.passwordHasher.compare(
      input.currentPassword,
      user.passwordHash,
    );
    if (!isValid) {
      throw AppError.badRequest("Senha atual incorreta");
    }

    const newHash = await this.passwordHasher.hash(input.newPassword);
    await this.userRepository.update(user.id, { passwordHash: newHash });
  }
}
