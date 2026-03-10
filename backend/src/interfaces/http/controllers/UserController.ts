import { Request, Response } from "express";
import { container } from "../../../infrastructure/container";
import { AuthenticatedRequest } from "../middlewares/auth";

export class UserController {
  async register(req: Request, res: Response): Promise<void> {
    const { name, email, password } = req.body;
    const user = await container.createUserUseCase.execute({ name, email, password });

    res.status(201).json({
      data: user,
      message: "Usuário cadastrado com sucesso",
    });
  }

  async getProfile(req: Request, res: Response): Promise<void> {
    const authReq = req as AuthenticatedRequest;
    const user = await container.getUserProfileUseCase.execute(authReq.userId);

    res.json({ data: user, message: "Perfil carregado" });
  }

  async updateProfile(req: Request, res: Response): Promise<void> {
    const authReq = req as AuthenticatedRequest;
    const data: Record<string, string> = {};
    if (req.body.name) data.name = req.body.name;
    if (req.body.email) data.email = req.body.email;

    const user = await container.userRepository.update(authReq.userId, data);
    res.json({ data: user, message: "Perfil atualizado" });
  }
}
