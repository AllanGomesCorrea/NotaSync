import { UserPublic } from "../../../domain/entities";
import { IUserRepository } from "../../../domain/repositories";
import { AppError } from "../../../shared/errors/AppError";

export class GetUserProfileUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(userId: string): Promise<UserPublic> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw AppError.notFound("Usuário não encontrado");
    }

    const { passwordHash: _, ...publicUser } = user;
    return publicUser as UserPublic;
  }
}
