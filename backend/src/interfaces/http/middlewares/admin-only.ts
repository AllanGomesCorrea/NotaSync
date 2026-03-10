import { Request, Response, NextFunction } from "express";
import { UserRole } from "../../../domain/enums";
import { AppError } from "../../../shared/errors/AppError";
import { AuthenticatedRequest } from "./auth";

export function adminOnly(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const authReq = req as AuthenticatedRequest;
  if (authReq.userRole !== UserRole.SUPER_ADMIN) {
    throw AppError.forbidden("Acesso restrito a administradores");
  }
  next();
}
