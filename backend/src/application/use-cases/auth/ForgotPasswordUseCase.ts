import crypto from "crypto";
import { IUserRepository } from "../../../domain/repositories";
import { JwtService } from "../../../infrastructure/security/JwtService";
import { EmailService } from "../../../infrastructure/email/EmailService";
import { config } from "../../../shared/config";
import { logger } from "../../../shared/logger";

export class ForgotPasswordUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly jwtService: JwtService,
    private readonly emailService: EmailService,
  ) {}

  async execute(email: string): Promise<{ sent: boolean }> {
    const user = await this.userRepository.findByEmail(email);

    if (!user || !user.isActive) {
      // Não revelamos se o email existe ou não (segurança)
      return { sent: true };
    }

    if (!user.passwordHash) {
      // Conta Google-only — não tem senha para resetar
      return { sent: true };
    }

    const fingerprint = crypto
      .createHash("sha256")
      .update(user.passwordHash)
      .digest("hex")
      .slice(0, 16);

    const token = this.jwtService.generateResetToken(user.id, fingerprint);
    const resetUrl = `${config.FRONTEND_URL}/reset-password?token=${token}`;

    if (!this.emailService.isConfigured) {
      logger.warn(`Reset token gerado mas email não configurado. Token: ${token} | URL: ${resetUrl}`);
      return { sent: true };
    }

    const { subject, html } = this.emailService.buildResetPasswordEmail(resetUrl);
    await this.emailService.send({ to: user.email, subject, html });

    return { sent: true };
  }
}
