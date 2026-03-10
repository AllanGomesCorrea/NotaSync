import { UserPublic } from "../../../domain/entities";
import { IUserRepository } from "../../../domain/repositories";
import { PasswordHasher } from "../../../infrastructure/security/PasswordHasher";
import { AppError } from "../../../shared/errors/AppError";

interface CreateUserInput {
  name: string;
  email: string;
  password: string;
}

export class CreateUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(input: CreateUserInput): Promise<UserPublic> {
    const existing = await this.userRepository.findByEmail(input.email);
    if (existing) {
      throw AppError.conflict("E-mail já cadastrado");
    }

    const passwordHash = await this.passwordHasher.hash(input.password);

    return this.userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });
  }
}
