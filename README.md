# NotaSync

Plataforma full-stack para importação, processamento e visualização de **Notas de Corretagem** (B3).

Upload de PDFs de notas de corretagem → extração automática de dados via `pdfjs-dist` → dashboard com gráficos e tabelas.

## Stack

| Camada | Tecnologia | Porta |
|--------|-----------|-------|
| Backend API | Node.js + Express + TypeScript | 4000 |
| Frontend | Next.js 16 (App Router) | 3000 |
| Admin Panel | Integrado no Frontend (rota /admin/*) | 3000 |
| Banco de dados | PostgreSQL 16 | 5432 |
| ORM | Prisma 6 | — |
| PDF Processing | pdfjs-dist | — |
| Containerização | Docker Compose | — |
| Logs | Grafana + Loki | 3200 / 3100 |
| Métricas | Prometheus + prom-client | 9090 / 9464 |
| Tracing | OpenTelemetry + Grafana Tempo | 4318 |

## Estrutura

```
NotaSync/
├── backend/                 # API Node.js + Express (DDD)
│   └── test-fixtures/       # PDFs de exemplo para testes
├── frontend/                # App Next.js 16 (porta 3000)
│   ├── app/                 # Pages (App Router)
│   ├── components/ui/       # 22 componentes shadcn
│   └── hooks/               # Auth store (Zustand)
├── monitoring/              # Configs Grafana, Loki, Prometheus, dashboards
├── docker-compose.yml       # PostgreSQL + Loki + Prometheus + Grafana
├── package.json             # Scripts de orquestração
└── README.md                # Este arquivo
```

## Quick Start

### Pré-requisitos

- Node.js >= 20
- Docker Desktop rodando

### Setup (primeira vez)

```bash
npm run setup
```

Isso executa: instala deps (raiz + backend + frontend) → sobe PostgreSQL → gera Prisma client → migrate → seed (Super Admin).

Para instalar apenas as dependências (sem Docker/banco):

```bash
npm run install:all    # Instala raiz + backend/ + frontend/ de uma vez
```

### Desenvolvimento diário

```bash
# Iniciar tudo (Postgres + Loki + Prometheus + Tempo + Grafana + Backend + Frontend)
npm run dev:all

# Apenas infra (todos os containers Docker)
npm run dev:infra

# Apenas backend
npm run dev:backend        # API na porta 4000

# Parar tudo (processos + containers)
npm run kill:all
```

### Testes

```bash
npm run test               # Todos os testes
npm run test:backend       # Apenas backend
```

### Banco de dados

```bash
npm run db:migrate         # Rodar migrações
npm run db:seed            # Seed (Super Admin)
npm run db:studio          # Interface visual do Prisma
npm run db:reset           # Reset completo
```

## Variáveis de Ambiente

### Backend (`backend/.env`)

Copiar `backend/.env.example` para `backend/.env`.

| Variável | Descrição | Default / Obrigatório |
|----------|-----------|----------------------|
| `DATABASE_URL` | URL do PostgreSQL | `postgresql://notasync:notasync_pass@localhost:5432/notasync_db` |
| `JWT_ACCESS_SECRET` | Segredo do access token | Obrigatório (mín. 32 chars) |
| `JWT_REFRESH_SECRET` | Segredo do refresh token | Obrigatório (mín. 32 chars) |
| `PORT` | Porta da API | `4000` |
| `NODE_ENV` | Ambiente | `development` |
| `MAX_FILE_SIZE` | Tamanho máximo de upload (bytes) | `10485760` (10MB) |
| `CORS_ORIGINS` | Origens permitidas | `http://localhost:3000` |
| `RESEND_API_KEY` | API key do Resend para emails | Opcional |
| `EMAIL_FROM` | Remetente dos emails | Opcional |
| `FRONTEND_URL` | URL do frontend (para links de email) | `http://localhost:3000` |
| `LOKI_URL` | URL do Loki para envio de logs | Opcional (`http://localhost:3100`) |
| `TEMPO_URL` | URL do Tempo para envio de traces (OTLP) | Opcional (`http://localhost:4318`) |

### Frontend (`frontend/.env.local`)

Copiar `frontend/.env.example` para `frontend/.env.local`.

| Variável | Descrição | Default / Obrigatório |
|----------|-----------|----------------------|
| `NEXT_PUBLIC_API_URL` | URL da API backend | `http://localhost:4000` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Client ID do Google OAuth | Opcional |

---

## Configurar Google OAuth (opcional)

O botão "Entrar com Google" só aparece quando `NEXT_PUBLIC_GOOGLE_CLIENT_ID` está definido. Sem ele, a tela de login funciona normalmente com email/senha.

### Passo a passo

1. Acesse [console.cloud.google.com](https://console.cloud.google.com)
2. Crie um novo projeto (ou selecione um existente)
3. No menu lateral: **APIs e Serviços** → **Tela de consentimento OAuth**
   - Tipo de usuário: **Externo**
   - Preencha o nome do app: `NotaSync`
   - Email de suporte: seu email
   - Escopos: clique em "Adicionar escopos" → marque `email` e `profile` → salvar
   - Em "Usuários de teste": adicione seu email (obrigatório enquanto app estiver em modo "Teste")
   - Clique em "Salvar e continuar" até finalizar
4. No menu lateral: **APIs e Serviços** → **Credenciais**
5. Clique em **Criar credenciais** → **ID do cliente OAuth**
   - Tipo de aplicativo: **Aplicativo da Web**
   - Nome: `NotaSync Frontend`
   - **Origens JavaScript autorizadas**: adicione `http://localhost:3000`
   - Para produção, adicione também o domínio real (ex: `https://notasync.com.br`)
   - Clique em **Criar**
6. Copie o **Client ID** gerado (formato: `xxxxxxxxxxxx.apps.googleusercontent.com`)
7. Cole no `frontend/.env.local`:

```
NEXT_PUBLIC_GOOGLE_CLIENT_ID=xxxxxxxxxxxx.apps.googleusercontent.com
```

8. Reinicie o frontend (`npm run dev:frontend`)

O botão "Entrar com Google" aparecerá automaticamente nas telas de login e cadastro.

---

## Configurar Resend para "Esqueci minha senha" (opcional)

O fluxo "Esqueci minha senha" envia um email com link de redefinição. Sem configurar, o sistema funciona — o token de reset aparece no log do backend (útil para dev).

**Resend** é gratuito: 100 emails/dia, 3.000/mês, sem cartão de crédito.

### Passo a passo

1. Acesse [resend.com](https://resend.com) e crie uma conta (pode usar login com GitHub)
2. No dashboard: **API Keys** → **Create API Key**
   - Nome: `NotaSync`
   - Permissão: `Sending access`
   - Domínio: `All domains` (para dev)
   - Clique em **Create**
3. Copie a API Key gerada (formato: `re_xxxxxxxxxxxx` — aparece **apenas uma vez**)
4. Cole no `backend/.env`:

```
RESEND_API_KEY=re_xxxxxxxxxxxx
```

5. **(Opcional)** Configurar domínio próprio para remetente:
   - No dashboard do Resend: **Domains** → **Add Domain**
   - Siga as instruções para adicionar registros DNS (SPF, DKIM)
   - Após verificação, configure o remetente:

```
EMAIL_FROM=NotaSync <noreply@seudominio.com>
```

6. Sem domínio verificado, o Resend usa `onboarding@resend.dev` como remetente (funciona para testes)

7. Reinicie o backend (`npm run dev:backend`)

Agora o link "Esqueci minha senha" na tela de login envia emails reais.

> **Nota dev:** Sem `RESEND_API_KEY`, o token de reset é logado no console do backend:
> `Reset token gerado mas email não configurado. Token: xxx | URL: http://localhost:3000/reset-password?token=xxx`
> Copie a URL do log e cole no navegador para testar o fluxo completo sem email.

## Observabilidade (Grafana + Loki + Prometheus + Tempo)

O `docker-compose.yml` inclui toda a stack de observabilidade. Ao subir a infra, tudo sobe automaticamente.

### Acesso

| Serviço | URL | Login |
|---------|-----|-------|
| **Grafana** | http://localhost:3200 | admin / notasync |
| Prometheus | http://localhost:9090 | — |
| Loki | http://localhost:3100 | — |
| Tempo | http://localhost:3201 | — |

### Dashboards (auto-provisioned)

Grafana já vem com 5 dashboards pré-configurados:

| Dashboard | O que mostra |
|-----------|-------------|
| **API Overview** | Requests/s, latência p50/p95/p99, taxa de erro, top rotas |
| **Métricas de Negócio** | PDFs importados, tempo de processamento, logins, notas criadas |
| **Logs Explorer** | Volume por nível, todos os logs com busca, filtro de erros |
| **Node.js Runtime** | Heap, RSS, CPU, event loop lag, GC |
| **Tracing (OTel)** | Busca de traces, latência por operação, error rate, service graph |

### Alertas configurados

| Alerta | Condição | Severidade |
|--------|----------|------------|
| Alta taxa de erro | HTTP 5xx > 5% em 5min | Critical |
| Tempo de resposta alto | p95 > 2s em 5min | Warning |
| Brute force login | > 10 falhas/min em 2min | Critical |
| Erros importação PDF | > 3 erros em 5min | Warning |
| Memória alta | Heap > 512MB em 5min | Warning |

### Correlação Logs ↔ Traces

Os logs incluem `traceId` automaticamente. No Grafana Loki, clicar no trace ID de um log abre o trace completo no Tempo, mostrando todos os spans da requisição.

### Ativar observabilidade completa

Adicione ao `backend/.env`:

```
LOKI_URL=http://localhost:3100
TEMPO_URL=http://localhost:4318
```

Sem estas variáveis, logs ficam no console e tracing fica desabilitado (útil para dev sem Docker).

---

## API Endpoints

```
POST   /api/auth/login         # Login
POST   /api/auth/google        # Login via Google OAuth
POST   /api/auth/forgot-password # Solicitar redefinição de senha
POST   /api/auth/reset-password  # Redefinir senha via token
POST   /api/auth/refresh       # Renovar token
POST   /api/auth/logout        # Logout
PUT    /api/auth/password      # Alterar senha

POST   /api/users/register     # Cadastro
GET    /api/users/me           # Perfil
PUT    /api/users/me           # Atualizar perfil

POST   /api/notes/import       # Upload PDF
GET    /api/notes              # Listar notas
GET    /api/notes/summary      # Dashboard
GET    /api/notes/:id          # Detalhe
GET    /api/notes/:id/operations # Operações

GET    /api/admin/users           # [Admin] Listar usuários
GET    /api/admin/users/:id      # [Admin] Detalhe usuário
PATCH  /api/admin/users/:id/active # [Admin] Ativar/Desativar usuário
PATCH  /api/admin/users/:id/password # [Admin] Resetar senha do usuário
DELETE /api/admin/users/:id      # [Admin] Excluir usuário
GET    /api/admin/notes          # [Admin] Todas as notas (com busca)
GET    /api/admin/stats          # [Admin] Estatísticas
```

## Funcionalidades Principais

- **Importação PDF**: Upload de notas de corretagem com extração automática de 28+ campos
- **Deduplicação**: Notas duplicadas (mesmo nr. + data + usuário) são ignoradas automaticamente
- **Lógica C/D**: Valores com indicador C (crédito) ficam positivos, D (débito) ficam negativos
- **Dashboard**: 4 cards (Total Notas, IRRF Day Trade, Taxas BM&F, Líquido Total) + gráfico "Líquido por Mês" com coluna IRRF DT + filtro por ano
- **Busca e Filtro**: Filtro por número da nota + filtro por ano nas listagens e dashboard
- **Google OAuth**: Login/cadastro com Google (botão "Entrar com Google" nas telas de login e cadastro, vinculação automática com conta existente)
- **Esqueci minha senha**: Fluxo completo de reset via email (Resend API, free tier) com token JWT auto-invalidável
- **Upload em memória**: PDFs processados em memória e descartados (não ficam salvos no servidor)
- **Admin**: Gerenciamento de usuários (ativar/desativar/excluir/resetar senha) + visão de todas as notas
- **Observabilidade**: Grafana com 5 dashboards + 5 alertas, logs (Loki), métricas (Prometheus), tracing (OpenTelemetry + Tempo), correlação logs↔traces

## Super Admin

- **Email:** `superadmin@notasync.com`
- **Senha:** `superadmin`
