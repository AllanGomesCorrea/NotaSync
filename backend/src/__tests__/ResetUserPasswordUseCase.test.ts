import { describe, it, expect, vi, beforeEach } from "vitest";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test_db";
process.env.JWT_ACCESS_SECRET = "test-access-secret-min-32-chars-long!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-min-32-chars-long!";

import { ResetUserPasswordUseCase } from "../application/use-cases/admin/ResetUserPasswordUseCase";
import { IUserRepository } from "../domain/repositories";
import { PasswordHasher } from "../infrastructure/security/PasswordHasher";
import { UserRole } from "../domain/enums";
import { User, UserPublic } from "../domain/entities";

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

function toPublic(u: User): UserPublic {
  return { id: u.id, name: u.name, email: u.email, role: u.role, isActive: u.isActive, createdAt: u.createdAt, updatedAt: u.updatedAt };
}

function createMockRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  const user = mockUser();
  return {
    findById: vi.fn().mockResolvedValue(user),
    findByEmail: vi.fn(),
    findByGoogleId: vi.fn(),
    create: vi.fn(),
    update: vi.fn().mockResolvedValue(toPublic(user)),
    findAll: vi.fn(),
    count: vi.fn(),
    toggleActive: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

function createMockHasher(): PasswordHasher {
  const hasher = new PasswordHasher();
  vi.spyOn(hasher, "hash").mockResolvedValue("new-hashed-password");
  return hasher;
}

describe("ResetUserPasswordUseCase", () => {
  let useCase: ResetUserPasswordUseCase;
  let repo: IUserRepository;
  let hasher: PasswordHasher;

  beforeEach(() => {
    repo = createMockRepo();
    hasher = createMockHasher();
    useCase = new ResetUserPasswordUseCase(repo, hasher);
  });

  it("should reset password for a regular user", async () => {
    await useCase.execute("user-1", "newpassword123");

    expect(hasher.hash).toHaveBeenCalledWith("newpassword123");
    expect(repo.update).toHaveBeenCalledWith("user-1", { passwordHash: "new-hashed-password" });
  });

  it("should throw 404 if user not found", async () => {
    repo = createMockRepo({ findById: vi.fn().mockResolvedValue(null) });
    useCase = new ResetUserPasswordUseCase(repo, hasher);

    await expect(useCase.execute("nonexistent", "newpass123")).rejects.toThrow("Usuário não encontrado");
  });

  it("should throw 403 when trying to reset SUPER_ADMIN password", async () => {
    repo = createMockRepo({
      findById: vi.fn().mockResolvedValue(mockUser({ role: UserRole.SUPER_ADMIN })),
    });
    useCase = new ResetUserPasswordUseCase(repo, hasher);

    await expect(useCase.execute("admin-1", "newpass123")).rejects.toThrow(
      "Não é permitido resetar a senha de um Super Admin",
    );
  });

  it("should throw 400 if password is too short", async () => {
    await expect(useCase.execute("user-1", "12345")).rejects.toThrow(
      "A nova senha deve ter no mínimo 6 caracteres",
    );
  });

  it("should throw 400 if password is empty", async () => {
    await expect(useCase.execute("user-1", "")).rejects.toThrow(
      "A nova senha deve ter no mínimo 6 caracteres",
    );
  });
});
