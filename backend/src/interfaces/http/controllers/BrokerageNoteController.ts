import { Request, Response } from "express";
import { container } from "../../../infrastructure/container";
import { AuthenticatedRequest } from "../middlewares/auth";
import { AppError } from "../../../shared/errors/AppError";

export class BrokerageNoteController {
  async importNotes(req: Request, res: Response): Promise<void> {
    const authReq = req as AuthenticatedRequest;
    if (!req.file) {
      throw AppError.badRequest("Arquivo PDF é obrigatório");
    }

    const result = await container.importNotesUseCase.execute({
      userId: authReq.userId,
      fileName: req.file.filename,
      fileSize: req.file.size,
    });

    res.status(201).json({
      data: result,
      message: result.notesSkipped > 0
        ? `Importação concluída: ${result.notesCreated} notas criadas, ${result.notesSkipped} duplicadas ignoradas`
        : `Importação concluída: ${result.notesCreated} notas processadas`,
    });
  }

  async listNotes(req: Request, res: Response): Promise<void> {
    const authReq = req as AuthenticatedRequest;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const result = await container.listNotesUseCase.execute({
      userId: authReq.userId,
      page,
      limit,
      startDate: typeof req.query.startDate === "string" ? req.query.startDate : undefined,
      endDate: typeof req.query.endDate === "string" ? req.query.endDate : undefined,
      noteNumber: typeof req.query.noteNumber === "string" ? req.query.noteNumber : undefined,
    });

    res.json({ data: result.notes, message: "Notas carregadas", meta: result.meta });
  }

  async getNoteDetail(req: Request, res: Response): Promise<void> {
    const authReq = req as AuthenticatedRequest;
    const note = await container.getNoteDetailUseCase.execute(
      String(req.params.id),
      authReq.userId,
    );

    res.json({ data: note, message: "Detalhe da nota carregado" });
  }

  async getNoteSummary(req: Request, res: Response): Promise<void> {
    const authReq = req as AuthenticatedRequest;
    const summary = await container.getNoteSummaryUseCase.execute(authReq.userId);

    res.json({ data: summary, message: "Resumo carregado" });
  }

  async getOperations(req: Request, res: Response): Promise<void> {
    const authReq = req as AuthenticatedRequest;
    const note = await container.getNoteDetailUseCase.execute(
      String(req.params.id),
      authReq.userId,
    );

    res.json({ data: note.operations, message: "Operações carregadas" });
  }
}
