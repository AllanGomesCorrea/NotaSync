"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { Upload, FileText, CheckCircle2, AlertCircle, Loader2, X } from "lucide-react";

export default function ImportPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<{ notesCreated: number } | null>(null);
  const [error, setError] = useState("");

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files[0];
    if (dropped?.type === "application/pdf") setFile(dropped);
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await api.fetch<{ data: { notesCreated: number }; message: string }>(
        "/api/notes/import",
        { method: "POST", body: formData },
      );
      setResult(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao importar");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-serif text-2xl tracking-tight">Importar Notas</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Faça upload do PDF da sua nota de corretagem para extração automática dos dados.
        </p>
      </div>

      {result ? (
        <Card>
          <CardContent className="flex flex-col items-center py-16 text-center">
            <CheckCircle2 className="mb-4 size-14 text-success" />
            <h3 className="text-xl font-semibold">Importação concluída!</h3>
            <p className="mt-2 text-muted-foreground">
              <strong>{result.notesCreated}</strong> nota{result.notesCreated !== 1 && "s"} importada{result.notesCreated !== 1 && "s"} com sucesso.
            </p>
            <div className="mt-6 flex gap-3">
              <Button variant="outline" onClick={() => { setResult(null); setFile(null); }}>
                Importar outra
              </Button>
              <Button onClick={() => router.push("/notes")}>Ver notas</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Upload de PDF</CardTitle>
            <CardDescription>Suporta PDFs com múltiplas notas de corretagem (B3 / Genial CCTVM)</CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="size-4 shrink-0" />
                {error}
              </div>
            )}

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => fileRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border py-16 transition-colors hover:border-primary/50 hover:bg-muted/30"
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              {file ? (
                <div className="flex items-center gap-3">
                  <FileText className="size-8 text-primary" />
                  <div>
                    <p className="font-medium">{file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); setFile(null); }}
                    className="ml-2 rounded-full p-1 hover:bg-muted"
                  >
                    <X className="size-4 text-muted-foreground" />
                  </button>
                </div>
              ) : (
                <>
                  <Upload className="mb-4 size-10 text-muted-foreground/50" />
                  <p className="font-medium">Arraste o PDF aqui ou clique para selecionar</p>
                  <p className="mt-1 text-sm text-muted-foreground">Apenas arquivos PDF, máximo 10MB</p>
                </>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <Button onClick={handleUpload} disabled={!file || uploading}>
                {uploading && <Loader2 className="mr-2 size-4 animate-spin" />}
                {uploading ? "Processando..." : "Importar nota"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
