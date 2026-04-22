import { describe, it, expect, vi, beforeEach } from "vitest";

process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test_db";
process.env.JWT_ACCESS_SECRET = "test-access-secret-min-32-chars-long!!";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-min-32-chars-long!";

import { GoogleLoginUseCase } from "../application/use-cases/auth/GoogleLoginUseCase";
import { IUserRepository } from "../domain/repositories";
import { JwtService } from "../infrastructure/security/JwtService";
import { UserRole } from "../domain/enums";
import { User, UserPublic } from "../domain/entities";

const GOOGLE_USER_INFO = {
  sub: "google-123",
  email: "user@gmail.com",
  email_verified: true,
  name: "Google User",
};

function mockUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-1",
    name: "Google User",
    email: "user@gmail.com",
    passwordHash: null,
    googleId: "google-123",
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
  return {
    findById: vi.fn().mockResolvedValue(mockUser()),
    findByEmail: vi.fn().mockResolvedValue(null),
    findByGoogleId: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue(toPublic(mockUser())),
    update: vi.fn().mockResolvedValue(toPublic(mockUser())),
    findAll: vi.fn(),
    count: vi.fn(),
    toggleActive: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

function createMockJwt(): JwtService {
  const jwt = new JwtService();
  vi.spyOn(jwt, "generateAccessToken").mockReturnValue("access-token");
  vi.spyOn(jwt, "generateRefreshToken").mockReturnValue("refresh-token");
  return jwt;
}

function mockGoogleApi(data: object = GOOGLE_USER_INFO, ok = true) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok,
    json: async () => data,
  }));
}

describe("GoogleLoginUseCase", () => {
  let useCase: GoogleLoginUseCase;
  let repo: IUserRepository;
  let jwt: JwtService;

  beforeEach(() => {
    vi.restoreAllMocks();
    repo = createMockRepo();
    jwt = createMockJwt();
    useCase = new GoogleLoginUseCase(repo, jwt);
  });

  it("should create a new user on first Google login", async () => {
    mockGoogleApi();
    repo = createMockRepo({
      findByGoogleId: vi.fn().mockResolvedValue(null),
      findByEmail: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue(toPublic(mockUser())),
      findById: vi.fn().mockResolvedValue(mockUser()),
    });
    useCase = new GoogleLoginUseCase(repo, jwt);

    const result = await useCase.execute("valid-google-token");

    expect(repo.create).toHaveBeenCalledWith({
      name: "Google User",
      email: "user@gmail.com",
      googleId: "google-123",
      passwordHash: null,
    });
    expect(result.isNewUser).toBe(true);
    expect(result.accessToken).toBe("access-token");
    expect(result.refreshToken).toBe("refresh-token");
    expect(result.user.email).toBe("user@gmail.com");
  });

  it("should login existing user found by google_id", async () => {
    mockGoogleApi();
    const existingUser = mockUser();
    repo = createMockRepo({
      findByGoogleId: vi.fn().mockResolvedValue(existingUser),
    });
    useCase = new GoogleLoginUseCase(repo, jwt);

    const result = await useCase.execute("valid-google-token");

    expect(repo.create).not.toHaveBeenCalled();
    expect(result.isNewUser).toBe(false);
    expect(result.user.id).toBe("user-1");
  });

  it("should link google_id to existing user found by email", async () => {
    mockGoogleApi();
    const existingUser = mockUser({ googleId: null });
    repo = createMockRepo({
      findByGoogleId: vi.fn().mockResolvedValue(null),
      findByEmail: vi.fn().mockResolvedValue(existingUser),
      update: vi.fn().mockResolvedValue(toPublic(existingUser)),
      findById: vi.fn().mockResolvedValue({ ...existingUser, googleId: "google-123" }),
    });
    useCase = new GoogleLoginUseCase(repo, jwt);

    const result = await useCase.execute("valid-google-token");

    expect(repo.update).toHaveBeenCalledWith("user-1", { googleId: "google-123" });
    expect(repo.create).not.toHaveBeenCalled();
    expect(result.isNewUser).toBe(false);
  });

  it("should throw if Google API returns error", async () => {
    mockGoogleApi({}, false);

    await expect(useCase.execute("invalid-token")).rejects.toThrow(
      "Token Google inválido ou expirado",
    );
  });

  it("should throw if user account is disabled", async () => {
    mockGoogleApi();
    const disabledUser = mockUser({ isActive: false });
    repo = createMockRepo({
      findByGoogleId: vi.fn().mockResolvedValue(disabledUser),
    });
    useCase = new GoogleLoginUseCase(repo, jwt);

    await expect(useCase.execute("valid-token")).rejects.toThrow(
      "Sua conta está desativada",
    );
  });

  it("should throw if Google email is not verified", async () => {
    mockGoogleApi({ ...GOOGLE_USER_INFO, email_verified: false });

    await expect(useCase.execute("valid-token")).rejects.toThrow(
      "E-mail do Google não está verificado",
    );
  });
});
