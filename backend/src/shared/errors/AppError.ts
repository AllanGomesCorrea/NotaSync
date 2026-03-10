export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }

  static badRequest(message: string, details?: unknown) {
    return new AppError(400, message, details);
  }

  static unauthorized(message = "Não autorizado") {
    return new AppError(401, message);
  }

  static forbidden(message = "Acesso negado") {
    return new AppError(403, message);
  }

  static notFound(message = "Recurso não encontrado") {
    return new AppError(404, message);
  }

  static conflict(message: string) {
    return new AppError(409, message);
  }

  static tooManyRequests(message = "Muitas requisições, tente novamente mais tarde") {
    return new AppError(429, message);
  }

  static internal(message = "Erro interno do servidor") {
    return new AppError(500, message);
  }
}
