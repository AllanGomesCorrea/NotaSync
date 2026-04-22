import { IBrokerageNoteRepository, NoteSummary } from "../../../domain/repositories";

export class GetNoteSummaryUseCase {
  constructor(private readonly noteRepository: IBrokerageNoteRepository) {}

  async execute(userId: string, year?: number): Promise<NoteSummary> {
    return this.noteRepository.getSummary(userId, year);
  }
}
