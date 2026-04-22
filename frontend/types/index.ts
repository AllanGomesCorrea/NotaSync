export interface User {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "USER";
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BrokerageNote {
  id: string;
  userId: string;
  noteNumber: string;
  tradeDate: string;
  sheet: string | null;
  brokerName: string | null;
  brokerCnpj: string | null;
  clientName: string | null;
  clientCpf: string | null;
  sellAvailable: number | null;
  buyAvailable: number | null;
  sellOptions: number | null;
  buyOptions: number | null;
  tradeValue: number | null;
  irrf: number | null;
  irrfDayTrade: number | null;
  operationalFee: number | null;
  bmfFees: number | null;
  bmfRegistrationFee: number | null;
  otherCosts: number | null;
  iss: number | null;
  dayTradeAdjustment: number | null;
  totalExpenses: number | null;
  positionAdjustment: number | null;
  others: number | null;
  irrfBrokerage: number | null;
  brokerage: number | null;
  investmentAccountTotal: number | null;
  normalAccountTotal: number | null;
  netTotal: number | null;
  netTotalNote: number | null;
  importJobId: string | null;
  createdAt: string;
}

export interface NoteOperation {
  id: string;
  operationType: string;
  commodity: string;
  quantity: number;
  price: number;
  tradeType: string | null;
  operationValue: number;
  debitCredit: string;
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

export interface UserWithStatus extends User {
  isActive: boolean;
  notesCount?: number;
}

export interface ImportJob {
  id: string;
  fileName: string;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  totalNotes: number;
  processedNotes: number;
  errorMessage: string | null;
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  data: T;
  message: string;
  meta?: PaginationMeta;
}

export interface SystemStats {
  totalUsers: number;
  totalNotes: number;
  totalImports: number;
}
