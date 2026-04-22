import { Request, Response } from "express";
import { container } from "../../../infrastructure/container";

export class AdminController {
  async listUsers(req: Request, res: Response): Promise<void> {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await container.listUsersUseCase.execute(page, limit);
    res.json({ data: result.users, message: "Usuários carregados", meta: result.meta });
  }

  async getUserDetail(req: Request, res: Response): Promise<void> {
    const user = await container.getUserProfileUseCase.execute(String(req.params.id));
    res.json({ data: user, message: "Detalhe do usuário carregado" });
  }

  async toggleUserActive(req: Request, res: Response): Promise<void> {
    const { isActive } = req.body;
    const user = await container.toggleUserActiveUseCase.execute(
      String(req.params.id),
      Boolean(isActive),
    );
    res.json({ data: user, message: isActive ? "Usuário ativado" : "Usuário desativado" });
  }

  async deleteUser(req: Request, res: Response): Promise<void> {
    await container.deleteUserUseCase.execute(String(req.params.id));
    res.json({ data: null, message: "Usuário excluído com sucesso" });
  }

  async resetUserPassword(req: Request, res: Response): Promise<void> {
    const { newPassword } = req.body;
    const user = await container.resetUserPasswordUseCase.execute(
      String(req.params.id),
      String(newPassword),
    );
    res.json({ data: user, message: "Senha do usuário redefinida com sucesso" });
  }

  async listAllNotes(req: Request, res: Response): Promise<void> {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const yearParam = typeof req.query.year === "string" ? parseInt(req.query.year) : undefined;
    const year = yearParam && !isNaN(yearParam) ? yearParam : undefined;

    const result = await container.listAllNotesUseCase.execute({
      page,
      limit,
      userId: typeof req.query.userId === "string" ? req.query.userId : undefined,
      startDate: typeof req.query.startDate === "string" ? req.query.startDate : undefined,
      endDate: typeof req.query.endDate === "string" ? req.query.endDate : undefined,
      noteNumber: typeof req.query.noteNumber === "string" ? req.query.noteNumber : undefined,
      year,
    });

    res.json({ data: result.notes, message: "Notas carregadas", meta: result.meta });
  }

  async getSystemStats(_req: Request, res: Response): Promise<void> {
    const stats = await container.getSystemStatsUseCase.execute();
    res.json({ data: stats, message: "Estatísticas carregadas" });
  }

  async getAvailableYears(_req: Request, res: Response): Promise<void> {
    const years = await container.noteRepository.getAvailableYears();
    res.json({ data: years, message: "Anos disponíveis" });
  }
}
