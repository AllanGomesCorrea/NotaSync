import { UserPublic } from "../../../domain/entities";
import { IUserRepository } from "../../../domain/repositories";

interface ListUsersOutput {
  users: UserPublic[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export class ListUsersUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(page: number, limit: number): Promise<ListUsersOutput> {
    const { users, total } = await this.userRepository.findAll(page, limit);
    return {
      users,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
