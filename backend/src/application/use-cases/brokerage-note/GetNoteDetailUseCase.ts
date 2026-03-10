import { BrokerageNote } from "../../../domain/entities/BrokerageNote";
import { NoteOperation } from "../../../domain/entities/NoteOperation";
import { IBrokerageNoteRepository } from "../../../domain/repositories";
import { AppError } from "../../../shared/errors/AppError";

export class GetNoteDetailUseCase {
  constructor(private readonly noteRepository: IBrokerageNoteRepository) {}

  async execute(
    noteId: string,
    userId: string,
  ): Promise<BrokerageNote & { operations: NoteOperation[] }> {
    const note = await this.noteRepository.findByIdWithOperations(noteId);
    if (!note) {
      throw AppError.notFound("Nota não encontrada");
    }

    if (note.userId !== userId) {
      throw AppError.forbidden("Acesso negado a esta nota");
    }

    return note;
  }
}
