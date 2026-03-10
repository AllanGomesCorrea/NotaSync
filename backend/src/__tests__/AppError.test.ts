import { describe, it, expect } from "vitest";
import { AppError } from "../shared/errors/AppError";

describe("AppError", () => {
  it("should create a bad request error", () => {
    const error = AppError.badRequest("Invalid input");
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Invalid input");
    expect(error.name).toBe("AppError");
  });

  it("should create an unauthorized error with default message", () => {
    const error = AppError.unauthorized();
    expect(error.statusCode).toBe(401);
    expect(error.message).toBe("Não autorizado");
  });

  it("should create a forbidden error", () => {
    const error = AppError.forbidden();
    expect(error.statusCode).toBe(403);
    expect(error.message).toBe("Acesso negado");
  });

  it("should create a not found error", () => {
    const error = AppError.notFound("User not found");
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("User not found");
  });

  it("should create a conflict error", () => {
    const error = AppError.conflict("Email already exists");
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe("Email already exists");
  });

  it("should carry details when provided", () => {
    const details = { field: "email" };
    const error = AppError.badRequest("Validation failed", details);
    expect(error.details).toEqual(details);
  });

  it("should be an instance of Error", () => {
    const error = AppError.internal();
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AppError);
  });
});
