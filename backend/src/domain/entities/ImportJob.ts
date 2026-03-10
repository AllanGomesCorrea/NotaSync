import { ImportStatus } from "../enums";

export interface ImportJob {
  id: string;
  userId: string;
  fileName: string;
  fileSize: number;
  status: ImportStatus;
  totalNotes: number;
  processedNotes: number;
  errorMessage: string | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  createdAt: Date;
}
