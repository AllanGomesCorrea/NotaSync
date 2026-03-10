import { ImportJob } from "../../../domain/entities/ImportJob";
import { ImportStatus } from "../../../domain/enums";
import { IBrokerageNoteRepository, IImportJobRepository } from "../../../domain/repositories";
import { PdfParserService } from "../../services/PdfParserService";
import { FileStorageService } from "../../../infrastructure/storage/FileStorageService";
import { logger } from "../../../shared/logger";

interface ImportInput {
  userId: string;
  fileName: string;
  fileSize: number;
}

interface ImportOutput {
  importJob: ImportJob;
  notesCreated: number;
  notesSkipped: number;
}

export class ImportNotesUseCase {
  constructor(
    private readonly noteRepository: IBrokerageNoteRepository,
    private readonly importJobRepository: IImportJobRepository,
    private readonly pdfParser: PdfParserService,
    private readonly fileStorage: FileStorageService,
  ) {}

  async execute(input: ImportInput): Promise<ImportOutput> {
    const job = await this.importJobRepository.create({
      userId: input.userId,
      fileName: input.fileName,
      fileSize: input.fileSize,
    });

    await this.importJobRepository.updateStatus(job.id, ImportStatus.PROCESSING, {
      startedAt: new Date(),
    });

    try {
      const filePath = this.fileStorage.getFilePath(input.fileName);
      const parsedNotes = await this.pdfParser.parseFile(filePath);

      const notesWithUser = parsedNotes.map((note) => ({
        ...note,
        userId: input.userId,
        importJobId: job.id,
      }));

      const created = await this.noteRepository.createMany(notesWithUser);

      const updatedJob = await this.importJobRepository.updateStatus(
        job.id,
        ImportStatus.COMPLETED,
        {
          totalNotes: parsedNotes.length,
          processedNotes: created,
          finishedAt: new Date(),
        },
      );

      const skipped = parsedNotes.length - created;

      logger.info(
        `Importação concluída: ${created} notas criadas, ${skipped} duplicadas ignoradas de ${input.fileName} (job: ${job.id})`,
      );

      return { importJob: updatedJob, notesCreated: created, notesSkipped: skipped };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Erro desconhecido";
      await this.importJobRepository.updateStatus(job.id, ImportStatus.FAILED, {
        errorMessage: message,
        finishedAt: new Date(),
      });
      logger.error(`Erro na importação ${job.id}: ${message}`);
      throw error;
    }
  }
}
