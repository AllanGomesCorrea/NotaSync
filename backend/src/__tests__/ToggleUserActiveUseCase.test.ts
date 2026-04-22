import { describe, it, expect, vi, beforeEach } from "vitest";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test_db";
process.env.JWT_ACCESS_SECRET = "test-access-secret-min-32-chars-long!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-min-32-chars-long!";

import { ToggleUserActiveUseCase } from "../application/use-cases/admin/ToggleUserActiveUseCase";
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
    toggleActive: vi.fn().mockImplementation((_id, isActive) => ({
      ...mockUser(),
      isActive,
    })),
    delete: vi.fn(),
    ...overrides,
  };
}

describe("ToggleUserActiveUseCase", () => {
  let useCase: ToggleUserActiveUseCase;
  let repo: IUserRepository;

  beforeEach(() => {
    repo = createMockRepo();
    useCase = new ToggleUserActiveUseCase(repo);
  });

  it("should deactivate a regular user", async () => {
    const result = await useCase.execute("user-1", false);

    expect(result.isActive).toBe(false);
    expect(repo.toggleActive).toHaveBeenCalledWith("user-1", false);
  });

  it("should reactivate a deactivated user", async () => {
    repo = createMockRepo({
      findById: vi.fn().mockResolvedValue(mockUser({ isActive: false })),
    });
    useCase = new ToggleUserActiveUseCase(repo);

    const result = await useCase.execute("user-1", true);

    expect(result.isActive).toBe(true);
    expect(repo.toggleActive).toHaveBeenCalledWith("user-1", true);
  });

  it("should throw 404 if user not found", async () => {
    repo = createMockRepo({ findById: vi.fn().mockResolvedValue(null) });
    useCase = new ToggleUserActiveUseCase(repo);

    await expect(useCase.execute("nonexistent", false)).rejects.toThrow("Usuário não encontrado");
  });

  it("should throw 403 when trying to deactivate a SUPER_ADMIN", async () => {
    repo = createMockRepo({
      findById: vi.fn().mockResolvedValue(mockUser({ role: UserRole.SUPER_ADMIN })),
    });
    useCase = new ToggleUserActiveUseCase(repo);

    await expect(useCase.execute("admin-1", false)).rejects.toThrow("Não é permitido desativar um Super Admin");
  });
});
