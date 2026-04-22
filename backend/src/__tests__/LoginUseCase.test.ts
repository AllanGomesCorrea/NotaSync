import { describe, it, expect, vi, beforeEach } from "vitest";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test_db";
process.env.JWT_ACCESS_SECRET = "test-access-secret-min-32-chars-long!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-min-32-chars-long!";

import { LoginUseCase } from "../application/use-cases/auth/LoginUseCase";
import { PasswordHasher } from "../infrastructure/security/PasswordHasher";
import { JwtService } from "../infrastructure/security/JwtService";
import { IUserRepository } from "../domain/repositories";
import { UserRole } from "../domain/enums";

const mockUser = {
  id: "user-1",
  name: "Test User",
  email: "test@test.com",
  passwordHash: "",
  googleId: null as string | null,
  role: UserRole.USER,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function createMockUserRepo(overrides: Partial<IUserRepository> = {}): IUserRepository {
  return {
    findById: vi.fn(),
    findByEmail: vi.fn(),
    findByGoogleId: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    findAll: vi.fn(),
    count: vi.fn(),
    toggleActive: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

describe("LoginUseCase", () => {
  let loginUseCase: LoginUseCase;
  let userRepo: IUserRepository;
  const hasher = new PasswordHasher();
  const jwt = new JwtService();

  beforeEach(async () => {
    mockUser.passwordHash = await hasher.hash("password123");
    userRepo = createMockUserRepo({
      findByEmail: vi.fn().mockResolvedValue(mockUser),
    });
    loginUseCase = new LoginUseCase(userRepo, hasher, jwt);
  });

  it("should login successfully with valid credentials", async () => {
    const result = await loginUseCase.execute({
      email: "test@test.com",
      password: "password123",
    });

    expect(result.accessToken).toBeDefined();
    expect(result.refreshToken).toBeDefined();
    expect(result.user.id).toBe("user-1");
    expect(result.user.email).toBe("test@test.com");
    expect((result.user as Record<string, unknown>).passwordHash).toBeUndefined();
  });

  it("should throw on wrong email", async () => {
    userRepo = createMockUserRepo({
      findByEmail: vi.fn().mockResolvedValue(null),
    });
    loginUseCase = new LoginUseCase(userRepo, hasher, jwt);

    await expect(
      loginUseCase.execute({ email: "wrong@test.com", password: "password123" }),
    ).rejects.toThrow("E-mail ou senha inválidos");
  });

  it("should throw on wrong password", async () => {
    await expect(
      loginUseCase.execute({ email: "test@test.com", password: "wrongpassword" }),
    ).rejects.toThrow("E-mail ou senha inválidos");
  });

  it("should throw when user has no password (Google-only account)", async () => {
    const googleOnlyUser = { ...mockUser, passwordHash: null, googleId: "g-123" };
    userRepo = createMockUserRepo({
      findByEmail: vi.fn().mockResolvedValue(googleOnlyUser),
    });
    loginUseCase = new LoginUseCase(userRepo, hasher, jwt);

    await expect(
      loginUseCase.execute({ email: "test@test.com", password: "password123" }),
    ).rejects.toThrow("Esta conta usa login pelo Google");
  });

  it("should throw when account is deactivated", async () => {
    const inactiveUser = { ...mockUser, isActive: false };
    inactiveUser.passwordHash = await hasher.hash("password123");
    userRepo = createMockUserRepo({
      findByEmail: vi.fn().mockResolvedValue(inactiveUser),
    });
    loginUseCase = new LoginUseCase(userRepo, hasher, jwt);

    await expect(
      loginUseCase.execute({ email: "test@test.com", password: "password123" }),
    ).rejects.toThrow("Sua conta está desativada");
  });
});
