"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { BrokerageNote, NoteOperation, ApiResponse } from "@/types";
import { ArrowLeft, Loader2 } from "lucide-react";

function fmt(v: number | null) {
  if (v === null || v === undefined) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", signDisplay: "exceptZero" }).format(v);
}

function valueColor(v: number | null) {
  if (v === null || v === undefined || v === 0) return "";
  return v > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400";
}

function getTradeValue(note: BrokerageNote) {
  if (note.tradeValue && note.tradeValue !== 0) return note.tradeValue;
  return (note.sellAvailable || 0) + (note.buyAvailable || 0);
}

export default function NoteDetailPage() {
  const params = useParams();
  const [note, setNote] = useState<(BrokerageNote & { operations: NoteOperation[] }) | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.fetch<ApiResponse<BrokerageNote & { operations: NoteOperation[] }>>(`/api/notes/${params.id}`)
      .then((res) => setNote(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="size-8 animate-spin text-primary" /></div>;
  }

  if (!note) {
    return <div className="py-16 text-center text-muted-foreground">Nota não encontrada.</div>;
  }

  const fields = [
    ["Nr. Nota", note.noteNumber],
    ["Data Pregão", new Date(note.tradeDate).toLocaleDateString("pt-BR", { timeZone: "UTC" })],
    ["Corretora", note.brokerName],
    ["CNPJ Corretora", note.brokerCnpj],
    ["Cliente", note.clientName],
    ["CPF", note.clientCpf],
  ];

  const financials: [string, number | null][] = [
    ["Valor dos Negócios", getTradeValue(note)],
    ["IRRF", note.irrf],
    ["IRRF Day Trade", note.irrfDayTrade],
    ["Taxas BM&F", note.bmfFees],
    ["Taxa Registro BM&F", note.bmfRegistrationFee],
    ["Total Despesas", note.totalExpenses],
    ["Líquido Total", note.netTotal],
    ["Líquido da Nota", note.netTotalNote],
  ];

  return (
    <div>
      <div className="mb-6">
        <Link href="/notes">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-1.5 size-4" />
            Voltar
          </Button>
        </Link>
      </div>

      <div className="mb-8 flex items-center gap-3">
        <h1 className="font-serif text-2xl tracking-tight">Nota #{note.noteNumber}</h1>
        <Badge variant="outline">{new Date(note.tradeDate).toLocaleDateString("pt-BR", { timeZone: "UTC" })}</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Dados Gerais</CardTitle></CardHeader>
          <CardContent>
            <dl className="space-y-2">
              {fields.map(([label, value]) => (
                <div key={label as string} className="flex justify-between">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-sm font-medium">{value || "—"}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Valores Financeiros</CardTitle></CardHeader>
          <CardContent>
            <dl className="space-y-2">
              {financials.map(([label, value]) => (
                <div key={label} className="flex justify-between">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className={`text-sm font-mono font-medium ${valueColor(value)}`}>{fmt(value)}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>

      {note.operations && note.operations.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Operações ({note.operations.length})</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">C/V</th>
                  <th className="px-3 py-2 text-left font-medium">Mercadoria</th>
                  <th className="px-3 py-2 text-right font-medium">Qtd</th>
                  <th className="px-3 py-2 text-right font-medium">Preço</th>
                  <th className="px-3 py-2 text-right font-medium">Valor Op.</th>
                  <th className="px-3 py-2 text-center font-medium">D/C</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {note.operations.map((op) => (
                  <tr key={op.id}>
                    <td className="px-3 py-2">
                      <Badge variant={op.operationType === "C" ? "default" : "secondary"}>
                        {op.operationType === "C" ? "Compra" : "Venda"}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">{op.commodity}</td>
                    <td className="px-3 py-2 text-right">{op.quantity}</td>
                    <td className="px-3 py-2 text-right font-mono">{fmt(op.price)}</td>
                    <td className="px-3 py-2 text-right font-mono font-medium">{fmt(op.operationValue)}</td>
                    <td className="px-3 py-2 text-center">
                      <Badge variant="outline">{op.debitCredit}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
