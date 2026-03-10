import { ImportJob } from "../entities/ImportJob";
import { ImportStatus } from "../enums";

export interface CreateImportJobData {
  userId: string;
  fileName: string;
  fileSize: number;
}

export interface IImportJobRepository {
  create(data: CreateImportJobData): Promise<ImportJob>;
  findById(id: string): Promise<ImportJob | null>;
  updateStatus(id: string, status: ImportStatus, extra?: Partial<ImportJob>): Promise<ImportJob>;
  findByUser(userId: string, page: number, limit: number): Promise<{ jobs: ImportJob[]; total: number }>;
}
