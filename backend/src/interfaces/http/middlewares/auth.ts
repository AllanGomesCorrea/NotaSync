import { Request, Response, NextFunction } from "express";
import { container } from "../../../infrastructure/container";
import { AppError } from "../../../shared/errors/AppError";

export interface AuthenticatedRequest extends Request {
  userId: string;
  userRole: string;
}

export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    throw AppError.unauthorized("Token não fornecido");
  }

  const token = authHeader.slice(7);

  try {
    const payload = container.jwtService.verifyAccessToken(token);
    (req as AuthenticatedRequest).userId = payload.userId;
    (req as AuthenticatedRequest).userRole = payload.role;
    next();
  } catch {
    throw AppError.unauthorized("Token inválido ou expirado");
  }
}
