import { describe, it, expect, vi, beforeEach } from "vitest";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test_db";
process.env.JWT_ACCESS_SECRET = "test-access-secret-min-32-chars-long!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-min-32-chars-long!";

import { ForgotPasswordUseCase } from "../application/use-cases/auth/ForgotPasswordUseCase";
import { IUserRepository } from "../domain/repositories";
import { JwtService } from "../infrastructure/security/JwtService";
import { EmailService } from "../infrastructure/email/EmailService";
import { UserRole } from "../domain/enums";
import { User } from "../domain/entities";

function mockUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-1",
    name: "Test User",
    email: "test@test.com",
    passwordHash: "$2b$12$fakehash",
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
    findById: vi.fn(),
    findByEmail: vi.fn().mockResolvedValue(mockUser()),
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

describe("ForgotPasswordUseCase", () => {
  let useCase: ForgotPasswordUseCase;
  let repo: IUserRepository;
  let jwt: JwtService;
  let email: EmailService;

  beforeEach(() => {
    repo = createMockRepo();
    jwt = new JwtService();
    email = new EmailService();
    vi.spyOn(email, "send").mockResolvedValue(true);
    useCase = new ForgotPasswordUseCase(repo, jwt, email);
  });

  it("should return sent:true even when user does not exist (no info leak)", async () => {
    repo = createMockRepo({ findByEmail: vi.fn().mockResolvedValue(null) });
    useCase = new ForgotPasswordUseCase(repo, jwt, email);

    const result = await useCase.execute("unknown@test.com");

    expect(result.sent).toBe(true);
    expect(email.send).not.toHaveBeenCalled();
  });

  it("should return sent:true for Google-only user without sending email", async () => {
    repo = createMockRepo({
      findByEmail: vi.fn().mockResolvedValue(mockUser({ passwordHash: null, googleId: "g-1" })),
    });
    useCase = new ForgotPasswordUseCase(repo, jwt, email);

    const result = await useCase.execute("test@test.com");

    expect(result.sent).toBe(true);
    expect(email.send).not.toHaveBeenCalled();
  });

  it("should return sent:true for inactive user without sending email", async () => {
    repo = createMockRepo({
      findByEmail: vi.fn().mockResolvedValue(mockUser({ isActive: false })),
    });
    useCase = new ForgotPasswordUseCase(repo, jwt, email);

    const result = await useCase.execute("test@test.com");

    expect(result.sent).toBe(true);
    expect(email.send).not.toHaveBeenCalled();
  });

  it("should generate token and call email.send for valid user (when email configured)", async () => {
    vi.spyOn(email, "isConfigured", "get").mockReturnValue(true);

    const result = await useCase.execute("test@test.com");

    expect(result.sent).toBe(true);
    expect(email.send).toHaveBeenCalledTimes(1);
    const callArg = (email.send as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(callArg.to).toBe("test@test.com");
    expect(callArg.subject).toContain("Redefinição");
  });
});
