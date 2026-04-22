import { BrokerageNote } from "../../../domain/entities/BrokerageNote";
import { IBrokerageNoteRepository, NoteFilters } from "../../../domain/repositories";

interface ListNotesInput {
  userId: string;
  page: number;
  limit: number;
  startDate?: string;
  endDate?: string;
  noteNumber?: string;
  year?: number;
}

interface ListNotesOutput {
  notes: BrokerageNote[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export class ListNotesUseCase {
  constructor(private readonly noteRepository: IBrokerageNoteRepository) {}

  async execute(input: ListNotesInput): Promise<ListNotesOutput> {
    const filters: NoteFilters = {
      userId: input.userId,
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
