import { describe, it, expect, vi, beforeEach } from "vitest";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test_db";
process.env.JWT_ACCESS_SECRET = "test-access-secret-min-32-chars-long!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-min-32-chars-long!";

import { DeleteUserUseCase } from "../application/use-cases/admin/DeleteUserUseCase";
import { IUserRepository } from "../domain/repositories";
import { UserRole } from "../domain/enums";
import { User } from "../domain/entities";

function mockUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-1",
    name: "Test User",
    email: "test@test.com",
    passwordHash: "hashed",
    googleId: null,
    role: UserRole.USER,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function createMockRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    findById: vi.fn().mockResolvedValue(mockUser()),
    findByEmail: vi.fn(),
    findByGoogleId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    findAll: vi.fn(),
    count: vi.fn(),
    toggleActive: vi.fn(),
    delete: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe("DeleteUserUseCase", () => {
  let useCase: DeleteUserUseCase;
  let repo: IUserRepository;

  beforeEach(() => {
    repo = createMockRepo();
    useCase = new DeleteUserUseCase(repo);
  });

  it("should delete a regular user", async () => {
    await useCase.execute("user-1");

    expect(repo.delete).toHaveBeenCalledWith("user-1");
  });

  it("should throw 404 if user not found", async () => {
    repo = createMockRepo({ findById: vi.fn().mockResolvedValue(null) });
    useCase = new DeleteUserUseCase(repo);

    await expect(useCase.execute("nonexistent")).rejects.toThrow("Usuário não encontrado");
  });

  it("should throw 403 when trying to delete a SUPER_ADMIN", async () => {
    repo = createMockRepo({
      findById: vi.fn().mockResolvedValue(mockUser({ role: UserRole.SUPER_ADMIN })),
    });
    useCase = new DeleteUserUseCase(repo);

    await expect(useCase.execute("admin-1")).rejects.toThrow("Não é permitido excluir um Super Admin");
  });
});
