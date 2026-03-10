# NotaSync — Backend API

API REST em Node.js + Express com arquitetura DDD (Domain-Driven Design) para processamento de notas de corretagem.

## Stack

- **Runtime:** Node.js 20 LTS
- **Framework:** Express
- **Linguagem:** TypeScript 5 (strict mode)
- **ORM:** Prisma 6
- **Banco:** PostgreSQL 16
- **Auth:** JWT (access + refresh tokens) + bcrypt
- **Validação:** Zod
- **PDF:** pdfjs-dist
- **Testes:** Vitest
- **Logs:** Winston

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
│   │   ├── auth/              # Login, RefreshToken, ChangePassword
│   │   ├── user/              # CreateUser, GetProfile, ListUsers
│   │   ├── brokerage-note/    # ImportNotes, ListNotes, GetNoteDetail, GetNoteSummary
│   │   └── admin/             # ListAllNotes, GetSystemStats, ToggleUserActive, DeleteUser
│   └── services/
│       └── PdfParserService   # Extração de dados de PDF (pdfjs-dist)
│
├── infrastructure/            # Camada de infraestrutura
│   ├── database/
│   │   ├── prisma/            # Client singleton
│   │   └── repositories/     # Implementações Prisma dos contratos do domain
│   ├── security/              # JwtService, PasswordHasher
│   ├── storage/               # FileStorageService (uploads)
│   └── container/             # Dependency Injection
│
├── interfaces/                # Camada de interface (HTTP)
│   ├── http/
│   │   ├── controllers/       # Auth, User, BrokerageNote, Admin
│   │   ├── middlewares/       # auth, admin-only, validate, error-handler, rate-limit, upload
│   │   ├── routes/            # auth, user, note, admin
│   │   └── schemas/           # Zod schemas
│   └── app.ts                 # Express config
│
├── shared/                    # Utilitários
│   ├── config/                # Env validation (Zod)
│   ├── errors/                # AppError + asyncHandler
│   └── logger/                # Winston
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
- Rate limit: 5 tentativas de login/min por IP
- CORS: restrito a localhost:3000
- Helmet: headers de segurança HTTP
- Validação Zod em toda rota
- Upload: apenas PDF, máximo 10MB

## Testes

46 testes cobrindo:
- `AppError` — factory methods e status codes
- `PasswordHasher` — hash e comparação
- `JwtService` — geração e validação de tokens
- `LoginUseCase` — login com sucesso, falha e conta desativada
- `CreateUserUseCase` — criação e conflito de email
- `ToggleUserActiveUseCase` — ativação/desativação + proteção Super Admin
- `DeleteUserUseCase` — exclusão + proteção Super Admin + 404
- `PdfParserService` — extractValues (C/D associação) + parseMoney (sinal C/D)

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
