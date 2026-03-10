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

## Estrutura

```
NotaSync/
├── backend/                 # API Node.js + Express (DDD)
│   └── test-fixtures/       # PDFs de exemplo para testes
├── frontend/                # App Next.js 16 (porta 3000)
│   ├── app/                 # Pages (App Router)
│   ├── components/ui/       # 22 componentes shadcn
│   └── hooks/               # Auth store (Zustand)
├── docker-compose.yml       # PostgreSQL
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

Isso executa: instala deps → sobe PostgreSQL → gera Prisma client → migrate → seed (Super Admin).

### Desenvolvimento diário

```bash
# Iniciar tudo
npm run dev:all

# Apenas backend
npm run dev:infra          # PostgreSQL
npm run dev:backend        # API na porta 4000

# Parar tudo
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

Copiar `backend/.env.example` para `backend/.env`. Principais:

| Variável | Descrição | Default |
|----------|-----------|---------|
| `DATABASE_URL` | URL do PostgreSQL | `postgresql://notasync:notasync_pass@localhost:5432/notasync_db` |
| `JWT_ACCESS_SECRET` | Segredo do access token | (mínimo 32 chars) |
| `JWT_REFRESH_SECRET` | Segredo do refresh token | (mínimo 32 chars) |
| `PORT` | Porta da API | `4000` |
| `CORS_ORIGINS` | Origens permitidas | `http://localhost:3000` |

## API Endpoints

```
POST   /api/auth/login         # Login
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
DELETE /api/admin/users/:id      # [Admin] Excluir usuário
GET    /api/admin/notes          # [Admin] Todas as notas (com busca)
GET    /api/admin/stats          # [Admin] Estatísticas
```

## Funcionalidades Principais

- **Importação PDF**: Upload de notas de corretagem com extração automática de 28+ campos
- **Deduplicação**: Notas duplicadas (mesmo nr. + data + usuário) são ignoradas automaticamente
- **Lógica C/D**: Valores com indicador C (crédito) ficam positivos, D (débito) ficam negativos
- **Dashboard**: 4 cards (Total Notas, IRRF Day Trade, Taxas BM&F, Líquido Total) + gráfico "Líquido por Mês" com barras coloridas (verde=positivo, vermelho=negativo)
- **Busca**: Filtro por número da nota nas listagens
- **Admin**: Gerenciamento de usuários (ativar/desativar/excluir) + visão de todas as notas

## Super Admin

- **Email:** `superadmin@notasync.com`
- **Senha:** `superadmin`
