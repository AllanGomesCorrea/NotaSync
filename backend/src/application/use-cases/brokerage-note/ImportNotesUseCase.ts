import { ImportJob } from "../../../domain/entities/ImportJob";
import { ImportStatus } from "../../../domain/enums";
import { IBrokerageNoteRepository, IImportJobRepository } from "../../../domain/repositories";
import { PdfParserService } from "../../services/PdfParserService";
import { logger } from "../../../shared/logger";
import { pdfImportsTotal, pdfProcessingDuration, notesCreatedTotal } from "../../../shared/metrics";
import { withSpan, addSpanAttributes } from "../../../shared/tracing";

interface ImportInput {
  userId: string;
  fileName: string;
  fileSize: number;
  fileBuffer: Buffer;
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
  ) {}

  async execute(input: ImportInput): Promise<ImportOutput> {
    return withSpan("ImportNotesUseCase.execute", async () => {
      const startTime = Date.now();

      addSpanAttributes({
        "import.fileName": input.fileName,
        "import.fileSize": input.fileSize,
        "import.userId": input.userId,
      });

      const job = await this.importJobRepository.create({
        userId: input.userId,
        fileName: input.fileName,
        fileSize: input.fileSize,
      });

      addSpanAttributes({ "import.jobId": job.id });

      await this.importJobRepository.updateStatus(job.id, ImportStatus.PROCESSING, {
        startedAt: new Date(),
      });

      try {
        const parsedNotes = await withSpan("PdfParser.parseBuffer", () =>
          this.pdfParser.parseBuffer(input.fileBuffer),
        );

        addSpanAttributes({ "import.notesParsed": parsedNotes.length });

        const notesWithUser = parsedNotes.map((note) => ({
          ...note,
          userId: input.userId,
          importJobId: job.id,
        }));

        const created = await withSpan("Repository.createMany", () =>
          this.noteRepository.createMany(notesWithUser),
        );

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
        const durationSec = (Date.now() - startTime) / 1000;

        addSpanAttributes({
          "import.notesCreated": created,
          "import.notesSkipped": skipped,
          "import.durationSec": Math.round(durationSec * 100) / 100,
          "import.status": "success",
        });

        pdfImportsTotal.inc({ status: "success" });
        pdfProcessingDuration.observe({ status: "success" }, durationSec);
        notesCreatedTotal.inc(created);

        logger.info("Importação concluída", {
          action: "import_complete",
          jobId: job.id,
          fileName: input.fileName,
          notesCreated: created,
          notesSkipped: skipped,
          durationSec: Math.round(durationSec * 100) / 100,
        });

        return { importJob: updatedJob, notesCreated: created, notesSkipped: skipped };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Erro desconhecido";
        const durationSec = (Date.now() - startTime) / 1000;

        addSpanAttributes({ "import.status": "error", "import.error": message });

        pdfImportsTotal.inc({ status: "error" });
        pdfProcessingDuration.observe({ status: "error" }, durationSec);

        await this.importJobRepository.updateStatus(job.id, ImportStatus.FAILED, {
          errorMessage: message,
          finishedAt: new Date(),
        });

        logger.error("Erro na importação", {
          action: "import_error",
          jobId: job.id,
          fileName: input.fileName,
          error: message,
          durationSec: Math.round(durationSec * 100) / 100,
        });

        throw error;
      }
    });
  }
}
