import { z } from "zod";

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email("E-mail inválido"),
    password: z.string().min(1, "Senha é obrigatória"),
  }),
});

export const googleLoginSchema = z.object({
  body: z.object({
    credential: z.string().min(1, "Credential do Google é obrigatória"),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().email("E-mail inválido"),
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().min(1, "Token é obrigatório"),
    newPassword: z.string().min(6, "Nova senha deve ter no mínimo 6 caracteres"),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, "Senha atual é obrigatória"),
    newPassword: z.string().min(6, "Nova senha deve ter no mínimo 6 caracteres"),
  }),
});
