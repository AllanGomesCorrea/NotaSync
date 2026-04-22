"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { UserWithStatus, ApiResponse } from "@/types";
import { ArrowLeft, Loader2, ShieldAlert, ShieldCheck, Trash2, KeyRound } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function AdminUserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [user, setUser] = useState<UserWithStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [resettingPwd, setResettingPwd] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [showPwdForm, setShowPwdForm] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    api.fetch<ApiResponse<UserWithStatus>>(`/api/admin/users/${params.id}`)
      .then((res) => setUser(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [params.id]);

  const handleToggleActive = async () => {
    if (!user) return;
    setToggling(true);
    try {
      const res = await api.fetch<ApiResponse<UserWithStatus>>(`/api/admin/users/${user.id}/active`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      setUser(res.data);
    } catch {
      // silently fail
    } finally {
      setToggling(false);
    }
  };

  const handleDelete = async () => {
    if (!user) return;
    setDeleting(true);
    try {
      await api.fetch<ApiResponse<null>>(`/api/admin/users/${user.id}`, { method: "DELETE" });
      router.push("/admin/users");
    } catch {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleResetPassword = async () => {
    if (!user || newPassword.length < 6) {
      setPwdMsg({ ok: false, text: "A senha deve ter no mínimo 6 caracteres." });
      return;
    }
    setResettingPwd(true);
    setPwdMsg(null);
    try {
      await api.fetch<ApiResponse<UserWithStatus>>(`/api/admin/users/${user.id}/password`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      });
      setPwdMsg({ ok: true, text: "Senha redefinida com sucesso." });
      setNewPassword("");
      setShowPwdForm(false);
    } catch {
      setPwdMsg({ ok: false, text: "Erro ao redefinir a senha." });
    } finally {
      setResettingPwd(false);
    }
  };

  if (loading) return <div className="flex h-64 items-center justify-center"><Loader2 className="size-8 animate-spin text-primary" /></div>;
  if (!user) return <div className="py-16 text-center text-muted-foreground">Usuário não encontrado.</div>;

  const isSuperAdmin = user.role === "SUPER_ADMIN";

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/users"><Button variant="ghost" size="sm"><ArrowLeft className="mr-1.5 size-4" />Voltar</Button></Link>
      </div>

      <div className="grid gap-6 max-w-2xl">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{user.name}</CardTitle>
              {!isSuperAdmin && (
                <Badge variant={user.isActive ? "default" : "secondary"}>
                  {user.isActive ? "Ativo" : "Desativado"}
                </Badge>
              )}
              {isSuperAdmin && (
                <Badge variant="default">Super Admin</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3">
              <div className="flex justify-between">
                <dt className="text-sm text-muted-foreground">E-mail</dt>
                <dd className="text-sm">{user.email}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sm text-muted-foreground">Perfil</dt>
                <dd><Badge variant={isSuperAdmin ? "default" : "outline"}>{user.role}</Badge></dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sm text-muted-foreground">Status</dt>
                <dd className="text-sm">{user.isActive !== false ? "Ativo" : "Desativado"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-sm text-muted-foreground">Cadastro</dt>
                <dd className="text-sm">{new Date(user.createdAt).toLocaleDateString("pt-BR")}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {!isSuperAdmin && (
          <Card>
            <CardHeader>
              <CardTitle>Ações</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-border p-4">
                <div>
                  <p className="text-sm font-medium">
                    {user.isActive ? "Desativar usuário" : "Reativar usuário"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {user.isActive
                      ? "O usuário não poderá mais fazer login."
                      : "O usuário poderá fazer login novamente."}
                  </p>
                </div>
                <button
                  onClick={handleToggleActive}
                  disabled={toggling}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors ${
                    user.isActive
                      ? "bg-amber-500/10 text-amber-600 hover:bg-amber-500/20"
                      : "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20"
                  }`}
                >
                  {toggling ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : user.isActive ? (
                    <ShieldAlert className="size-3.5" />
                  ) : (
                    <ShieldCheck className="size-3.5" />
                  )}
                  {user.isActive ? "Desativar" : "Reativar"}
                </button>
              </div>

              <div className="rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Resetar senha</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Define uma nova senha para o usuário.
                    </p>
                  </div>
                  {!showPwdForm && (
                    <button
                      onClick={() => { setShowPwdForm(true); setPwdMsg(null); }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary/10 px-3 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
                    >
                      <KeyRound className="size-3.5" />
                      Resetar
                    </button>
                  )}
                </div>
                {showPwdForm && (
                  <div className="mt-3 flex gap-2">
                    <Input
                      type="password"
                      placeholder="Nova senha (mín. 6 caracteres)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="flex-1"
                    />
                    <button
                      onClick={handleResetPassword}
                      disabled={resettingPwd}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                    >
                      {resettingPwd ? <Loader2 className="size-3.5 animate-spin" /> : <KeyRound className="size-3.5" />}
                      Confirmar
                    </button>
                    <button
                      onClick={() => { setShowPwdForm(false); setNewPassword(""); setPwdMsg(null); }}
                      className="inline-flex h-8 items-center rounded-lg border border-border px-3 text-sm hover:bg-muted transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
                {pwdMsg && (
                  <p className={`mt-2 text-xs ${pwdMsg.ok ? "text-emerald-600" : "text-red-600"}`}>{pwdMsg.text}</p>
                )}
              </div>

              <div className="flex items-center justify-between rounded-lg border border-destructive/30 p-4 bg-destructive/5">
                <div>
                  <p className="text-sm font-medium text-destructive">Excluir usuário</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Remove permanentemente o usuário e todas as suas notas. Esta ação não pode ser desfeita.
                  </p>
                </div>
                {!confirmDelete ? (
                  <button
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-destructive/10 px-3 text-sm font-medium text-destructive hover:bg-destructive/20 transition-colors"
                  >
                    <Trash2 className="size-3.5" />
                    Excluir
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setConfirmDelete(false)}
                      className="inline-flex h-8 items-center rounded-lg border border-border px-3 text-sm hover:bg-muted transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={handleDelete}
                      disabled={deleting}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-destructive px-3 text-sm font-medium text-destructive-foreground hover:bg-destructive/90 transition-colors"
                    >
                      {deleting ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
                      Confirmar
                    </button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
