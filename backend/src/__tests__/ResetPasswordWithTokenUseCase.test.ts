import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "crypto";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test_db";
process.env.JWT_ACCESS_SECRET = "test-access-secret-min-32-chars-long!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-min-32-chars-long!";

import { ResetPasswordWithTokenUseCase } from "../application/use-cases/auth/ResetPasswordWithTokenUseCase";
import { IUserRepository } from "../domain/repositories";
import { JwtService } from "../infrastructure/security/JwtService";
import { PasswordHasher } from "../infrastructure/security/PasswordHasher";
import { UserRole } from "../domain/enums";
import { User, UserPublic } from "../domain/entities";

const FAKE_HASH = "$2b$12$fakehashvalue1234567890";

function mockUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-1",
    name: "Test User",
    email: "test@test.com",
    passwordHash: FAKE_HASH,
    googleId: null,
    role: UserRole.USER,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function toPublic(u: User): UserPublic {
  return {
    id: u.id, name: u.name, email: u.email, googleId: u.googleId,
    role: u.role, isActive: u.isActive, createdAt: u.createdAt, updatedAt: u.updatedAt,
  };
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

function fingerprint(hash: string): string {
  return crypto.createHash("sha256").update(hash).digest("hex").slice(0, 16);
}

describe("ResetPasswordWithTokenUseCase", () => {
  let useCase: ResetPasswordWithTokenUseCase;
  let repo: IUserRepository;
  const jwt = new JwtService();
  let hasher: PasswordHasher;

  beforeEach(() => {
    repo = createMockRepo();
    hasher = new PasswordHasher();
    vi.spyOn(hasher, "hash").mockResolvedValue("new-hashed-pw");
    useCase = new ResetPasswordWithTokenUseCase(repo, jwt, hasher);
  });

  it("should reset password with a valid token", async () => {
    const token = jwt.generateResetToken("user-1", fingerprint(FAKE_HASH));

    await useCase.execute(token, "newpassword123");

    expect(hasher.hash).toHaveBeenCalledWith("newpassword123");
    expect(repo.update).toHaveBeenCalledWith("user-1", { passwordHash: "new-hashed-pw" });
  });

  it("should reject an invalid/expired token", async () => {
    await expect(useCase.execute("garbage-token", "newpass123")).rejects.toThrow(
      "Link de redefinição inválido ou expirado",
    );
  });

  it("should reject if user no longer exists", async () => {
    const token = jwt.generateResetToken("user-1", fingerprint(FAKE_HASH));
    repo = createMockRepo({ findById: vi.fn().mockResolvedValue(null) });
    useCase = new ResetPasswordWithTokenUseCase(repo, jwt, hasher);

    await expect(useCase.execute(token, "newpass123")).rejects.toThrow(
      "Link de redefinição inválido ou expirado",
    );
  });

  it("should reject if password was already changed (fingerprint mismatch)", async () => {
    const oldToken = jwt.generateResetToken("user-1", fingerprint("old-hash"));

    await expect(useCase.execute(oldToken, "newpass123")).rejects.toThrow(
      "Este link já foi utilizado",
    );
  });

  it("should reject a Google-only user (no password to reset)", async () => {
    const fp = fingerprint(FAKE_HASH);
    const token = jwt.generateResetToken("user-1", fp);
    repo = createMockRepo({
      findById: vi.fn().mockResolvedValue(mockUser({ passwordHash: null, googleId: "g-1" })),
    });
    useCase = new ResetPasswordWithTokenUseCase(repo, jwt, hasher);

    await expect(useCase.execute(token, "newpass123")).rejects.toThrow(
      "Esta conta usa login pelo Google",
    );
  });

  it("should reject if new password is too short", async () => {
    const token = jwt.generateResetToken("user-1", fingerprint(FAKE_HASH));
    await expect(useCase.execute(token, "12345")).rejects.toThrow(
      "A nova senha deve ter no mínimo 6 caracteres",
    );
  });
});
