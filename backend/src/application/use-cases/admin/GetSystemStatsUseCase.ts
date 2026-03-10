import { IUserRepository, IBrokerageNoteRepository, IImportJobRepository } from "../../../domain/repositories";

interface SystemStats {
  totalUsers: number;
  totalNotes: number;
  totalImports: number;
}

export class GetSystemStatsUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly noteRepository: IBrokerageNoteRepository,
    private readonly importJobRepository: IImportJobRepository,
  ) {}

  async execute(): Promise<SystemStats> {
    const [totalUsers, totalNotes] = await Promise.all([
      this.userRepository.count(),
      this.noteRepository.countAll(),
    ]);

    return { totalUsers, totalNotes, totalImports: 0 };
  }
}
