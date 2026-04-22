import { BrokerageNote } from "../../../domain/entities/BrokerageNote";
import { IBrokerageNoteRepository, NoteFilters } from "../../../domain/repositories";

interface ListAllNotesInput {
  page: number;
  limit: number;
  userId?: string;
  startDate?: string;
  endDate?: string;
  noteNumber?: string;
  year?: number;
}

interface ListAllNotesOutput {
  notes: BrokerageNote[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export class ListAllNotesUseCase {
  constructor(private readonly noteRepository: IBrokerageNoteRepository) {}

  async execute(input: ListAllNotesInput): Promise<ListAllNotesOutput> {
    const filters: NoteFilters = {
      ...(input.userId && { userId: input.userId }),
      ...(input.startDate && { startDate: new Date(input.startDate) }),
      ...(input.endDate && { endDate: new Date(input.endDate) }),
      ...(input.noteNumber && { noteNumber: input.noteNumber }),
      ...(input.year && { year: input.year }),
    };

    const { notes, total } = await this.noteRepository.findAll(
      filters,
      input.page,
      input.limit,
    );

    return {
      notes,
      meta: {
        page: input.page,
        limit: input.limit,
        total,
        totalPages: Math.ceil(total / input.limit),
      },
    };
  }
}
