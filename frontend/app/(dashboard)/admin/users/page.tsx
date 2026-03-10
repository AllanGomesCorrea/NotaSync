"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { User, ApiResponse, PaginationMeta } from "@/types";
import { Loader2, Eye } from "lucide-react";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.fetch<ApiResponse<User[]>>("/api/admin/users?limit=50")
      .then((res) => { setUsers(res.data); setMeta(res.meta || null); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-serif text-2xl tracking-tight">Usuários</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {meta ? `${meta.total} usuário${meta.total !== 1 ? "s" : ""} cadastrado${meta.total !== 1 ? "s" : ""}` : "Carregando..."}
        </p>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center"><Loader2 className="size-8 animate-spin text-primary" /></div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Nome</th>
                <th className="px-4 py-3 text-left font-medium">E-mail</th>
                <th className="px-4 py-3 text-left font-medium">Perfil</th>
                <th className="px-4 py-3 text-left font-medium">Cadastro</th>
                <th className="px-4 py-3 text-center font-medium">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                  <td className="px-4 py-3">
                    <Badge variant={u.role === "SUPER_ADMIN" ? "default" : "outline"}>
                      {u.role === "SUPER_ADMIN" ? "Admin" : "Usuário"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(u.createdAt).toLocaleDateString("pt-BR")}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Link href={`/admin/users/${u.id}`}>
                      <Button variant="ghost" size="icon-sm"><Eye className="size-4" /></Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
