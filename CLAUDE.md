# CLAUDE.md

Arquivo de referência para construção e manutenção do **NotaSync** — plataforma para importação, processamento e visualização de Notas de Corretagem (B3).

> **Projeto:** `notacorretagem` (nome técnico das pastas, banco, containers)
> **Marca/Site:** `NotaSync` (nome exibido no frontend, logo, landing page)

---

## Visão Geral do Projeto

Sistema full-stack para upload de PDFs de notas de corretagem, extração automática de dados via `pdfjs-dist` e exibição em dashboards com gráficos e tabelas. Possui dois perfis: **Super Admin** (painel administrativo integrado no frontend) e **Usuário comum** (dashboard pessoal).

### Stack Principal

| Camada | Tecnologia | Versão |
|--------|-----------|--------|
| Frontend (App) | Next.js (App Router) | 16 |
| Frontend (Admin) | Integrado no Frontend (rota /admin/*) | — |
| UI Components | shadcn/ui v4 (base-ui) | 4.x |
| Styling | Tailwind CSS | v4 |
| Backend API | Node.js + Express | 20 LTS |
| ORM | Prisma | 6.x |
| Banco de dados | PostgreSQL | 16 |
| Autenticação | JWT (access + refresh tokens) + Google OAuth | — |
| PDF Processing | pdfjs-dist | latest |
| Containerização | Docker + Docker Compose | — |
| Observabilidade | Grafana + Loki + Prometheus + Tempo | — |
| Tracing | OpenTelemetry SDK + Grafana Tempo | — |
| Linguagem | TypeScript 5 (strict mode) | 5 |

---

## Arquitetura

> **Diretório de trabalho principal:** `NotaSync/` — todo o código do projeto vive aqui.
> O `CLAUDE.md` e `Design System/` ficam na raiz (`QRmenu/`) como referência.

```
QRmenu/
├── NotaSync/                     # ← DIRETÓRIO PRINCIPAL DO PROJETO
│   ├── backend/                 # Node.js + Express API (porta 4000)
│   ├── frontend/                # Next.js 16 — app do usuário (porta 3000) ✅
│   │   ├── app/                 # 11 páginas (landing, auth, dashboard, admin)
│   │   ├── components/ui/       # 22 componentes shadcn (do Design System)
│   │   ├── components/auth/       # GoogleLoginButton
│   ├── components/providers/  # GoogleOAuthWrapper
│   └── hooks/useAuth.ts     # Auth store Zustand (login, loginWithGoogle, ...)
│   ├── backend/test-fixtures/    # PDFs de exemplo para testes
│   ├── docker-compose.yml       # Orquestração de todos os serviços
│   ├── package.json             # Scripts de orquestração (raiz do projeto)
│   └── README.md                # Documentação geral do projeto
├── Design System/               # Referência de tokens e componentes (somente leitura)
├── CLAUDE.md                    # Este arquivo (guia de construção)
└── .gitignore
```

### Diagrama de Comunicação

```
        ┌─────────────┐
        │  frontend   │
        │  :3000      │
        │  (app+admin)│
        └──────┬──────┘
               │ HTTP/REST
        ┌──────▼──────┐        ┌─────────────┐
        │   backend   │──logs──▶    Loki      │
        │   :4000     │        │   :3100     │
        │   :9464     │─scrape─▶ Prometheus   │
        └──┬───┬──────┘        │   :9090     │
           │   │ OTLP          └──────┬──────┘
           │   └───────▶  Tempo       │
           │ Prisma     │   :4318     │
        ┌──▼──────┐     └──────┬──────┘
        │PostgreSQL│     ┌─────▼──────┐
        │  :5432   │     │  Grafana   │
        └─────────┘     │   :3200    │
                         └────────────┘
```

---

## Backend — Node.js + Express

### Arquitetura DDD (Domain-Driven Design)

```
backend/src/
├── domain/                         # Camada de domínio (pura, sem dependências externas)
│   ├── entities/
│   │   ├── User.ts                 # Entidade de usuário
│   │   ├── BrokerageNote.ts        # Entidade nota de corretagem
│   │   ├── NoteOperation.ts        # Entidade operação da nota
│   │   └── ImportJob.ts            # Entidade de job de importação
│   ├── value-objects/
│   │   ├── Email.ts
│   │   ├── CPF.ts
│   │   └── Money.ts
│   ├── enums/
│   │   ├── UserRole.ts             # SUPER_ADMIN | USER
│   │   ├── OperationType.ts        # BUY | SELL
│   │   └── ImportStatus.ts         # PENDING | PROCESSING | COMPLETED | FAILED
│   └── repositories/               # Interfaces (contratos) dos repositórios
│       ├── IUserRepository.ts
│       ├── IBrokerageNoteRepository.ts
│       └── IImportJobRepository.ts
│
├── application/                    # Camada de aplicação (use cases)
│   ├── use-cases/
│   │   ├── auth/
│   │   │   ├── LoginUseCase.ts
│   │   │   ├── GoogleLoginUseCase.ts    # Login via Google OAuth
│   │   │   ├── ForgotPasswordUseCase.ts # Gera token + envia email
│   │   │   ├── ResetPasswordWithTokenUseCase.ts # Verifica token + atualiza senha
│   │   │   ├── RefreshTokenUseCase.ts
│   │   │   └── ChangePasswordUseCase.ts
│   │   ├── user/
│   │   │   ├── CreateUserUseCase.ts
│   │   │   ├── ListUsersUseCase.ts        # Admin only
│   │   │   └── GetUserProfileUseCase.ts
│   │   ├── brokerage-note/
│   │   │   ├── ImportNotesUseCase.ts      # Recebe PDF, processa, salva
│   │   │   ├── ListNotesUseCase.ts
│   │   │   ├── GetNoteDetailUseCase.ts
│   │   │   └── GetNoteSummaryUseCase.ts   # Dados agregados para dashboard
│   │   └── admin/
│   │       ├── ListAllNotesUseCase.ts
│   │       ├── GetSystemStatsUseCase.ts
│   │       ├── ToggleUserActiveUseCase.ts
│   │       ├── DeleteUserUseCase.ts
│   │       └── ResetUserPasswordUseCase.ts
│   ├── dtos/                       # Data Transfer Objects
│   │   ├── auth/
│   │   ├── user/
│   │   └── brokerage-note/
│   └── services/
│       └── PdfParserService.ts     # Serviço de extração de PDF (pdfjs-dist)
│
├── infrastructure/                 # Camada de infraestrutura
│   ├── database/
│   │   ├── prisma/
│   │   │   ├── schema.prisma       # Schema do banco
│   │   │   ├── migrations/         # Migrações Prisma
│   │   │   └── seed.ts             # Seed com Super Admin
│   │   └── repositories/           # Implementações concretas dos repositórios
│   │       ├── PrismaUserRepository.ts
│   │       ├── PrismaBrokerageNoteRepository.ts
│   │       └── PrismaImportJobRepository.ts
│   ├── security/
│   │   ├── JwtService.ts           # Geração e validação de tokens
│   │   ├── PasswordHasher.ts       # bcrypt hashing
│   │   └── RateLimiter.ts
│   ├── email/
│   │   └── EmailService.ts         # Envio de email via Resend API (fetch nativo, zero deps)
│   └── container/
│       └── index.ts                # Dependency Injection container
│
├── interfaces/                     # Camada de interface (HTTP)
│   ├── http/
│   │   ├── controllers/
│   │   │   ├── AuthController.ts
│   │   │   ├── UserController.ts
│   │   │   ├── BrokerageNoteController.ts
│   │   │   └── AdminController.ts
│   │   ├── middlewares/
│   │   │   ├── auth.ts             # Verificação JWT
│   │   │   ├── admin-only.ts       # Guard para Super Admin
│   │   │   ├── validate.ts         # Validação Zod
│   │   │   ├── error-handler.ts    # Handler global de erros
│   │   │   ├── rate-limit.ts       # Rate limiting por IP
│   │   │   ├── upload.ts           # Multer para upload de PDF
│   │   │   ├── request-logger.ts   # Log de request (método, rota, status, duração, correlation_id)
│   │   │   └── http-metrics.ts     # Métricas Prometheus por request
│   │   ├── routes/
│   │   │   ├── index.ts            # Agregador de rotas
│   │   │   ├── auth.routes.ts
│   │   │   ├── user.routes.ts
│   │   │   ├── note.routes.ts
│   │   │   └── admin.routes.ts
│   │   └── schemas/                # Schemas Zod para validação de requests
│   │       ├── auth.schema.ts
│   │       ├── user.schema.ts
│   │       └── note.schema.ts
│   └── app.ts                      # Configuração do Express
│
├── shared/                         # Utilidades compartilhadas
│   ├── errors/
│   │   └── AppError.ts             # Classe base de erro com statusCode
│   ├── config/
│   │   └── index.ts                # Variáveis de ambiente validadas via Zod
│   ├── logger/
│   │   └── index.ts                # Winston (JSON + Loki transport + correlation_id)
│   ├── metrics/
│   │   └── index.ts                # prom-client (métricas HTTP, PDF, login, Node.js)
│   └── tracing/
│       └── index.ts                # OpenTelemetry SDK (Tempo exporter, auto-instrumentation HTTP/Express)
│
└── server.ts                       # Entry point
```

### Padrões e Convenções do Backend

- **Controller → Use Case → Repository**: fluxo unidirecional
- Controllers APENAS recebem request e retornam response (thin layer)
- Use Cases contêm toda a lógica de negócio
- Repositories encapsulam acesso ao banco via Prisma
- Toda rota possui schema Zod para validação de input
- Usar `AppError` para erros de negócio (extends Error com statusCode)
- Respostas sempre em formato consistente:

```typescript
// Sucesso
{ data: T, message: string }
// Sucesso paginado
{ data: T[], message: string, meta: { page, limit, total, totalPages } }
// Erro
{ error: string, message: string, details?: unknown }
```

### API Endpoints

```
POST   /api/auth/login              # Login (retorna accessToken via body, refreshToken via httpOnly cookie)
POST   /api/auth/google             # Login via Google OAuth (recebe access_token, verifica com Google, cria/encontra user)
POST   /api/auth/forgot-password    # Envia email com link de reset (gera JWT de 1h)
POST   /api/auth/reset-password     # Verifica token + atualiza senha
POST   /api/auth/refresh            # Refresh token
POST   /api/auth/logout             # Logout (limpa cookie)

GET    /api/users/me                # Perfil do usuário logado
PUT    /api/users/me                # Atualizar perfil
PUT    /api/users/me/password       # Alterar senha

POST   /api/notes/import            # Upload PDF e extração
GET    /api/notes                   # Listar notas do usuário (paginado, ?year=YYYY)
GET    /api/notes/:id               # Detalhe de uma nota
GET    /api/notes/summary           # Dados agregados para dashboard (?year=YYYY)
GET    /api/notes/:id/operations    # Operações de uma nota

# Admin only (requer role SUPER_ADMIN)
GET    /api/admin/users             # Listar todos os usuários
GET    /api/admin/users/:id         # Detalhe do usuário
GET    /api/admin/notes             # Listar todas as notas (?year=YYYY)
GET    /api/admin/stats             # Estatísticas gerais do sistema
PATCH  /api/admin/users/:id/active  # Ativar/desativar usuário
PATCH  /api/admin/users/:id/password # Resetar senha de usuário (admin)
DELETE /api/admin/users/:id         # Excluir usuário e dados associados
```

### Segurança e Autenticação

- **Senhas**: hash com `bcrypt` (salt rounds = 12), NUNCA armazenar plaintext
- **JWT Access Token**: vida curta (15 min), enviado no body do login, armazenado em memória no frontend
- **JWT Refresh Token**: vida longa (7 dias), enviado via cookie `httpOnly`, `secure`, `sameSite=strict`
- **Google OAuth**: frontend usa `@react-oauth/google` (implicit flow) → backend verifica access_token chamando Google userinfo API → cria/vincula usuário → emite JWT normalmente
- **Usuários Google-only**: `password_hash` fica `null`; se tentarem login com senha, recebem mensagem orientando usar Google
- **Vinculação**: se um usuário com mesmo e-mail já existir, o `google_id` é vinculado à conta existente
- **NUNCA** enviar senha no payload de resposta do login — retornar apenas tokens e dados não sensíveis
- **NUNCA** incluir senha (mesmo hasheada) em nenhuma resposta da API
- **Rate limiting**: 5 tentativas de login por minuto por IP
- **CORS**: restringir origens a `localhost:3000` em dev
- **Helmet**: headers de segurança HTTP
- **Sanitização**: sanitizar inputs para prevenir XSS/injection

### Seed Inicial

```typescript
// prisma/seed.ts — Cria o Super Admin na primeira execução
{
  name: "Super Admin",
  email: "superadmin@notasync.com",
  password: "superadmin",  // Será hasheada com bcrypt antes de salvar
  role: "SUPER_ADMIN"
}
```

---

## Database — PostgreSQL

### Schema (Prisma)

```prisma
model User {
  id             String          @id @default(uuid())
  name           String
  email          String          @unique
  password_hash  String?         # Nullable para usuários Google-only
  google_id      String?         @unique  # ID do Google (sub claim)
  role           UserRole        @default(USER)
  is_active      Boolean         @default(true)
  created_at     DateTime        @default(now())
  updated_at     DateTime        @updatedAt

  brokerage_notes BrokerageNote[]
  import_jobs     ImportJob[]

  @@map("users")
}

enum UserRole {
  SUPER_ADMIN
  USER
}

model BrokerageNote {
  id                      String   @id @default(uuid())
  user_id                 String
  note_number             String
  trade_date              DateTime
  sheet                   String?
  broker_name             String?
  broker_cnpj             String?
  broker_number           String?
  client_name             String?
  client_cpf              String?
  client_code             String?
  advisor_code            String?
  sell_available          Decimal? @db.Decimal(18,2)
  buy_available           Decimal? @db.Decimal(18,2)
  sell_options            Decimal? @db.Decimal(18,2)
  buy_options             Decimal? @db.Decimal(18,2)
  trade_value             Decimal? @db.Decimal(18,2)
  irrf                    Decimal? @db.Decimal(18,2)
  irrf_day_trade          Decimal? @db.Decimal(18,2)
  operational_fee         Decimal? @db.Decimal(18,2)
  bmf_fees                Decimal? @db.Decimal(18,2)
  bmf_registration_fee    Decimal? @db.Decimal(18,2)
  other_costs             Decimal? @db.Decimal(18,2)
  iss                     Decimal? @db.Decimal(18,2)
  day_trade_adjustment    Decimal? @db.Decimal(18,2)
  total_expenses          Decimal? @db.Decimal(18,2)
  position_adjustment     Decimal? @db.Decimal(18,2)
  others                  Decimal? @db.Decimal(18,2)
  irrf_brokerage          Decimal? @db.Decimal(18,2)
  brokerage               Decimal? @db.Decimal(18,2)
  investment_account_total Decimal? @db.Decimal(18,2)
  normal_account_total    Decimal? @db.Decimal(18,2)
  net_total               Decimal? @db.Decimal(18,2)
  net_total_note          Decimal? @db.Decimal(18,2)
  import_job_id           String?
  created_at              DateTime @default(now())

  user       User             @relation(fields: [user_id], references: [id])
  import_job ImportJob?       @relation(fields: [import_job_id], references: [id])
  operations NoteOperation[]

  @@unique([user_id, note_number, trade_date], name: "uq_user_note_date")
  @@index([user_id])
  @@index([trade_date])
  @@index([note_number])
  @@map("brokerage_notes")
}

model NoteOperation {
  id                String   @id @default(uuid())
  brokerage_note_id String
  operation_type    String   // C = Compra, V = Venda
  commodity         String   // Ex: WIN G24
  expiration        DateTime?
  quantity          Int
  price             Decimal  @db.Decimal(18,4)
  trade_type        String?  // Ex: DAY TRADE
  operation_value   Decimal  @db.Decimal(18,2)
  debit_credit      String   // D ou C
  operational_fee   Decimal? @db.Decimal(18,2)

  brokerage_note BrokerageNote @relation(fields: [brokerage_note_id], references: [id], onDelete: Cascade)

  @@index([brokerage_note_id])
  @@map("note_operations")
}

model ImportJob {
  id              String       @id @default(uuid())
  user_id         String
  file_name       String
  file_size       Int
  status          ImportStatus @default(PENDING)
  total_notes     Int          @default(0)
  processed_notes Int          @default(0)
  error_message   String?
  started_at      DateTime?
  finished_at     DateTime?
  created_at      DateTime     @default(now())

  user            User             @relation(fields: [user_id], references: [id])
  brokerage_notes BrokerageNote[]

  @@index([user_id])
  @@map("import_jobs")
}

enum ImportStatus {
  PENDING
  PROCESSING
  COMPLETED
  FAILED
}
```

### Decisões de Modelagem

- **Notas desnormalizadas**: todos os campos financeiros ficam direto na tabela `brokerage_notes` para evitar JOINs desnecessários em consultas de listagem e dashboard
- **Deduplicação de notas**: constraint `UNIQUE(user_id, note_number, trade_date)` impede importação duplicada. O `createMany` verifica existência antes de inserir e pula notas já importadas, retornando contagem de criadas vs. ignoradas
- **Operações separadas**: relação 1:N com `note_operations` pois o número de operações varia por nota
- **Import Jobs**: rastreabilidade de cada importação de PDF, com status e contagem
- **Índices**: `user_id` e `trade_date` nas notas para queries frequentes do dashboard
- **Decimais**: `Decimal(18,2)` para valores monetários, `Decimal(18,4)` para preços

---

## Frontend (App) — Next.js 16 (porta 3000) ✅ IMPLEMENTADO

### Estrutura

```
frontend/
├── app/
│   ├── page.tsx                    # Landing page (NotaSync branding)
│   ├── layout.tsx                  # Root layout (Geist fonts, metadata)
│   ├── globals.css                 # Design tokens (copiado do Design System)
│   ├── (auth)/
│   │   ├── login/page.tsx          # Página de login
│   │   └── register/page.tsx       # Página de cadastro
│   └── (dashboard)/
│       ├── layout.tsx              # Layout com Sidebar + auth guard
│       ├── dashboard/page.tsx      # Dashboard (cards, gráfico mensal)
│       ├── notes/page.tsx          # Lista de notas (paginada, 15/pg)
│       ├── notes/[id]/page.tsx     # Detalhe nota + operações
│       ├── import/page.tsx         # Upload PDF (drag & drop)
│       ├── profile/page.tsx        # Perfil do usuário
│       └── admin/
│           ├── users/page.tsx      # [Admin] Lista de usuários
│           ├── users/[id]/page.tsx # [Admin] Detalhe do usuário
│           └── notes/page.tsx      # [Admin] Todas as notas do sistema
├── components/
│   ├── ui/                         # 22 componentes shadcn (do Design System)
│   └── layout/
│       ├── Logo.tsx                # Logo SVG inline (light/dark)
│       ├── HeroBanner.tsx          # Banner SVG da landing page
│       └── Sidebar.tsx             # Sidebar com navegação + user info
├── hooks/
│   └── useAuth.ts                  # Store Zustand (login, register, logout, loadProfile)
├── lib/
│   ├── api.ts                      # API client (fetch + auto-refresh JWT)
│   └── utils.ts                    # cn() utility
└── types/
    └── index.ts                    # Tipos compartilhados (User, Note, etc.)
```

### Páginas

| Rota | Tipo | Descrição |
|------|------|-----------|
| `/` | Pública | Landing page com hero, features, CTA |
| `/login` | Pública | Formulário de login + botão Google + link "Esqueci minha senha" |
| `/register` | Pública | Cadastro de novo usuário + botão Google |
| `/forgot-password` | Pública | Formulário para solicitar redefinição de senha |
| `/reset-password` | Pública | Formulário para definir nova senha (via token por query param) |
| `/dashboard` | Autenticada | Dashboard com filtro por ano + cards (Total Notas, IRRF Day Trade, Taxas BM&F, Líquido Total) + gráfico "Líquido por Mês" com coluna IRRF DT |
| `/notes` | Autenticada | Tabela paginada com busca por nr. nota + filtro por ano + coluna IRRF DT |
| `/notes/[id]` | Autenticada | Detalhe (dados gerais + financeiros com sinal C/D + operações) |
| `/import` | Autenticada | Upload PDF com drag & drop |
| `/profile` | Autenticada | Perfil do usuário |
| `/admin/users` | Admin | Lista de todos os usuários |
| `/admin/users/[id]` | Admin | Detalhe do usuário |
| `/admin/notes` | Admin | Todas as notas do sistema |

### Convenções do Frontend

- Server Components por padrão; `"use client"` somente quando necessário
- Data fetching via Server Components chamando o backend API
- Tokens de design devem ser CSS variables do `globals.css` — NUNCA hardcode de cores
- Usar `cn()` de `@/lib/utils` para classes condicionais
- Componentes UI importados de `@/components/ui/` (base shadcn)
- Componentes compostos por feature em `@/components/[feature]/`
- shadcn v4 usa `@base-ui/react` — NÃO existe prop `asChild` em triggers

### Design System (Referência)

O Design System está na pasta `design-system/` e serve como **referência somente leitura**. Copiar para o frontend:
- `globals.css` (design tokens)
- Componentes de `components/ui/` conforme necessário
- `components.json` (configuração shadcn)
- `lib/utils.ts` (cn utility)

**Tokens principais:**
- Primary: Orange `#F94D00`
- Neutral: Warm grey scale
- Background: Cream `#EFEDE5` (light) / Charcoal `#1E1C1A` (dark)
- Charts: 5 cores padronizadas (`--chart-1` a `--chart-5`)
- Fonts: Geist (sans), DM Serif Display (headings), Geist Mono (mono)

**Componentes disponíveis:** Button, Input, Select, Checkbox, Switch, Label, Radio Group, Tabs, Breadcrumb, Pagination, Dialog, Dropdown Menu, Tooltip, Card, Badge, Avatar, Progress, Skeleton, Separator, Alert, Data Table, Chart.

---

## Admin Panel — Integrado no Frontend

> **Decisão:** O painel admin está integrado no frontend principal como route group `/admin/*`.
> A sidebar mostra os links de admin apenas para usuários com role `SUPER_ADMIN`.
> Isso simplifica o deploy e mantém um único projeto Next.js com compartilhamento de componentes.

### Páginas Admin (dentro do frontend)

| Rota | Descrição |
|------|-----------|
| `/admin/users` | Tabela de todos os usuários cadastrados |
| `/admin/users/[id]` | Detalhe + desativar/reativar/excluir/resetar senha |
| `/admin/notes` | Tabela de todas as notas (mesmas colunas + busca + filtro ano + coluna IRRF DT) |

### Gerenciamento de Usuários

- **Desativar/Reativar:** Toggle do campo `is_active` no banco. Usuários desativados não conseguem fazer login.
- **Resetar Senha:** Admin define nova senha (mín. 6 chars). Hash com bcrypt antes de salvar.
- **Excluir:** Remove o usuário e todos os dados associados (notas, operações, jobs). Usa transaction no Prisma.
- **Proteção:** Super Admin não pode ser desativado, excluído ou ter senha resetada (verificação no use case).
- **Backend:** `PATCH /api/admin/users/:id/active` + `PATCH /api/admin/users/:id/password` + `DELETE /api/admin/users/:id`

---

## Docker

### Serviços

| Serviço | Porta | Imagem Base | Descrição |
|---------|-------|-------------|-----------|
| `frontend` | 3000 | node:20-alpine | App do usuário + admin integrado (Next.js) |
| `backend` | 4000 / 9464 | node:20-alpine | API Express / Métricas Prometheus |
| `postgres` | 5432 | postgres:16-alpine | Banco de dados |
| `loki` | 3100 | grafana/loki:3.0.0 | Agregador de logs |
| `prometheus` | 9090 | prom/prometheus:v2.51.0 | Coleta e armazena métricas (time-series) |
| `tempo` | 4318 / 3201 | grafana/tempo:2.4.1 | Distributed tracing (recebe OTLP) |
| `grafana` | 3200 | grafana/grafana:11.0.0 | Dashboards, logs, métricas, traces e alertas |

### Dockerfiles

Cada serviço (`frontend/`, `backend/`) terá um Dockerfile multi-stage:

```dockerfile
# Stage 1: deps
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

# Stage 2: build
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Stage 3: run
FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/.next ./.next        # (Next.js)
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
EXPOSE 3000
CMD ["npm", "start"]
```

### Variáveis de Ambiente (.env.example)

```env
# Database
DATABASE_URL=postgresql://notasync:notasync_pass@postgres:5432/notasync_db
POSTGRES_USER=notasync
POSTGRES_PASSWORD=notasync_pass
POSTGRES_DB=notasync_db

# Backend
JWT_ACCESS_SECRET=change-me-access-secret-min-32-chars
JWT_REFRESH_SECRET=change-me-refresh-secret-min-32-chars
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
PORT=4000
NODE_ENV=development
MAX_FILE_SIZE=10485760

# Frontend (inclui admin integrado)
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_APP_NAME=NotaSync
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<seu-google-client-id>  # Obter em console.cloud.google.com

# Email (opcional — para "Esqueci minha senha")
RESEND_API_KEY=re_xxxxxxxxxxxx              # Obter em resend.com (free tier: 100 emails/dia)
EMAIL_FROM=NotaSync <noreply@seudominio.com>
FRONTEND_URL=http://localhost:3000

# Observabilidade (opcional — ativado automaticamente com docker compose)
LOKI_URL=http://localhost:3100              # URL do Loki para envio de logs
TEMPO_URL=http://localhost:4318             # URL do Tempo para envio de traces (OTLP HTTP)
```

### Configuração de Integrações (opcional)

Ambas são opcionais. O sistema funciona 100% sem elas (login email/senha + reset via log do backend).
O passo-a-passo detalhado para gerar os tokens está no `README.md` raiz do projeto.

| Integração | Env Var | Onde | Efeito sem configurar |
|------------|---------|------|-----------------------|
| Google OAuth | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | `frontend/.env.local` | Botão Google não aparece |
| Resend (email) | `RESEND_API_KEY` | `backend/.env` | Token de reset aparece no log do backend |
| Loki (logs) | `LOKI_URL` | `backend/.env` | Logs apenas no console (sem Grafana) |
| Tempo (traces) | `TEMPO_URL` | `backend/.env` | Tracing desabilitado |

---

## Quick Start

### Setup Completo (primeira vez)

```bash
# 1. Clonar repositório e entrar na pasta do projeto
git clone <repo-url>
cd NotaSync

# 2. Setup automatizado (instala deps, sobe Docker, migra banco, seed)
npm run setup
```

O `setup` executa nesta ordem:
1. Cria arquivos `.env` a partir de `.env.example`
2. Instala dependências de todos os projetos (`backend`, `frontend`, `admin`)
3. Sobe container do PostgreSQL via Docker
4. Gera o client Prisma
5. Roda migrações do banco
6. Executa seed (cria Super Admin)

Após o setup, os containers Docker já existem. A partir daqui, basta **start/stop**.

### Desenvolvimento Diário

```bash
# Iniciar tudo (Postgres + Monitoramento + Backend + Frontend)
npm run dev:all

# OU iniciar apenas o que precisa:
npm run dev:infra        # Todos os containers (Postgres + Loki + Prometheus + Tempo + Grafana)
npm run dev:services     # Apenas Backend + Frontend (sem Docker)
npm run dev:backend      # Apenas Backend
npm run dev:frontend     # Apenas Frontend (inclui admin /admin/*)

# Iniciar container já existente (sem rebuild, instantâneo)
npm run start
```

### Parar Serviços

```bash
# Parar processos Node nas portas 3000, 4000, 9464 (metrics)
npm run kill

# Parar processos + parar todos os containers (mantém dados)
npm run kill:all

# Parar processos + remover todos os containers (mantém volumes/dados)
npm run kill:all:down

# Reiniciar tudo (kill + start)
npm run restart
```

### Controle da Infra Docker

```bash
# Parar todos os containers (mantém, dados preservados)
npm run dev:infra:stop

# Remover todos os containers (dados preservados nos volumes)
npm run dev:infra:down

# PERIGO: remover todos os containers + APAGAR TODOS OS DADOS (banco, logs, métricas, traces)
npm run dev:infra:reset

# Rebuild das imagens (quando mudar Dockerfile)
npm run dev:infra:rebuild

# Logs em tempo real
npm run logs

# Logs de um serviço específico
npm run logs:backend
```

---

## Scripts Disponíveis (package.json raiz)

### Setup

| Comando | Descrição |
|---------|-----------|
| `npm run setup` | Setup completo automatizado (primeira vez) |
| `npm run setup:env` | Cria arquivos .env a partir dos .env.example |
| `npm run install:all` | Instala dependências da raiz + backend + frontend (um comando só) |

### Desenvolvimento

| Comando | Descrição |
|---------|-----------|
| `npm run dev:all` | Inicia todos os containers + backend + frontend |
| `npm run dev:services` | Inicia backend + frontend (sem Docker) |
| `npm run dev:infra` | Inicia todos os containers (Postgres + Loki + Prometheus + Tempo + Grafana) |
| `npm run dev:backend` | Inicia apenas o backend |
| `npm run dev:frontend` | Inicia apenas o frontend (inclui admin /admin/*) |
| `npm run start` | Alias para dev:all |

### Controle

| Comando | Descrição |
|---------|-----------|
| `npm run kill` | Mata processos nas portas 3000, 4000, 9464 |
| `npm run kill:all` | Mata processos + para todos os containers |
| `npm run kill:all:down` | Mata processos + remove todos os containers |
| `npm run restart` | Mata processos e reinicia serviços |
| `npm run dev:infra:stop` | Para todos os containers (mantém) |
| `npm run dev:infra:down` | Para e remove todos os containers (mantém volumes) |
| `npm run dev:infra:reset` | Para, remove containers e APAGA todos os volumes |
| `npm run dev:infra:rebuild` | Rebuild das imagens Docker |
| `npm run logs` | Logs de todos os containers em tempo real |

### Banco de Dados

| Comando | Descrição |
|---------|-----------|
| `npm run db:migrate` | Executa migrações do Prisma |
| `npm run db:seed` | Popula banco (Super Admin + dados iniciais) |
| `npm run db:studio` | Abre Prisma Studio (UI visual do banco) |
| `npm run db:reset` | Reseta banco e reexecuta migrações + seed |
| `npm run db:generate` | Regenera cliente Prisma |

### Testes

| Comando | Descrição |
|---------|-----------|
| `npm run test` | Roda testes de TODOS os projetos |
| `npm run test:backend` | Testes apenas do backend |
| `npm run test:frontend` | Testes apenas do frontend |

> **REGRA OBRIGATÓRIA**: Sempre rodar `npm run test` (ou o teste do projeto afetado) após
> finalizar qualquer alteração de código. Se algum teste falhar, corrigir ANTES de seguir.

### Build (Produção)

| Comando | Descrição |
|---------|-----------|
| `npm run build` | Build de produção via Docker Compose |

```bash
npm run build
# equivale a: docker compose -f docker-compose.prod.yml up -d --build
```

---

## Ciclo de Vida dos Containers

```
┌─────────────────────────────────────────────────────────────┐
│                        PRIMEIRA VEZ                         │
│                                                             │
│  npm run setup                                              │
│    └── cria .env → instala deps → build Docker              │
│        → migrate → seed                                     │
│                                                             │
│  Resultado: containers criados e rodando                    │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      DIA A DIA                              │
│                                                             │
│  npm run dev:all        ← inicia containers + dev servers   │
│       ... trabalhar ...                                     │
│  npm run kill:all       ← para tudo (containers mantidos)   │
│                                                             │
│  npm run dev:all        ← próximo dia, tudo sobe rápido     │
│       ... trabalhar ...                                     │
│  npm run kill:all       ← para tudo de novo                 │
│                                                             │
│  Containers: Postgres, Loki, Prometheus, Tempo, Grafana     │
│  Dados do banco e métricas PRESERVADOS entre sessões        │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼ (quando precisar limpar tudo)
┌─────────────────────────────────────────────────────────────┐
│                        RESET                                │
│                                                             │
│  npm run dev:infra:reset   ← APAGA banco e volumes          │
│  npm run setup             ← recria tudo do zero            │
└─────────────────────────────────────────────────────────────┘
```

---

## Regras de Código

### Nomenclatura

- **Nomes de variáveis, funções, classes, arquivos**: em **inglês**
- **Comentários no código**: em **português** (apenas quando necessário, para lógica não óbvia)
- **Commits**: em inglês, modo imperativo ("add user auth", "fix pagination")
- **Sem `any`**: usar `unknown` e type guards
- **Named exports** em todo lugar (exceto páginas Next.js que usam default)
- **Imports absolutos**: `@/components/...`, `@/lib/...`
- **Sem comentários óbvios**: código deve ser auto-documentável

### Padrões de Arquivo

```typescript
// Controllers: receber request, delegar ao use case, retornar response
// Use Cases: conter lógica de negócio, receber DTOs, retornar DTOs
// Repositories: interface no domain/, implementação no infrastructure/
// Schemas: Zod schemas para validação de toda entrada
```

### Validação Pós-Alteração

- Após TODA alteração de código, rodar `npm test` no(s) projeto(s) afetado(s)
- Se alterar backend: `cd backend && npm test`
- Se alterar frontend: `cd frontend && npm test`
- Se alterar múltiplos: rodar os testes de todos os projetos afetados
- NUNCA considerar uma tarefa concluída sem testes passando
- Se um teste falhar, corrigir ANTES de qualquer outra ação

### Documentação — README Obrigatório

> **REGRA OBRIGATÓRIA**: Toda pasta principal do projeto (`backend/`, `frontend/`, e a raiz `NotaSync/`)
> **DEVE** ter um `README.md` atualizado com os principais detalhes.

**Quando criar/atualizar:**
- Ao **criar** uma nova pasta principal → gerar o README imediatamente
- Ao **alterar estrutura, dependências, scripts ou configurações** → atualizar o README correspondente
- Ao **adicionar novos endpoints, páginas, componentes** → refletir no README

**Conteúdo mínimo de cada README:**
- Descrição do que a pasta contém
- Stack/tecnologias utilizadas
- Como instalar e rodar (comandos)
- Estrutura de pastas principal
- Variáveis de ambiente necessárias
- Scripts disponíveis (npm scripts)
- Observações importantes (decisões técnicas, limitações)

### Segurança — Checklist

- [ ] Senhas hasheadas com bcrypt (12 rounds)
- [ ] Access token de vida curta (15 min) em memória no frontend
- [ ] Refresh token em cookie httpOnly + secure + sameSite=strict
- [ ] Resposta de login NUNCA contém password/hash
- [ ] Rate limit no endpoint de login (5/min por IP)
- [ ] CORS restrito às origens do frontend e admin
- [ ] Helmet para headers de segurança
- [ ] Validação Zod em toda rota
- [ ] SQL injection prevenido pelo Prisma (queries parametrizadas)
- [ ] Upload restrito a .pdf, tamanho máximo 10MB, processado em memória (sem salvar no disco)
- [ ] Super Admin verificado por middleware `admin-only`
- [ ] Google OAuth: access_token verificado via Google userinfo API (server-side)
- [ ] Usuários Google-only não podem login com senha (mensagem orientativa)
- [ ] Reset de senha via JWT com fingerprint do hash atual (auto-invalida após uso)
- [ ] Endpoint forgot-password não revela se email existe (segurança contra enumeração)

---

## Serviço de PDF (migração da POC)

O serviço `PdfParserService` no backend encapsula a lógica da POC 2 (`pdfjs-dist`) que obteve o melhor resultado na comparação:

- **28/33 campos** extraídos por nota
- **8/8 campos obrigatórios** capturados
- **46 notas** processadas de um PDF com 46 páginas

### Campos extraídos

| Campo obrigatório | Coluna BD | Tipo |
|-------------------|-----------|------|
| Nr. nota | `note_number` | String |
| Data pregão | `trade_date` | DateTime |
| Valor dos negócios | `trade_value` | Decimal |
| IRRF Day Trade | `irrf_day_trade` | Decimal |
| Taxa Registro BM&F | `bmf_registration_fee` | Decimal |
| Taxas BM&F | `bmf_fees` | Decimal |
| Total das despesas | `total_expenses` | Decimal |
| Total líquido da nota | `net_total_note` | Decimal |

### Lógica C/D (Crédito/Débito)

O parser aplica sinal aos valores monetários baseado nos indicadores C e D da nota de corretagem:

- **C** (Crédito) = valor **positivo** (dinheiro entrando para o investidor)
- **D** (Débito) = valor **negativo** (dinheiro saindo do investidor)

A função `extractValues()` associa cada C/D ao número imediatamente anterior na mesma linha. Indicadores soltos (sem número precedente) são ignorados. A função `parseMoney()` aplica o sinal: `D` → negativo, `C` / sem sufixo → positivo.

Isso permite exibir no frontend valores com sinal e cor (verde=crédito, vermelho=débito).

### Fluxo de Importação

```
1. Usuário faz upload do PDF via /import
2. Backend recebe o arquivo em memória (multer memoryStorage, sem salvar no disco)
3. Cria ImportJob (status: PENDING)
4. PdfParserService extrai texto do buffer via pdfjs-dist (página a página)
4. Parser identifica notas e extrai campos via regex (com lógica C/D)
5. Para cada nota: verifica duplicata (user_id + note_number + trade_date)
   - Se já existe: pula (incrementa notesSkipped)
   - Se nova: cria BrokerageNote + NoteOperations no banco
6. ImportJob atualizado (status: COMPLETED, total_notes, processed_notes)
7. Frontend recebe confirmação com contagem de criadas vs. ignoradas
```

---

## Criação de Páginas a Partir de Imagem/Foto

### Fluxo correto

Quando o usuário fornecer uma **foto, screenshot ou mockup** como referência para uma página, o fluxo é:

1. **Analisar a imagem** seguindo a metodologia do `design-system/prompts/3-new-page.md`
2. **Criar a página diretamente no projeto destino** (`frontend/` ou `admin/`), NÃO no Design System
3. **Usar os componentes e tokens do Design System** que já foram copiados para o projeto

### O que NÃO fazer

- NÃO ir até a pasta `design-system/`, rodar o prompt 3 lá, e depois copiar o resultado
- NÃO criar páginas dentro do Design System (ele é somente referência de tokens e componentes)
- NÃO instalar componentes shadcn novos sem antes verificar se já existem no Design System

### Workflow passo a passo

```
1. Receber foto/screenshot do usuário
2. Analisar visualmente (layout, seções, hierarquia) — conforme prompt 3
3. Mapear elementos visuais para componentes shadcn já disponíveis
4. Se faltar algum componente:
   a. Verificar se existe no Design System (design-system/src/components/ui/)
   b. Se existe: copiar para o projeto destino
   c. Se não existe: instalar via `npx shadcn@latest add [component]` no projeto destino
5. Construir a página em frontend/src/app/ ou admin/src/app/
6. Usar APENAS tokens CSS do globals.css (nunca hardcode de cores)
7. Implementar responsividade (mobile-first)
8. Rodar testes para validar
```

### Resumo

| Pasta | Papel |
|-------|-------|
| `design-system/` | **Biblioteca de referência** — tokens, componentes, showcases (somente leitura) |
| `design-system/prompts/3-new-page.md` | **Metodologia** — receita de como analisar uma imagem e construir a página |
| `frontend/` | **Destino** — onde a página é efetivamente criada (inclui admin /admin/*) |

---

## Observabilidade (Grafana + Loki + Prometheus + Tempo)

### Arquitetura

```
┌──────────────────────────────────────────────────────────┐
│                       GRAFANA :3200                       │
│  5 dashboards: API Overview, Métricas Negócio,           │
│       Logs Explorer, Node.js Runtime, Tracing (OTel)     │
│  5 alertas: Error Rate, Slow Response, Login Brute,      │
│             PDF Errors, High Memory                      │
│  Correlação: Logs ↔ Traces (traceId) ↔ Métricas         │
└──────┬──────────────┬──────────────┬─────────────────────┘
       │              │              │
  ┌────▼────┐   ┌─────▼─────┐  ┌────▼────┐
  │  Loki   │   │Prometheus │  │  Tempo  │
  │ :3100   │   │  :9090    │  │ :4318   │
  └────▲────┘   └─────▲─────┘  └────▲────┘
       │              │              │
       │ winston-loki │ scrape :9464 │ OTLP HTTP
       │              │              │
  ┌────┴──────────────┴──────────────┴────┐
  │           Backend :4000                │
  │  request-logger.ts  → correlation_id + traceId
  │  http-metrics.ts    → counters, histograms
  │  tracing/index.ts   → OpenTelemetry SDK (auto HTTP/Express)
  │  use cases          → spans customizados + business metrics
  └────────────────────────────────────────┘
```

### Logs Estruturados (Winston)

- **Dev**: formato texto legível com cores (`timestamp [level] [correlationId]: message`)
- **Prod**: JSON estruturado (Loki consegue filtrar/buscar campos)
- **Correlation ID**: UUID gerado por request via `AsyncLocalStorage`, propagado automaticamente para todos os logs
- **Loki transport**: ativado quando `LOKI_URL` está definido no `.env`

```json
{
  "timestamp": "2026-04-08T14:30:00Z",
  "level": "info",
  "service": "notasync-api",
  "correlationId": "a1b2c3d4-...",
  "message": "HTTP request",
  "method": "POST",
  "path": "/api/notes/import",
  "statusCode": 200,
  "durationMs": 1230
}
```

### Métricas (prom-client)

Expostas na porta `9464` (servidor HTTP separado), coletadas pelo Prometheus a cada 10s.

| Métrica | Tipo | Labels | Descrição |
|---------|------|--------|-----------|
| `http_requests_total` | Counter | method, route, status_code | Total de requests HTTP |
| `http_request_duration_seconds` | Histogram | method, route, status_code | Tempo de resposta (buckets p50-p99) |
| `http_request_size_bytes` | Histogram | method, route | Tamanho do body da request |
| `http_response_size_bytes` | Histogram | method, route | Tamanho do body da response |
| `http_active_connections` | Gauge | — | Conexões HTTP ativas |
| `pdf_imports_total` | Counter | status (success/error) | Importações de PDF |
| `pdf_processing_duration_seconds` | Histogram | status | Tempo de processamento de PDF |
| `login_attempts_total` | Counter | method (email/google), status (success/failure/blocked) | Tentativas de login |
| `notes_created_total` | Counter | — | Notas de corretagem criadas |
| `nodejs_*` | (automáticas) | — | CPU, heap, GC, event loop (via collectDefaultMetrics) |

### Dashboards Grafana (auto-provisioned)

| Dashboard | UID | Descrição |
|-----------|-----|-----------|
| API Overview | `notasync-api-overview` | Requests/s, latência p50/p95/p99, erros, status codes, top rotas |
| Métricas de Negócio | `notasync-business-metrics` | PDFs importados, tempo processamento, logins, notas criadas |
| Logs Explorer | `notasync-logs` | Volume por nível, todos os logs, filtro de erros, busca textual |
| Node.js Runtime | `notasync-nodejs-runtime` | Heap, RSS, CPU, event loop lag, GC, active handles |
| Tracing (OTel) | `notasync-tracing` | Busca de traces, latência por operação, error rate, service graph |

### Alertas Configurados

| Alerta | Condição | Severidade |
|--------|----------|------------|
| Alta taxa de erro | HTTP 5xx > 5% em 5min | Critical |
| Tempo de resposta alto | p95 > 2s em 5min | Warning |
| Brute force login | > 10 falhas/min em 2min | Critical |
| Erros de importação PDF | > 3 erros em 5min | Warning |
| Uso alto de memória | Heap > 512MB em 5min | Warning |

### Tracing (OpenTelemetry + Tempo)

**Distributed tracing** rastreia cada requisição ponta-a-ponta com spans detalhados:

- **Auto-instrumentação**: HTTP (incoming/outgoing) e Express (rotas, middlewares) via `@opentelemetry/instrumentation-*`
- **Spans customizados**: `ImportNotesUseCase.execute`, `PdfParser.parseBuffer`, `Repository.createMany` com atributos de negócio
- **Correlação Logs ↔ Traces**: `traceId` propagado nos logs via `request-logger.ts`, clicável no Grafana Loki → abre trace no Tempo
- **Exportação**: OTLP HTTP para Grafana Tempo (porta 4318)
- **Bootstrap**: `initTracing()` é chamado **antes** de qualquer import de express/http para que a auto-instrumentação funcione

```
Request HTTP
  └─ span: GET /api/notes  (auto: http + express)
      ├─ span: auth middleware  (auto: express)
      ├─ span: validate middleware  (auto: express)
      └─ span: ImportNotesUseCase.execute  (custom)
          ├─ span: PdfParser.parseBuffer  (custom)
          ├─ span: Repository.createMany  (custom)
          └─ atributos: fileName, fileSize, notesCreated, status
```

Ativação: adicionar `TEMPO_URL=http://localhost:4318` no `backend/.env`. Sem ela, tracing fica desabilitado silenciosamente.

### Estrutura de Arquivos

```
monitoring/
├── prometheus.yml                          # Config do Prometheus (scrape targets)
├── loki-config.yml                         # Config do Loki (storage, schema)
├── tempo-config.yml                        # Config do Tempo (OTLP receiver, storage)
├── provisioning/
│   ├── datasources/datasources.yml         # Prometheus + Loki + Tempo como fontes
│   ├── dashboards/dashboards.yml           # Provider de dashboards
│   └── alerting/alerting.yml               # 5 regras de alerta
└── dashboards/
    ├── 01-api-overview.json                # Dashboard HTTP
    ├── 02-business-metrics.json            # Dashboard negócio
    ├── 03-logs.json                        # Dashboard logs
    ├── 04-nodejs-runtime.json              # Dashboard Node.js
    └── 05-tracing.json                     # Dashboard Tracing (OpenTelemetry)
```

### Acesso

| Serviço | URL | Login |
|---------|-----|-------|
| Grafana | http://localhost:3200 | admin / notasync |
| Prometheus | http://localhost:9090 | — |
| Loki | http://localhost:3100 | — |
| Tempo | http://localhost:3201 | — |

### Boas Práticas de Logging

| Nível | Quando usar | Exemplo |
|-------|------------|---------|
| `error` | Algo quebrou, precisa ação | Falha DB, PDF corrompido |
| `warn` | Inesperado mas tratado | Email não configurado, nota duplicada |
| `info` | Eventos de negócio | Importação concluída, login, registro |
| `debug` | Detalhes técnicos (só dev) | Payload parseado, queries |

**Regras:**
- Nunca logar payloads inteiros de request/response
- Nunca logar tokens JWT, senhas ou dados sensíveis
- Usar `correlation_id` para rastrear fluxo de uma request
- Logar início e fim de operações caras, não cada passo interno

---

## Git Conventions

- Branch naming: `feature/description`, `fix/description`, `chore/description`
- Commit messages: inglês, imperativo, conciso ("add user auth", "fix pagination offset")
- PR descriptions: summary + test plan
- Nunca commitar `.env`, credenciais ou uploads de PDFs
- Rodar `npm run lint` antes de commitar
- Migrações de banco devem ser revisadas antes de merge
