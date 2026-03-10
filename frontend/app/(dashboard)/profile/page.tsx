"use client";

import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, Mail, Shield, Calendar } from "lucide-react";

export default function ProfilePage() {
  const { user } = useAuth();

  if (!user) return null;

  const info = [
    { icon: User, label: "Nome", value: user.name },
    { icon: Mail, label: "E-mail", value: user.email },
    { icon: Shield, label: "Perfil", value: user.role === "SUPER_ADMIN" ? "Administrador" : "Usuário" },
    { icon: Calendar, label: "Membro desde", value: new Date(user.createdAt).toLocaleDateString("pt-BR") },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-serif text-2xl tracking-tight">Perfil</h1>
        <p className="mt-1 text-sm text-muted-foreground">Suas informações pessoais.</p>
      </div>

      <Card className="max-w-lg">
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <CardTitle>{user.name}</CardTitle>
              <Badge variant="outline" className="mt-1">
                {user.role === "SUPER_ADMIN" ? "Admin" : "Usuário"}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <dl className="space-y-4">
            {info.map((item) => (
              <div key={item.label} className="flex items-center gap-3">
                <item.icon className="size-4 text-muted-foreground" />
                <div>
                  <dt className="text-xs text-muted-foreground">{item.label}</dt>
                  <dd className="text-sm font-medium">{item.value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
