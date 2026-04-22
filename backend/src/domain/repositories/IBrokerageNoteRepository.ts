import { BrokerageNote } from "../entities/BrokerageNote";
import { NoteOperation } from "../entities/NoteOperation";

export interface CreateNoteData {
  userId: string;
  noteNumber: string;
  tradeDate: Date;
  sheet?: string | null;
  brokerName?: string | null;
  brokerCnpj?: string | null;
  brokerNumber?: string | null;
  clientName?: string | null;
  clientCpf?: string | null;
  clientCode?: string | null;
  advisorCode?: string | null;
  sellAvailable?: number | null;
  buyAvailable?: number | null;
  sellOptions?: number | null;
  buyOptions?: number | null;
  tradeValue?: number | null;
  irrf?: number | null;
  irrfDayTrade?: number | null;
  operationalFee?: number | null;
  bmfFees?: number | null;
  bmfRegistrationFee?: number | null;
  otherCosts?: number | null;
  iss?: number | null;
  dayTradeAdjustment?: number | null;
  totalExpenses?: number | null;
  positionAdjustment?: number | null;
  others?: number | null;
  irrfBrokerage?: number | null;
  brokerage?: number | null;
  investmentAccountTotal?: number | null;
  normalAccountTotal?: number | null;
  netTotal?: number | null;
  netTotalNote?: number | null;
  importJobId?: string | null;
  operations?: CreateOperationData[];
}

export interface CreateOperationData {
  operationType: string;
  commodity: string;
  expiration?: Date | null;
  quantity: number;
  price: number;
  tradeType?: string | null;
  operationValue: number;
  debitCredit: string;
  operationalFee?: number | null;
}

export interface NoteFilters {
  userId?: string;
  startDate?: Date;
  endDate?: Date;
  noteNumber?: string;
  year?: number;
}

export interface NoteSummary {
  totalNotes: number;
  totalTradeValue: number;
  totalNetValue: number;
  totalExpenses: number;
  totalIrrfDayTrade: number;
  totalBmfFees: number;
  notesByMonth: Array<{ month: string; count: number; tradeValue: number; irrfDayTrade: number }>;
  availableYears: number[];
}

export interface IBrokerageNoteRepository {
  create(data: CreateNoteData): Promise<BrokerageNote>;
  createMany(data: CreateNoteData[]): Promise<number>;
  findById(id: string): Promise<BrokerageNote | null>;
  findByIdWithOperations(id: string): Promise<(BrokerageNote & { operations: NoteOperation[] }) | null>;
  findAll(filters: NoteFilters, page: number, limit: number): Promise<{ notes: BrokerageNote[]; total: number }>;
  getSummary(userId: string, year?: number): Promise<NoteSummary>;
  getOperations(noteId: string): Promise<NoteOperation[]>;
  countByUser(userId: string): Promise<number>;
  countAll(): Promise<number>;
  getAvailableYears(userId?: string): Promise<number[]>;
}
