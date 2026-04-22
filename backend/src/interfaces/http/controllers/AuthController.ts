import { Request, Response } from "express";
import { container } from "../../../infrastructure/container";
import { AuthenticatedRequest } from "../middlewares/auth";

export class AuthController {
  async login(req: Request, res: Response): Promise<void> {
    const { email, password } = req.body;
    const result = await container.loginUseCase.execute({ email, password });

    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/api/auth",
    });

    res.json({
      data: {
        accessToken: result.accessToken,
        user: result.user,
      },
      message: "Login realizado com sucesso",
    });
  }

  async googleLogin(req: Request, res: Response): Promise<void> {
    const { credential } = req.body;
    const result = await container.googleLoginUseCase.execute(credential);

    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/api/auth",
    });

    res.json({
      data: {
        accessToken: result.accessToken,
        user: result.user,
        isNewUser: result.isNewUser,
      },
      message: result.isNewUser
        ? "Conta criada e login realizado com sucesso"
        : "Login realizado com sucesso",
    });
  }

  async refresh(req: Request, res: Response): Promise<void> {
    const token = req.cookies?.refreshToken;
    if (!token) {
      res.status(401).json({ error: "Unauthorized", message: "Refresh token não encontrado" });
      return;
    }

    const result = await container.refreshTokenUseCase.execute(token);

    res.cookie("refreshToken", result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/api/auth",
    });

    res.json({
      data: { accessToken: result.accessToken },
      message: "Token renovado com sucesso",
    });
  }

  async logout(_req: Request, res: Response): Promise<void> {
    res.clearCookie("refreshToken", { path: "/api/auth" });
    res.json({ data: null, message: "Logout realizado com sucesso" });
  }

  async forgotPassword(req: Request, res: Response): Promise<void> {
    const { email } = req.body;
    await container.forgotPasswordUseCase.execute(email);
    res.json({ data: null, message: "Se o e-mail estiver cadastrado, você receberá as instruções para redefinir sua senha" });
  }

  async resetPassword(req: Request, res: Response): Promise<void> {
    const { token, newPassword } = req.body;
    await container.resetPasswordWithTokenUseCase.execute(token, newPassword);
    res.json({ data: null, message: "Senha redefinida com sucesso" });
  }

  async changePassword(req: Request, res: Response): Promise<void> {
    const authReq = req as AuthenticatedRequest;
    await container.changePasswordUseCase.execute({
      userId: authReq.userId,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
    });

    res.json({ data: null, message: "Senha alterada com sucesso" });
  }
}
