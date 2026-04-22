import { config } from "../../shared/config";
import { logger } from "../../shared/logger";

interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
}

export class EmailService {
  private readonly apiKey: string;
  private readonly from: string;

  constructor() {
    this.apiKey = config.RESEND_API_KEY ?? "";
    this.from = config.EMAIL_FROM ?? "NotaSync <noreply@notasync.com>";
  }

  get isConfigured(): boolean {
    return !!this.apiKey;
  }

  async send(input: SendEmailInput): Promise<boolean> {
    if (!this.apiKey) {
      logger.warn(`Email não enviado (RESEND_API_KEY não configurada): ${input.subject} → ${input.to}`);
      return false;
    }

    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          from: this.from,
          to: [input.to],
          subject: input.subject,
          html: input.html,
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        logger.error(`Falha ao enviar email via Resend: ${res.status} ${body}`);
        return false;
      }

      logger.info(`Email enviado: ${input.subject} → ${input.to}`);
      return true;
    } catch (err) {
      logger.error(`Erro ao enviar email: ${err}`);
      return false;
    }
  }

  buildResetPasswordEmail(resetUrl: string): { subject: string; html: string } {
    return {
      subject: "NotaSync — Redefinição de Senha",
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px;">
          <h2 style="color: #1a1a1a; margin-bottom: 16px;">Redefinição de Senha</h2>
          <p style="color: #555; line-height: 1.6;">
            Você solicitou a redefinição da sua senha no <strong>NotaSync</strong>.
            Clique no botão abaixo para criar uma nova senha:
          </p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${resetUrl}"
               style="background-color: #F94D00; color: white; padding: 12px 32px; border-radius: 8px;
                      text-decoration: none; font-weight: 600; display: inline-block;">
              Redefinir Senha
            </a>
          </div>
          <p style="color: #888; font-size: 13px; line-height: 1.5;">
            Se você não solicitou essa alteração, ignore este e-mail.
            O link expira em <strong>1 hora</strong>.
          </p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
          <p style="color: #aaa; font-size: 12px;">NotaSync — Synchronized Finance</p>
        </div>
      `,
    };
  }
}
