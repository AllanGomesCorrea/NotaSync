import { ImportJob } from "../../../domain/entities/ImportJob";
import { ImportStatus } from "../../../domain/enums";
import { IImportJobRepository, CreateImportJobData } from "../../../domain/repositories";
import { prisma } from "../prisma/client";

function toImportJob(row: Record<string, unknown>): ImportJob {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    fileName: row.file_name as string,
    fileSize: row.file_size as number,
    status: row.status as ImportStatus,
    totalNotes: row.total_notes as number,
    processedNotes: row.processed_notes as number,
    errorMessage: (row.error_message as string) ?? null,
    startedAt: (row.started_at as Date) ?? null,
    finishedAt: (row.finished_at as Date) ?? null,
    createdAt: row.created_at as Date,
  };
}

export class PrismaImportJobRepository implements IImportJobRepository {
  async create(data: CreateImportJobData): Promise<ImportJob> {
    const row = await prisma.importJob.create({
      data: {
        user_id: data.userId,
        file_name: data.fileName,
        file_size: data.fileSize,
      },
    });
    return toImportJob(row as unknown as Record<string, unknown>);
  }

  async findById(id: string): Promise<ImportJob | null> {
    const row = await prisma.importJob.findUnique({ where: { id } });
    return row ? toImportJob(row as unknown as Record<string, unknown>) : null;
  }

  async updateStatus(
    id: string,
    status: ImportStatus,
    extra?: Partial<ImportJob>,
  ): Promise<ImportJob> {
    const row = await prisma.importJob.update({
      where: { id },
      data: {
        status,
        ...(extra?.totalNotes !== undefined && { total_notes: extra.totalNotes }),
        ...(extra?.processedNotes !== undefined && { processed_notes: extra.processedNotes }),
        ...(extra?.errorMessage !== undefined && { error_message: extra.errorMessage }),
        ...(extra?.startedAt !== undefined && { started_at: extra.startedAt }),
        ...(extra?.finishedAt !== undefined && { finished_at: extra.finishedAt }),
      },
    });
    return toImportJob(row as unknown as Record<string, unknown>);
  }

  async findByUser(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ jobs: ImportJob[]; total: number }> {
    const [rows, total] = await Promise.all([
      prisma.importJob.findMany({
        where: { user_id: userId },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { created_at: "desc" },
      }),
      prisma.importJob.count({ where: { user_id: userId } }),
    ]);
    return {
      jobs: rows.map((r) => toImportJob(r as unknown as Record<string, unknown>)),
      total,
    };
  }
}
