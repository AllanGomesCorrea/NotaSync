import { PrismaUserRepository } from "../database/repositories/PrismaUserRepository";
import { PrismaBrokerageNoteRepository } from "../database/repositories/PrismaBrokerageNoteRepository";
import { PrismaImportJobRepository } from "../database/repositories/PrismaImportJobRepository";
import { JwtService } from "../security/JwtService";
import { PasswordHasher } from "../security/PasswordHasher";
import { FileStorageService } from "../storage/FileStorageService";
import { PdfParserService } from "../../application/services/PdfParserService";

import { LoginUseCase } from "../../application/use-cases/auth/LoginUseCase";
import { RefreshTokenUseCase } from "../../application/use-cases/auth/RefreshTokenUseCase";
import { ChangePasswordUseCase } from "../../application/use-cases/auth/ChangePasswordUseCase";

import { CreateUserUseCase } from "../../application/use-cases/user/CreateUserUseCase";
import { GetUserProfileUseCase } from "../../application/use-cases/user/GetUserProfileUseCase";
import { ListUsersUseCase } from "../../application/use-cases/user/ListUsersUseCase";

import { ImportNotesUseCase } from "../../application/use-cases/brokerage-note/ImportNotesUseCase";
import { ListNotesUseCase } from "../../application/use-cases/brokerage-note/ListNotesUseCase";
import { GetNoteDetailUseCase } from "../../application/use-cases/brokerage-note/GetNoteDetailUseCase";
import { GetNoteSummaryUseCase } from "../../application/use-cases/brokerage-note/GetNoteSummaryUseCase";

import { ListAllNotesUseCase } from "../../application/use-cases/admin/ListAllNotesUseCase";
import { GetSystemStatsUseCase } from "../../application/use-cases/admin/GetSystemStatsUseCase";
import { ToggleUserActiveUseCase } from "../../application/use-cases/admin/ToggleUserActiveUseCase";
import { DeleteUserUseCase } from "../../application/use-cases/admin/DeleteUserUseCase";

const userRepository = new PrismaUserRepository();
const noteRepository = new PrismaBrokerageNoteRepository();
const importJobRepository = new PrismaImportJobRepository();

const jwtService = new JwtService();
const passwordHasher = new PasswordHasher();
const fileStorage = new FileStorageService();
const pdfParser = new PdfParserService();

export const container = {
  userRepository,
  noteRepository,
  importJobRepository,

  jwtService,
  passwordHasher,
  fileStorage,
  pdfParser,

  loginUseCase: new LoginUseCase(userRepository, passwordHasher, jwtService),
  refreshTokenUseCase: new RefreshTokenUseCase(userRepository, jwtService),
  changePasswordUseCase: new ChangePasswordUseCase(userRepository, passwordHasher),

  createUserUseCase: new CreateUserUseCase(userRepository, passwordHasher),
  getUserProfileUseCase: new GetUserProfileUseCase(userRepository),
  listUsersUseCase: new ListUsersUseCase(userRepository),

  importNotesUseCase: new ImportNotesUseCase(
    noteRepository,
    importJobRepository,
    pdfParser,
    fileStorage,
  ),
  listNotesUseCase: new ListNotesUseCase(noteRepository),
  getNoteDetailUseCase: new GetNoteDetailUseCase(noteRepository),
  getNoteSummaryUseCase: new GetNoteSummaryUseCase(noteRepository),

  listAllNotesUseCase: new ListAllNotesUseCase(noteRepository),
  getSystemStatsUseCase: new GetSystemStatsUseCase(userRepository, noteRepository, importJobRepository),
  toggleUserActiveUseCase: new ToggleUserActiveUseCase(userRepository),
  deleteUserUseCase: new DeleteUserUseCase(userRepository),
} as const;
