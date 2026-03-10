import fs from "fs";
import { CreateNoteData, CreateOperationData } from "../../domain/repositories";

interface ParsedNote {
  nr_nota?: string;
  data_pregao?: string;
  folha?: string;
  corretora?: string;
  cnpj_corretora?: string;
  nr_corretora?: string;
  cliente?: string;
  cpf?: string;
  codigo_cliente?: string;
  assessor?: string;
  venda_disponivel?: string;
  compra_disponivel?: string;
  venda_opcoes?: string;
  compra_opcoes?: string;
  valor_dos_negocios?: string;
  irrf?: string;
  irrf_day_trade?: string;
  taxa_operacional?: string;
  taxas_bmf?: string;
  taxa_registro_bmf?: string;
  outros_custos?: string;
  iss?: string;
  ajuste_day_trade?: string;
  total_das_despesas?: string;
  ajuste_de_posicao?: string;
  outros?: string;
  irrf_corretagem?: string;
  corretagem?: string;
  total_conta_investimento?: string;
  total_conta_normal?: string;
  total_liquido?: string;
  total_liquido_da_nota?: string;
  operacoes?: string;
}

interface ParsedOperation {
  cv: string;
  mercadoria: string;
  vencimento: string;
  quantidade: string;
  preco: string;
  tipo: string;
  valor: string;
  dc: string;
  taxa_op: string;
}

export class PdfParserService {
  async parseFile(filePath: string): Promise<CreateNoteData[]> {
    const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const data = new Uint8Array(fs.readFileSync(filePath));
    const doc = await pdfjsLib.getDocument({ data, useSystemFonts: true }).promise;

    const notes: CreateNoteData[] = [];

    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      const lines = this.extractLines(tc.items as Array<{ str: string; transform: number[] }>);

      if (lines.some((l) => /NOTA\s+DE\s+CORRETAGEM/i.test(l))) {
        const parsed = this.parseNotaFromLines(lines);
        const noteData = this.toCreateNoteData(parsed);
        if (noteData) notes.push(noteData);
      }
    }

    return notes;
  }

  async parseBuffer(buffer: Buffer): Promise<CreateNoteData[]> {
    const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const data = new Uint8Array(buffer);
    const doc = await pdfjsLib.getDocument({ data, useSystemFonts: true }).promise;

    const notes: CreateNoteData[] = [];

    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      const lines = this.extractLines(tc.items as Array<{ str: string; transform: number[] }>);

      if (lines.some((l) => /NOTA\s+DE\s+CORRETAGEM/i.test(l))) {
        const parsed = this.parseNotaFromLines(lines);
        const noteData = this.toCreateNoteData(parsed);
        if (noteData) notes.push(noteData);
      }
    }

    return notes;
  }

  private extractLines(items: Array<{ str: string; transform: number[] }>): string[] {
    const groups: { y: number; items: Array<{ str: string; x: number }> }[] = [];

    for (const item of items) {
      if (!item.str) continue;
      const y = Math.round(item.transform[5]);
      const x = Math.round(item.transform[4]);
      let group = groups.find((g) => Math.abs(g.y - y) <= 3);
      if (!group) {
        group = { y, items: [] };
        groups.push(group);
      }
      group.items.push({ str: item.str, x });
    }

    groups.sort((a, b) => b.y - a.y);

    const lines: string[] = [];
    for (const group of groups) {
      group.items.sort((a, b) => a.x - b.x);
      const line = group.items
        .map((i) => i.str)
        .join(" ")
        .trim();
      if (line) lines.push(line);
    }

    return lines;
  }

  private parseNotaFromLines(lines: string[]): ParsedNote {
    const nota: ParsedNote = {};
    const totalLines = lines.length;

    for (let i = 0; i < totalLines; i++) {
      const line = lines[i];
      const nextLine = i + 1 < totalLines ? lines[i + 1] : "";

      if (/Data\s*preg/i.test(line) && /Nr\.\s*nota/i.test(line)) {
        const dateMatch = nextLine.match(/(\d{2}\/\d{2}\/\d{4})/);
        if (dateMatch) {
          nota.data_pregao = dateMatch[1];
          const nums = nextLine.replace(dateMatch[1], "").trim().split(/\s+/).filter((p) => /^\d+$/.test(p));
          if (nums.length >= 2) {
            const sorted = [...nums].sort((a, b) => a.length - b.length);
            nota.folha = sorted[0];
            nota.nr_nota = sorted[sorted.length - 1];
          } else if (nums.length === 1) {
            nota.nr_nota = nums[0];
          }
        }
      }

      if (/Corretora/i.test(line) && /C\.N\.P\.J/i.test(line)) {
        const cnpj = nextLine.match(/([\d]{2}\.[\d]{3}\.[\d]{3}\/[\d]{4}-[\d]{2})/);
        if (cnpj) {
          nota.cnpj_corretora = cnpj[1].trim();
          const before = nextLine.substring(0, nextLine.indexOf(cnpj[1])).replace(/Fone:.*$/, "").trim();
          if (before) nota.corretora = before;
        }
      }

      if (/N.mero da corretora/i.test(line)) {
        const nrCorr = lines[i + 1]?.match(/(\d[\d\-]+)$/);
        if (nrCorr) nota.nr_corretora = nrCorr[1].trim();
        const nr2 = line.match(/(\d[\d\-]+)\s*$/);
        if (!nrCorr && nr2) nota.nr_corretora = nr2[1].trim();
      }

      if (/Internet:.*?([\d\-]+)\s*$/i.test(line)) {
        const nr = line.match(/([\d][\d\-]+)\s*$/);
        if (nr) nota.nr_corretora = nr[1].trim();
      }

      if (/Cliente\s*C\.N\.P\.J/i.test(line) || /ClienteC\.N\.P\.J/i.test(line)) {
        const cpfMatch = nextLine.match(/([\d]{3}\.[\d]{3}\.[\d]{3}-[\d]{2})/);
        if (cpfMatch) {
          nota.cpf = cpfMatch[1].trim();
          const name = nextLine.replace(cpfMatch[1], "").trim();
          if (name) nota.cliente = name;
        }
      }

      if (/C.digo\s*do\s*cliente/i.test(line)) {
        const cod = nextLine.match(/^(\d+)/);
        if (cod) nota.codigo_cliente = cod[1].trim();
        const ass = nextLine.match(/\|\s+(\d+)/);
        if (ass) nota.assessor = ass[1].trim();
      }

      if (/^C\/V\s+Mercadoria/i.test(line)) {
        const ops: ParsedOperation[] = [];
        let j = i + 1;
        while (j < totalLines && !/Venda\s+dispon/i.test(lines[j])) {
          const op = this.parseOperacao(lines[j]);
          if (op) ops.push(op);
          j++;
        }
        nota.operacoes = JSON.stringify(ops);
      }

      if (/Valor\s*dos\s*neg/i.test(line) && !/IRRF/.test(line)) {
        const vals = this.extractValues(nextLine);
        if (vals.length >= 5) {
          nota.venda_disponivel = vals[0];
          nota.compra_disponivel = vals[1];
          nota.venda_opcoes = vals[2];
          nota.compra_opcoes = vals[3];
          nota.valor_dos_negocios = vals[4];
        } else if (vals.length >= 1) {
          nota.valor_dos_negocios = vals[vals.length - 1];
        }
      }

      if (/IRRF\s*Day\s*Trade/i.test(line) && /Taxa\s*registro/i.test(line)) {
        const vals = this.extractValues(nextLine);
        if (vals.length >= 5) {
          nota.irrf = vals[0];
          nota.irrf_day_trade = vals[1];
          nota.taxa_operacional = vals[2];
          nota.taxa_registro_bmf = vals[3];
          nota.taxas_bmf = vals[4];
        }
      }

      if (/Total\s*das\s*despesas/i.test(line) && /Outros\s*Custos/i.test(line)) {
        const vals = this.extractValues(nextLine);
        if (vals.length >= 5) {
          nota.outros_custos = vals[0];
          nota.iss = vals[1];
          nota.ajuste_de_posicao = vals[2];
          nota.ajuste_day_trade = vals[3];
          nota.total_das_despesas = vals[4];
        }
      }

      if (/Total\s*l.quido\s*da\s*nota/i.test(line) && /Corretagem/i.test(line)) {
        const vals = this.extractValues(nextLine);
        if (vals.length >= 7) {
          nota.outros = vals[0];
          nota.irrf_corretagem = vals[1];
          nota.corretagem = vals[2];
          nota.total_conta_investimento = vals[3];
          nota.total_conta_normal = vals[4];
          nota.total_liquido = vals[5];
          nota.total_liquido_da_nota = vals[6];
        } else if (vals.length >= 6) {
          nota.outros = vals[0];
          nota.irrf_corretagem = vals[1];
          nota.total_conta_investimento = vals[2];
          nota.total_conta_normal = vals[3];
          nota.total_liquido = vals[4];
          nota.total_liquido_da_nota = vals[5];
        } else if (vals.length >= 2) {
          nota.total_liquido_da_nota = vals[vals.length - 1];
          nota.total_liquido = vals[vals.length - 2];
        }
      }
    }

    return nota;
  }

  private parseOperacao(line: string): ParsedOperation | null {
    const m = line.match(
      /^([CV])\s+(.+?)\s+(\d{2}\/\d{2}\/\d{4})\s+(\d+)\s+([\d.,]+)\s+(.*?)\s+([\d.,]+)\s+([DC])\s+([\d.,]+)$/,
    );
    if (!m) return null;
    return {
      cv: m[1],
      mercadoria: m[2].trim(),
      vencimento: m[3],
      quantidade: m[4],
      preco: m[5],
      tipo: m[6].trim(),
      valor: m[7],
      dc: m[8],
      taxa_op: m[9],
    };
  }

  private extractValues(line: string): string[] {
    if (!line) return [];
    const tokens = line.trim().split(/\s+/);
    const numbers: string[] = [];
    let lastWasNumber = false;

    for (const t of tokens) {
      if (/^[\d.,]+$/.test(t)) {
        numbers.push(t);
        lastWasNumber = true;
      } else if (/^[CD]$/.test(t) && lastWasNumber && numbers.length > 0) {
        numbers[numbers.length - 1] = `${numbers[numbers.length - 1]} ${t}`;
        lastWasNumber = false;
      } else {
        lastWasNumber = false;
      }
    }

    return numbers;
  }

  private parseMoney(value: string | undefined): number | null {
    if (!value) return null;
    const hasDebit = /\s+D$/.test(value);
    const cleaned = value.replace(/\s*[CD]$/, "").replace(/\./g, "").replace(",", ".");
    const num = parseFloat(cleaned);
    if (isNaN(num)) return null;
    return hasDebit ? -Math.abs(num) : Math.abs(num);
  }

  private asExpense(value: number | null): number | null {
    if (value === null || value === 0) return value;
    return -Math.abs(value);
  }

  private parseDate(dateStr: string | undefined): Date | null {
    if (!dateStr) return null;
    const [day, month, year] = dateStr.split("/");
    if (!day || !month || !year) return null;
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
  }

  private toCreateNoteData(parsed: ParsedNote): CreateNoteData | null {
    const tradeDate = this.parseDate(parsed.data_pregao);
    if (!parsed.nr_nota || !tradeDate) return null;

    let operations: CreateOperationData[] | undefined;
    if (parsed.operacoes) {
      try {
        const ops = JSON.parse(parsed.operacoes) as ParsedOperation[];
        operations = ops.map((op) => ({
          operationType: op.cv,
          commodity: op.mercadoria,
          expiration: this.parseDate(op.vencimento),
          quantity: parseInt(op.quantidade, 10) || 0,
          price: this.parseMoney(op.preco) ?? 0,
          tradeType: op.tipo || null,
          operationValue: this.parseMoney(op.valor) ?? 0,
          debitCredit: op.dc,
          operationalFee: this.parseMoney(op.taxa_op),
        }));
      } catch {
        operations = undefined;
      }
    }

    return {
      userId: "",
      noteNumber: parsed.nr_nota,
      tradeDate,
      sheet: parsed.folha || null,
      brokerName: parsed.corretora || null,
      brokerCnpj: parsed.cnpj_corretora || null,
      brokerNumber: parsed.nr_corretora || null,
      clientName: parsed.cliente || null,
      clientCpf: parsed.cpf || null,
      clientCode: parsed.codigo_cliente || null,
      advisorCode: parsed.assessor || null,
      sellAvailable: this.parseMoney(parsed.venda_disponivel),
      buyAvailable: this.parseMoney(parsed.compra_disponivel),
      sellOptions: this.parseMoney(parsed.venda_opcoes),
      buyOptions: this.parseMoney(parsed.compra_opcoes),
      tradeValue: this.parseMoney(parsed.valor_dos_negocios),
      irrf: this.asExpense(this.parseMoney(parsed.irrf)),
      irrfDayTrade: this.asExpense(this.parseMoney(parsed.irrf_day_trade)),
      operationalFee: this.asExpense(this.parseMoney(parsed.taxa_operacional)),
      bmfFees: this.asExpense(this.parseMoney(parsed.taxas_bmf)),
      bmfRegistrationFee: this.asExpense(this.parseMoney(parsed.taxa_registro_bmf)),
      otherCosts: this.asExpense(this.parseMoney(parsed.outros_custos)),
      iss: this.asExpense(this.parseMoney(parsed.iss)),
      dayTradeAdjustment: this.parseMoney(parsed.ajuste_day_trade),
      totalExpenses: this.asExpense(this.parseMoney(parsed.total_das_despesas)),
      positionAdjustment: this.parseMoney(parsed.ajuste_de_posicao),
      others: this.parseMoney(parsed.outros),
      irrfBrokerage: this.asExpense(this.parseMoney(parsed.irrf_corretagem)),
      brokerage: this.asExpense(this.parseMoney(parsed.corretagem)),
      investmentAccountTotal: this.parseMoney(parsed.total_conta_investimento),
      normalAccountTotal: this.parseMoney(parsed.total_conta_normal),
      netTotal: this.parseMoney(parsed.total_liquido),
      netTotalNote: this.parseMoney(parsed.total_liquido_da_nota),
      operations,
    };
  }
}
