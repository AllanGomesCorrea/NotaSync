import { Decimal } from "@prisma/client/runtime/library";
import { BrokerageNote } from "../../../domain/entities/BrokerageNote";
import { NoteOperation } from "../../../domain/entities/NoteOperation";
import {
  IBrokerageNoteRepository,
  CreateNoteData,
  NoteFilters,
  NoteSummary,
} from "../../../domain/repositories";
import { prisma } from "../prisma/client";

function decimalToNumber(val: Decimal | null): number | null {
  return val !== null ? val.toNumber() : null;
}

function toNote(row: Record<string, unknown>): BrokerageNote {
  const r = row as Record<string, unknown>;
  return {
    id: r.id as string,
    userId: r.user_id as string,
    noteNumber: r.note_number as string,
    tradeDate: r.trade_date as Date,
    sheet: (r.sheet as string) ?? null,
    brokerName: (r.broker_name as string) ?? null,
    brokerCnpj: (r.broker_cnpj as string) ?? null,
    brokerNumber: (r.broker_number as string) ?? null,
    clientName: (r.client_name as string) ?? null,
    clientCpf: (r.client_cpf as string) ?? null,
    clientCode: (r.client_code as string) ?? null,
    advisorCode: (r.advisor_code as string) ?? null,
    sellAvailable: decimalToNumber(r.sell_available as Decimal | null),
    buyAvailable: decimalToNumber(r.buy_available as Decimal | null),
    sellOptions: decimalToNumber(r.sell_options as Decimal | null),
    buyOptions: decimalToNumber(r.buy_options as Decimal | null),
    tradeValue: decimalToNumber(r.trade_value as Decimal | null),
    irrf: decimalToNumber(r.irrf as Decimal | null),
    irrfDayTrade: decimalToNumber(r.irrf_day_trade as Decimal | null),
    operationalFee: decimalToNumber(r.operational_fee as Decimal | null),
    bmfFees: decimalToNumber(r.bmf_fees as Decimal | null),
    bmfRegistrationFee: decimalToNumber(r.bmf_registration_fee as Decimal | null),
    otherCosts: decimalToNumber(r.other_costs as Decimal | null),
    iss: decimalToNumber(r.iss as Decimal | null),
    dayTradeAdjustment: decimalToNumber(r.day_trade_adjustment as Decimal | null),
    totalExpenses: decimalToNumber(r.total_expenses as Decimal | null),
    positionAdjustment: decimalToNumber(r.position_adjustment as Decimal | null),
    others: decimalToNumber(r.others as Decimal | null),
    irrfBrokerage: decimalToNumber(r.irrf_brokerage as Decimal | null),
    brokerage: decimalToNumber(r.brokerage as Decimal | null),
    investmentAccountTotal: decimalToNumber(r.investment_account_total as Decimal | null),
    normalAccountTotal: decimalToNumber(r.normal_account_total as Decimal | null),
    netTotal: decimalToNumber(r.net_total as Decimal | null),
    netTotalNote: decimalToNumber(r.net_total_note as Decimal | null),
    importJobId: (r.import_job_id as string) ?? null,
    createdAt: r.created_at as Date,
  };
}

function toOperation(row: Record<string, unknown>): NoteOperation {
  const r = row as Record<string, unknown>;
  return {
    id: r.id as string,
    brokerageNoteId: r.brokerage_note_id as string,
    operationType: r.operation_type as string,
    commodity: r.commodity as string,
    expiration: (r.expiration as Date) ?? null,
    quantity: r.quantity as number,
    price: (r.price as Decimal).toNumber(),
    tradeType: (r.trade_type as string) ?? null,
    operationValue: (r.operation_value as Decimal).toNumber(),
    debitCredit: r.debit_credit as string,
    operationalFee: decimalToNumber(r.operational_fee as Decimal | null),
  };
}

function parseMoney(value: string | null | undefined): number | null {
  if (!value) return null;
  const cleaned = value.replace(/\s*[CD]$/, "").replace(/\./g, "").replace(",", ".");
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

export class PrismaBrokerageNoteRepository implements IBrokerageNoteRepository {
  async create(data: CreateNoteData): Promise<BrokerageNote> {
    const row = await prisma.brokerageNote.create({
      data: {
        user_id: data.userId,
        note_number: data.noteNumber,
        trade_date: data.tradeDate,
        sheet: data.sheet,
        broker_name: data.brokerName,
        broker_cnpj: data.brokerCnpj,
        broker_number: data.brokerNumber,
        client_name: data.clientName,
        client_cpf: data.clientCpf,
        client_code: data.clientCode,
        advisor_code: data.advisorCode,
        sell_available: data.sellAvailable,
        buy_available: data.buyAvailable,
        sell_options: data.sellOptions,
        buy_options: data.buyOptions,
        trade_value: data.tradeValue,
        irrf: data.irrf,
        irrf_day_trade: data.irrfDayTrade,
        operational_fee: data.operationalFee,
        bmf_fees: data.bmfFees,
        bmf_registration_fee: data.bmfRegistrationFee,
        other_costs: data.otherCosts,
        iss: data.iss,
        day_trade_adjustment: data.dayTradeAdjustment,
        total_expenses: data.totalExpenses,
        position_adjustment: data.positionAdjustment,
        others: data.others,
        irrf_brokerage: data.irrfBrokerage,
        brokerage: data.brokerage,
        investment_account_total: data.investmentAccountTotal,
        normal_account_total: data.normalAccountTotal,
        net_total: data.netTotal,
        net_total_note: data.netTotalNote,
        import_job_id: data.importJobId,
        operations: data.operations
          ? {
              create: data.operations.map((op) => ({
                operation_type: op.operationType,
                commodity: op.commodity,
                expiration: op.expiration,
                quantity: op.quantity,
                price: op.price,
                trade_type: op.tradeType,
                operation_value: op.operationValue,
                debit_credit: op.debitCredit,
                operational_fee: op.operationalFee,
              })),
            }
          : undefined,
      },
    });
    return toNote(row as unknown as Record<string, unknown>);
  }

  async createMany(data: CreateNoteData[]): Promise<number> {
    let count = 0;
    for (const note of data) {
      const exists = await prisma.brokerageNote.findFirst({
        where: {
          user_id: note.userId,
          note_number: note.noteNumber,
          trade_date: note.tradeDate!,
        },
        select: { id: true },
      });
      if (exists) continue;
      await this.create(note);
      count++;
    }
    return count;
  }

  async findById(id: string): Promise<BrokerageNote | null> {
    const row = await prisma.brokerageNote.findUnique({ where: { id } });
    return row ? toNote(row as unknown as Record<string, unknown>) : null;
  }

  async findByIdWithOperations(
    id: string,
  ): Promise<(BrokerageNote & { operations: NoteOperation[] }) | null> {
    const row = await prisma.brokerageNote.findUnique({
      where: { id },
      include: { operations: true },
    });
    if (!row) return null;
    const ops = (row as unknown as Record<string, unknown>).operations as Record<string, unknown>[];
    return {
      ...toNote(row as unknown as Record<string, unknown>),
      operations: (ops || []).map(toOperation),
    };
  }

  async findAll(
    filters: NoteFilters,
    page: number,
    limit: number,
  ): Promise<{ notes: BrokerageNote[]; total: number }> {
    const where: Record<string, unknown> = {};
    if (filters.userId) where.user_id = filters.userId;
    if (filters.noteNumber) where.note_number = { contains: filters.noteNumber };

    const dateCond: Record<string, Date> = {};
    if (filters.startDate) dateCond.gte = filters.startDate;
    if (filters.endDate) dateCond.lte = filters.endDate;
    if (filters.year) {
      dateCond.gte = new Date(filters.year, 0, 1);
      dateCond.lt = new Date(filters.year + 1, 0, 1);
    }
    if (Object.keys(dateCond).length) where.trade_date = dateCond;

    const [rows, total] = await Promise.all([
      prisma.brokerageNote.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { trade_date: "desc" },
      }),
      prisma.brokerageNote.count({ where }),
    ]);

    return {
      notes: rows.map((r) => toNote(r as unknown as Record<string, unknown>)),
      total,
    };
  }

  async getSummary(userId: string, year?: number): Promise<NoteSummary> {
    const yearStart = year ? new Date(year, 0, 1) : null;
    const yearEnd = year ? new Date(year + 1, 0, 1) : null;

    type StatsRow = {
      total_count: bigint;
      sum_trade_value: Decimal | null;
      sum_sell_available: Decimal | null;
      sum_buy_available: Decimal | null;
      sum_net_total_note: Decimal | null;
      sum_total_expenses: Decimal | null;
      sum_irrf_day_trade: Decimal | null;
      sum_bmf_fees: Decimal | null;
      sum_bmf_registration_fee: Decimal | null;
    };

    type MonthRow = {
      month: string;
      count: bigint;
      net_total: Decimal | null;
      irrf_dt: Decimal | null;
    };

    const statsQuery = yearStart
      ? prisma.$queryRaw<StatsRow[]>`
          SELECT
            COUNT(*)::bigint as total_count,
            SUM(trade_value) as sum_trade_value,
            SUM(sell_available) as sum_sell_available,
            SUM(buy_available) as sum_buy_available,
            SUM(net_total_note) as sum_net_total_note,
            SUM(total_expenses) as sum_total_expenses,
            SUM(irrf_day_trade) as sum_irrf_day_trade,
            SUM(bmf_fees) as sum_bmf_fees,
            SUM(bmf_registration_fee) as sum_bmf_registration_fee
          FROM brokerage_notes
          WHERE user_id = ${userId} AND trade_date >= ${yearStart} AND trade_date < ${yearEnd}
        `
      : prisma.$queryRaw<StatsRow[]>`
          SELECT
            COUNT(*)::bigint as total_count,
            SUM(trade_value) as sum_trade_value,
            SUM(sell_available) as sum_sell_available,
            SUM(buy_available) as sum_buy_available,
            SUM(net_total_note) as sum_net_total_note,
            SUM(total_expenses) as sum_total_expenses,
            SUM(irrf_day_trade) as sum_irrf_day_trade,
            SUM(bmf_fees) as sum_bmf_fees,
            SUM(bmf_registration_fee) as sum_bmf_registration_fee
          FROM brokerage_notes
          WHERE user_id = ${userId}
        `;

    const monthQuery = yearStart
      ? prisma.$queryRaw<MonthRow[]>`
          SELECT
            TO_CHAR(trade_date, 'YYYY-MM') as month,
            COUNT(*)::bigint as count,
            SUM(net_total_note) as net_total,
            SUM(irrf_day_trade) as irrf_dt
          FROM brokerage_notes
          WHERE user_id = ${userId} AND trade_date >= ${yearStart} AND trade_date < ${yearEnd}
          GROUP BY TO_CHAR(trade_date, 'YYYY-MM')
          ORDER BY month DESC
          LIMIT 12
        `
      : prisma.$queryRaw<MonthRow[]>`
          SELECT
            TO_CHAR(trade_date, 'YYYY-MM') as month,
            COUNT(*)::bigint as count,
            SUM(net_total_note) as net_total,
            SUM(irrf_day_trade) as irrf_dt
          FROM brokerage_notes
          WHERE user_id = ${userId}
          GROUP BY TO_CHAR(trade_date, 'YYYY-MM')
          ORDER BY month DESC
          LIMIT 12
        `;

    const yearsQuery = prisma.$queryRaw<Array<{ yr: number }>>`
      SELECT DISTINCT EXTRACT(YEAR FROM trade_date)::int as yr
      FROM brokerage_notes
      WHERE user_id = ${userId}
      ORDER BY yr DESC
    `;

    const [stats, notesByMonth, yearsRows] = await Promise.all([statsQuery, monthQuery, yearsQuery]);

    const s = stats[0];
    const rawTradeValue = s?.sum_trade_value?.toNumber() ?? 0;
    const sellAvail = s?.sum_sell_available?.toNumber() ?? 0;
    const buyAvail = s?.sum_buy_available?.toNumber() ?? 0;
    const totalTradeValue = rawTradeValue || (sellAvail + buyAvail);
    const bmfFees = s?.sum_bmf_fees?.toNumber() ?? 0;
    const bmfRegFee = s?.sum_bmf_registration_fee?.toNumber() ?? 0;

    return {
      totalNotes: Number(s?.total_count ?? 0),
      totalTradeValue,
      totalNetValue: s?.sum_net_total_note?.toNumber() ?? 0,
      totalExpenses: s?.sum_total_expenses?.toNumber() ?? 0,
      totalIrrfDayTrade: s?.sum_irrf_day_trade?.toNumber() ?? 0,
      totalBmfFees: bmfFees + bmfRegFee,
      notesByMonth: notesByMonth.map((r) => ({
        month: r.month,
        count: Number(r.count),
        tradeValue: r.net_total?.toNumber() ?? 0,
        irrfDayTrade: r.irrf_dt?.toNumber() ?? 0,
      })),
      availableYears: yearsRows.map((r) => r.yr),
    };
  }

  async getOperations(noteId: string): Promise<NoteOperation[]> {
    const rows = await prisma.noteOperation.findMany({
      where: { brokerage_note_id: noteId },
    });
    return rows.map((r) => toOperation(r as unknown as Record<string, unknown>));
  }

  async countByUser(userId: string): Promise<number> {
    return prisma.brokerageNote.count({ where: { user_id: userId } });
  }

  async countAll(): Promise<number> {
    return prisma.brokerageNote.count();
  }

  async getAvailableYears(userId?: string): Promise<number[]> {
    const rows = userId
      ? await prisma.$queryRaw<Array<{ yr: number }>>`
          SELECT DISTINCT EXTRACT(YEAR FROM trade_date)::int as yr
          FROM brokerage_notes WHERE user_id = ${userId} ORDER BY yr DESC`
      : await prisma.$queryRaw<Array<{ yr: number }>>`
          SELECT DISTINCT EXTRACT(YEAR FROM trade_date)::int as yr
          FROM brokerage_notes ORDER BY yr DESC`;
    return rows.map((r) => r.yr);
  }
}
