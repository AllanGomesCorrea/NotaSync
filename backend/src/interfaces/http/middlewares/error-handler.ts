import { Request, Response, NextFunction } from "express";
import { AppError } from "../../../shared/errors/AppError";
import { logger } from "../../../shared/logger";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const response: Record<string, unknown> = {
      error: err.name,
      message: err.message,
    };
    if (err.details) response.details = err.details;
    res.status(err.statusCode).json(response);
    return;
  }

  logger.error("Erro não tratado:", err);

  res.status(500).json({
    error: "InternalServerError",
    message: "Erro interno do servidor",
  });
}
