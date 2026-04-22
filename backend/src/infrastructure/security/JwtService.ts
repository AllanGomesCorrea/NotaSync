import jwt, { SignOptions } from "jsonwebtoken";
import { config } from "../../shared/config";

export interface TokenPayload {
  userId: string;
  role: string;
}

function parseExpiry(value: string): number {
  const match = value.match(/^(\d+)([smhd])$/);
  if (!match) return 900;
  const num = parseInt(match[1], 10);
  const unit = match[2];
  const multipliers: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  return num * (multipliers[unit] ?? 60);
}

export class JwtService {
  generateAccessToken(payload: TokenPayload): string {
    const options: SignOptions = { expiresIn: parseExpiry(config.JWT_ACCESS_EXPIRES_IN) };
    return jwt.sign({ ...payload }, config.JWT_ACCESS_SECRET, options);
  }

  generateRefreshToken(payload: TokenPayload): string {
    const options: SignOptions = { expiresIn: parseExpiry(config.JWT_REFRESH_EXPIRES_IN) };
    return jwt.sign({ ...payload }, config.JWT_REFRESH_SECRET, options);
  }

  verifyAccessToken(token: string): TokenPayload {
    return jwt.verify(token, config.JWT_ACCESS_SECRET) as TokenPayload;
  }

  verifyRefreshToken(token: string): TokenPayload {
    return jwt.verify(token, config.JWT_REFRESH_SECRET) as TokenPayload;
  }

  generateResetToken(userId: string, passwordFingerprint: string): string {
    return jwt.sign({ userId, fp: passwordFingerprint }, config.JWT_ACCESS_SECRET, { expiresIn: 3600 });
  }

  verifyResetToken(token: string): { userId: string; fp: string } {
    return jwt.verify(token, config.JWT_ACCESS_SECRET) as { userId: string; fp: string };
  }
}
