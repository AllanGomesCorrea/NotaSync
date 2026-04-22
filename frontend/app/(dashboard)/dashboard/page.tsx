"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { NoteSummary, ApiResponse } from "@/types";
import { FileText, DollarSign, Loader2, Receipt, Landmark } from "lucide-react";
import { YearFilter } from "@/components/filters/YearFilter";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", signDisplay: "exceptZero" }).format(value);
}

export default function DashboardPage() {
  const [summary, setSummary] = useState<NoteSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState<number | null>(null);
  const [availableYears, setAvailableYears] = useState<number[]>([]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (year) params.set("year", String(year));
    api.fetch<ApiResponse<NoteSummary>>(`/api/notes/summary?${params}`)
      .then((res) => {
        setSummary(res.data);
        if (res.data.availableYears?.length) {
          setAvailableYears(res.data.availableYears);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [year]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  const stats = [
    {
      label: "Total de Notas",
      value: summary?.totalNotes || 0,
      icon: FileText,
      color: "text-primary",
      bg: "bg-primary/10",
    },
    {
      label: "IRRF Day Trade",
      value: formatCurrency(summary?.totalIrrfDayTrade || 0),
      icon: Receipt,
      color: "text-amber-600",
      bg: "bg-amber-500/10",
    },
    {
      label: "Taxas BM&F",
      value: formatCurrency(summary?.totalBmfFees || 0),
      icon: Landmark,
      color: "text-destructive",
      bg: "bg-destructive/10",
    },
    {
      label: "Líquido Total",
      value: formatCurrency(summary?.totalNetValue || 0),
      icon: DollarSign,
      color: "text-info",
      bg: "bg-info/10",
    },
  ];

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Resumo das suas notas de corretagem importadas.
          </p>
        </div>
        <YearFilter availableYears={availableYears} year={year} onChange={setYear} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                  <p className="mt-1 text-xl font-semibold tracking-tight">{stat.value}</p>
                </div>
                <div className={`flex size-10 items-center justify-center rounded-lg ${stat.bg}`}>
                  <stat.icon className={`size-5 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {summary && summary.notesByMonth.length > 0 && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Líquido por Mês</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-2 flex items-center gap-4 text-xs font-medium text-muted-foreground">
              <span className="w-20 shrink-0">Período</span>
              <span className="flex-1">Líquido</span>
              <span className="w-28 shrink-0 text-right">Valor</span>
              <span className="w-24 shrink-0 text-right">IRRF DT</span>
              <span className="w-12 shrink-0 text-right">Notas</span>
            </div>
            <div className="space-y-3">
              {summary.notesByMonth.map((m) => {
                const absValues = summary.notesByMonth.map((x) => Math.abs(x.tradeValue || 0));
                const maxVal = Math.max(...absValues, 1);
                const pct = (Math.abs(m.tradeValue || 0) / maxVal) * 100;
                const isNeg = (m.tradeValue || 0) < 0;
                return (
                  <div key={m.month} className="flex items-center gap-4">
                    <span className="w-20 shrink-0 text-sm font-mono text-muted-foreground">
                      {m.month}
                    </span>
                    <div className="flex-1">
                      <div className="h-6 w-full rounded bg-muted">
                        <div
                          className={`h-6 rounded transition-all ${isNeg ? "bg-red-500/70" : "bg-emerald-500/70"}`}
                          style={{ width: `${Math.max(pct, 2)}%` }}
                        />
                      </div>
                    </div>
                    <span className={`w-28 shrink-0 text-right text-sm font-medium ${isNeg ? "text-red-600" : "text-emerald-600"}`}>
                      {formatCurrency(m.tradeValue)}
                    </span>
                    <span className="w-24 shrink-0 text-right text-xs font-mono text-amber-600">
                      {formatCurrency(m.irrfDayTrade)}
                    </span>
                    <span className="w-12 shrink-0 text-right text-xs text-muted-foreground">
                      {m.count} nota{m.count !== 1 && "s"}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {(!summary || summary.totalNotes === 0) && (
        <Card className="mt-8">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <FileText className="mb-4 size-12 text-muted-foreground/40" />
            <h3 className="text-lg font-medium">Nenhuma nota importada</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Comece importando seu primeiro PDF de nota de corretagem.
            </p>
            <a
              href="/import"
              className="mt-4 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Importar nota
            </a>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
