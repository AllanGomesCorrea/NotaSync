"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { BrokerageNote, NoteSummary, ApiResponse, PaginationMeta } from "@/types";
import { Input } from "@/components/ui/input";
import { FileText, ChevronLeft, ChevronRight, Loader2, Eye, Search } from "lucide-react";
import { YearFilter } from "@/components/filters/YearFilter";

function formatCurrency(v: number | null) {
  if (v === null) return "—";
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", signDisplay: "exceptZero" }).format(v);
}

function valueColor(v: number | null) {
  if (v === null || v === 0) return "";
  return v > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400";
}

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

function getTradeValue(note: BrokerageNote) {
  if (note.tradeValue && note.tradeValue !== 0) return note.tradeValue;
  return (note.sellAvailable || 0) + (note.buyAvailable || 0);
}

export default function NotesPage() {
  const [notes, setNotes] = useState<BrokerageNote[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [year, setYear] = useState<number | null>(null);
  const [availableYears, setAvailableYears] = useState<number[]>([]);

  useEffect(() => {
    api.fetch<ApiResponse<NoteSummary>>("/api/notes/summary")
      .then((res) => { if (res.data.availableYears?.length) setAvailableYears(res.data.availableYears); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "15" });
    if (searchQuery) params.set("noteNumber", searchQuery);
    if (year) params.set("year", String(year));
    api.fetch<ApiResponse<BrokerageNote[]>>(`/api/notes?${params}`)
      .then((res) => {
        setNotes(res.data);
        setMeta(res.meta || null);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, searchQuery, year]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(search.trim());
  };

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl tracking-tight">Notas de Corretagem</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {meta ? `${meta.total} nota${meta.total !== 1 ? "s" : ""} encontrada${meta.total !== 1 ? "s" : ""}` : "Carregando..."}
          </p>
        </div>
        <Link href="/import">
          <Button>Importar PDF</Button>
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative max-w-xs">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por nr. nota..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Buscar
          </button>
          {searchQuery && (
            <button
              type="button"
              onClick={() => { setSearch(""); setSearchQuery(""); setPage(1); }}
              className="inline-flex h-8 items-center rounded-lg border border-border px-3 text-sm hover:bg-muted transition-colors"
            >
              Limpar
            </button>
          )}
        </form>

        <div className="ml-auto">
          <YearFilter availableYears={availableYears} year={year} onChange={(y) => { setYear(y); setPage(1); }} />
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      ) : notes.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-center">
            <FileText className="mb-4 size-12 text-muted-foreground/40" />
            <h3 className="text-lg font-medium">Nenhuma nota encontrada</h3>
            <p className="mt-1 text-sm text-muted-foreground">Importe seu primeiro PDF para começar.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Nr. Nota</th>
                  <th className="px-4 py-3 text-left font-medium">Data Pregão</th>
                  <th className="px-4 py-3 text-left font-medium">Corretora</th>
                  <th className="px-4 py-3 text-right font-medium">Valor Negócios</th>
                  <th className="px-4 py-3 text-right font-medium">Líquido Nota</th>
                  <th className="px-4 py-3 text-right font-medium">IRRF DT</th>
                  <th className="px-4 py-3 text-center font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {notes.map((note) => (
                  <tr key={note.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs">
                      <Badge variant="outline">{note.noteNumber}</Badge>
                    </td>
                    <td className="px-4 py-3">{formatDate(note.tradeDate)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{note.brokerName || "—"}</td>
                    <td className={`px-4 py-3 text-right font-mono ${valueColor(getTradeValue(note))}`}>{formatCurrency(getTradeValue(note))}</td>
                    <td className={`px-4 py-3 text-right font-mono font-medium ${valueColor(note.netTotalNote)}`}>{formatCurrency(note.netTotalNote)}</td>
                    <td className={`px-4 py-3 text-right font-mono text-xs ${valueColor(note.irrfDayTrade)}`}>{formatCurrency(note.irrfDayTrade)}</td>
                    <td className="px-4 py-3 text-center">
                      <Link href={`/notes/${note.id}`}>
                        <Button variant="ghost" size="icon-sm">
                          <Eye className="size-4" />
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Página {meta.page} de {meta.totalPages}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  <ChevronLeft className="size-4" />
                </Button>
                <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
