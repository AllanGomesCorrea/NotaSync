# NotaSync — Backend API

API REST em Node.js + Express com arquitetura DDD (Domain-Driven Design) para processamento de notas de corretagem.

## Stack

- **Runtime:** Node.js 20 LTS
- **Framework:** Express
- **Linguagem:** TypeScript 5 (strict mode)
- **ORM:** Prisma 6
- **Banco:** PostgreSQL 16
- **Auth:** JWT (access + refresh tokens) + bcrypt + Google OAuth
- **Validação:** Zod
- **PDF:** pdfjs-dist
- **Testes:** Vitest
- **Logs:** Winston (JSON estruturado + Loki transport)
- **Métricas:** prom-client (Prometheus)
- **Tracing:** OpenTelemetry SDK + Grafana Tempo

## Estrutura (DDD)

```
src/
├── domain/                    # Camada de domínio (pura, sem deps externas)
│   ├── entities/              # User, BrokerageNote, NoteOperation, ImportJob
│   ├── enums/                 # UserRole, ImportStatus
│   └── repositories/          # Interfaces (contratos)
│
├── application/               # Camada de aplicação
│   ├── use-cases/
│   │   ├── auth/              # Login, GoogleLogin, ForgotPassword, ResetPasswordWithToken, RefreshToken, ChangePassword
│   │   ├── user/              # CreateUser, GetProfile, ListUsers
│   │   ├── brokerage-note/    # ImportNotes, ListNotes, GetNoteDetail, GetNoteSummary
│   │   └── admin/             # ListAllNotes, GetSystemStats, ToggleUserActive, DeleteUser, ResetUserPassword
│   └── services/
│       └── PdfParserService   # Extração de dados de PDF (pdfjs-dist)
│
├── infrastructure/            # Camada de infraestrutura
│   ├── database/
│   │   ├── prisma/            # Client singleton
│   │   └── repositories/     # Implementações Prisma dos contratos do domain
│   ├── security/              # JwtService, PasswordHasher
│   ├── email/                 # EmailService (Resend API via fetch nativo)
│   └── container/             # Dependency Injection
│
├── interfaces/                # Camada de interface (HTTP)
│   ├── http/
│   │   ├── controllers/       # Auth, User, BrokerageNote, Admin
│   │   ├── middlewares/       # auth, admin-only, validate, error-handler, rate-limit, upload, request-logger, http-metrics
│   │   ├── routes/            # auth, user, note, admin
│   │   └── schemas/           # Zod schemas
│   └── app.ts                 # Express config
│
├── shared/                    # Utilitários
│   ├── config/                # Env validation (Zod)
│   ├── errors/                # AppError + asyncHandler
│   ├── logger/                # Winston (JSON + Loki transport + correlation_id)
│   ├── metrics/               # prom-client (HTTP, PDF, login, Node.js metrics)
│   └── tracing/               # OpenTelemetry SDK (Tempo exporter, auto HTTP/Express)
│
├── __tests__/                 # Testes unitários
└── server.ts                  # Entry point
```

## Comandos

```bash
npm run dev          # Rodar em modo desenvolvimento (tsx watch)
npm run build        # Compilar TypeScript
npm run start        # Rodar produção (dist/)
npm test             # Rodar testes (vitest)
npm run test:watch   # Testes em modo watch
npm run test:cov     # Testes com coverage
npm run db:migrate   # Migrações Prisma
npm run db:generate  # Gerar Prisma client
npm run db:seed      # Seed (Super Admin)
npm run db:studio    # Interface visual do banco
npm run db:reset     # Reset banco completo
```

## Variáveis de Ambiente

Ver `.env.example` para a lista completa. Crie `.env` a partir dele.

## Padrão de Resposta da API

```typescript
// Sucesso
{ data: T, message: string }

// Sucesso paginado
{ data: T[], message: string, meta: { page, limit, total, totalPages } }

// Erro
{ error: string, message: string, details?: unknown }
```

## Segurança

- Senhas: bcrypt (12 salt rounds)
- Access token: vida curta (15 min), enviado no body
- Refresh token: vida longa (7 dias), cookie httpOnly + secure + sameSite=strict
- Google OAuth: access_token verificado via Google userinfo API (server-side), sem necessidade de client ID no backend
- Usuários Google-only (password_hash null) orientados a usar Google se tentarem login com senha
- Vinculação automática de conta Google a usuário existente com mesmo email
- Rate limit: 5 tentativas de login/min por IP
- CORS: restrito a localhost:3000
- Helmet: headers de segurança HTTP
- Validação Zod em toda rota
- Upload: apenas PDF, máximo 10MB, processado em memória (sem salvar no disco)
- "Esqueci minha senha": JWT com fingerprint do hash atual (auto-invalida após uso), email via Resend API
- Se `RESEND_API_KEY` não configurada, token é logado no console (dev mode)

## Testes

68 testes cobrindo:
- `AppError` — factory methods e status codes
- `PasswordHasher` — hash e comparação
- `JwtService` — geração e validação de tokens
- `LoginUseCase` — login com sucesso, falha, conta desativada e conta Google-only
- `GoogleLoginUseCase` — novo usuário, login existente, vinculação por email, token inválido, conta desativada, email não verificado
- `ForgotPasswordUseCase` — email inexistente, conta Google-only, conta inativa, envio com sucesso
- `ResetPasswordWithTokenUseCase` — reset válido, token inválido, user inexistente, fingerprint mismatch, conta Google, senha curta
- `CreateUserUseCase` — criação e conflito de email
- `ToggleUserActiveUseCase` — ativação/desativação + proteção Super Admin
- `DeleteUserUseCase` — exclusão + proteção Super Admin + 404
- `ResetUserPasswordUseCase` — reset senha + proteção Super Admin + validação mínimo 6 chars
- `PdfParserService` — extractValues (C/D associação) + parseMoney (sinal C/D)

## Observabilidade

### Logs Estruturados

Winston configurado com dois modos:
- **Dev**: texto legível com cores e correlation_id
- **Prod**: JSON estruturado (compatível com Loki)

Cada request recebe um `correlation_id` (UUID) via `AsyncLocalStorage`, propagado automaticamente para todos os logs gerados durante o processamento.

Para enviar logs ao Loki, adicione `LOKI_URL=http://localhost:3100` no `.env`.

### Métricas Prometheus

Expostas na porta `9464` via servidor HTTP separado. Métricas disponíveis:
- `http_requests_total` — requests por método, rota e status code
- `http_request_duration_seconds` — histograma de latência (buckets p50-p99)
- `pdf_imports_total` — importações de PDF (sucesso/erro)
- `pdf_processing_duration_seconds` — tempo de processamento de PDF
- `login_attempts_total` — tentativas de login por método e resultado
- `notes_created_total` — notas de corretagem criadas
- `nodejs_*` — métricas automáticas de runtime (CPU, heap, GC, event loop)

### Distributed Tracing (OpenTelemetry + Tempo)

- **Auto-instrumentação**: HTTP (incoming/outgoing) e Express (rotas, middlewares) detectados automaticamente
- **Spans customizados**: `ImportNotesUseCase.execute`, `PdfParser.parseBuffer`, `Repository.createMany` com atributos de negócio
- **Correlação Logs ↔ Traces**: `traceId` incluído nos logs, clicável no Grafana Loki para abrir o trace no Tempo
- **Bootstrap**: `initTracing()` executado **antes** de qualquer import de express/http (necessário para auto-instrumentação)
- **Exportação**: OTLP HTTP para Grafana Tempo

Para ativar, adicione `TEMPO_URL=http://localhost:4318` no `.env`. Sem ela, tracing fica desabilitado silenciosamente.

---

## Database Schema

4 tabelas: `users` (com `is_active`), `brokerage_notes` (com unique constraint `user_id+note_number+trade_date`), `note_operations`, `import_jobs`

### Valores monetários e D/C

O parser de PDF aplica lógica de sinal baseada nos indicadores C/D da nota de corretagem:
- **C** (Crédito) = valor positivo
- **D** (Débito) = valor negativo
- Campos de despesa (IRRF, taxas, total despesas) são forçados a negativo via `asExpense()`
- `extractLines()` ordena itens de texto por coordenada X (esquerda→direita) para reconstruir linhas visuais do PDF

### Deduplicação de Notas

Ao importar um PDF, o sistema verifica para cada nota se já existe uma com o mesmo `(user_id, note_number, trade_date)`.
Notas duplicadas são ignoradas silenciosamente. O resultado da importação informa quantas notas foram criadas vs. ignoradas.

Ver `prisma/schema.prisma` para o schema completo.
