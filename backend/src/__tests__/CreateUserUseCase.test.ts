import { describe, it, expect, vi, beforeEach } from "vitest";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test_db";
process.env.JWT_ACCESS_SECRET = "test-access-secret-min-32-chars-long!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-min-32-chars-long!";

import { CreateUserUseCase } from "../application/use-cases/user/CreateUserUseCase";
import { PasswordHasher } from "../infrastructure/security/PasswordHasher";
import { IUserRepository } from "../domain/repositories";
import { UserRole } from "../domain/enums";

function createMockUserRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    findById: vi.fn(),
    findByEmail: vi.fn().mockResolvedValue(null),
    findByGoogleId: vi.fn(),
    create: vi.fn().mockImplementation((data) => ({
      id: "new-user-id",
      name: data.name,
      email: data.email,
      role: UserRole.USER,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    })),
    update: vi.fn(),
    findAll: vi.fn(),
    count: vi.fn(),
    toggleActive: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

describe("CreateUserUseCase", () => {
  let useCase: CreateUserUseCase;
  let userRepo: IUserRepository;
  const hasher = new PasswordHasher();

  beforeEach(() => {
    userRepo = createMockUserRepo();
    useCase = new CreateUserUseCase(userRepo, hasher);
  });

  it("should create a new user", async () => {
    const result = await useCase.execute({
      name: "John Doe",
      email: "john@test.com",
      password: "password123",
    });

    expect(result.id).toBe("new-user-id");
    expect(result.name).toBe("John Doe");
    expect(result.email).toBe("john@test.com");
    expect(userRepo.create).toHaveBeenCalled();
  });

  it("should throw on duplicate email", async () => {
    userRepo = createMockUserRepo({
      findByEmail: vi.fn().mockResolvedValue({
        id: "existing",
        email: "john@test.com",
      }),
    });
    useCase = new CreateUserUseCase(userRepo, hasher);

    await expect(
      useCase.execute({
        name: "John",
        email: "john@test.com",
        password: "password123",
      }),
    ).rejects.toThrow("E-mail já cadastrado");
  });
});
