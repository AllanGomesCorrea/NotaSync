export interface NoteOperation {
  id: string;
  brokerageNoteId: string;
  operationType: string;
  commodity: string;
  expiration: Date | null;
  quantity: number;
  price: number;
  tradeType: string | null;
  operationValue: number;
  debitCredit: string;
  operationalFee: number | null;
}
