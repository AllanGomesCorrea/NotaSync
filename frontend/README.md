# NotaSync — Frontend

Aplicação web do usuário construída com Next.js 16 (App Router) e Design System próprio.

## Stack

- **Next.js 16** (App Router, React 19, Turbopack)
- **TypeScript 5** (strict mode)
- **Tailwind CSS v4** (CSS variables, design tokens)
- **shadcn/ui v4** (base-nova style, @base-ui/react primitives)
- **Zustand** (client state management)
- **Recharts** (gráficos)
- **Lucide React** (ícones)

## Estrutura

```
frontend/
├── app/
│   ├── page.tsx                  # Landing page
│   ├── layout.tsx                # Root layout (fonts, metadata)
│   ├── globals.css               # Design tokens (Design System)
│   ├── (auth)/
│   │   ├── login/page.tsx        # Página de login
│   │   └── register/page.tsx     # Página de cadastro
│   └── (dashboard)/
│       ├── layout.tsx            # Layout com sidebar (auth guard)
│       ├── dashboard/page.tsx    # Dashboard com cards e gráficos
│       ├── notes/page.tsx        # Lista de notas
│       ├── notes/[id]/page.tsx   # Detalhe da nota + operações
│       ├── import/page.tsx       # Upload de PDF
│       ├── profile/page.tsx      # Perfil do usuário
│       └── admin/
│           ├── users/page.tsx    # Lista de usuários (admin)
│           ├── users/[id]/page.tsx
│           └── notes/page.tsx    # Todas as notas (admin)
├── components/
│   ├── ui/                       # 22 componentes shadcn (do Design System)
│   ├── layout/
│   │   ├── Logo.tsx              # Logo SVG inline
│   │   ├── HeroBanner.tsx        # Banner SVG da landing page
│   │   └── Sidebar.tsx           # Sidebar com navegação
│   ├── dashboard/                # Componentes do dashboard
│   ├── notes/                    # Componentes de notas
│   └── import/                   # Componentes de importação
├── hooks/
│   └── useAuth.ts                # Store Zustand de autenticação
├── lib/
│   ├── api.ts                    # API client (fetch + auto-refresh JWT)
│   └── utils.ts                  # cn() helper
├── types/
│   └── index.ts                  # Tipos TypeScript compartilhados
└── public/
    └── images/                   # Assets estáticos
```

## Como rodar

```bash
# Instalar dependências
npm install

# Desenvolvimento (porta 3000)
npm run dev

# Build de produção
npm run build

# Iniciar produção
npm start
```

## Variáveis de ambiente

Arquivo `.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:4000
```

## Páginas

| Rota | Tipo | Descrição |
|------|------|-----------|
| `/` | Pública | Landing page |
| `/login` | Pública | Login |
| `/register` | Pública | Cadastro |
| `/dashboard` | Autenticada | Dashboard com resumo |
| `/notes` | Autenticada | Lista de notas paginada |
| `/notes/[id]` | Autenticada | Detalhe da nota + operações |
| `/import` | Autenticada | Upload de PDF |
| `/profile` | Autenticada | Perfil do usuário |
| `/admin/users` | Admin | Lista de usuários |
| `/admin/users/[id]` | Admin | Detalhe + ativar/desativar/excluir |
| `/admin/notes` | Admin | Todas as notas (mesmas colunas + busca) |

## Design System

- Tokens CSS em `app/globals.css` (copiados de `Design System/`)
- 22 componentes shadcn em `components/ui/`
- Fonte principal: Geist Sans, Geist Mono, DM Serif Display
- Paleta: laranja (#F94D00), neutrals warm grey, dark mode suportado

## Observações

- O painel admin é integrado no mesmo app como route group `/admin/*`
- A sidebar mostra links de admin apenas para usuários `SUPER_ADMIN`
- O API client faz auto-refresh do JWT quando recebe 401
- Todos os componentes usam Server Components por padrão; `"use client"` apenas quando necessário
- Valores monetários exibem sinal (+/-) e cor (verde/vermelho) baseado em C/D da nota
- Dashboard: cards "IRRF Day Trade" e "Taxas BM&F" (BM&F + Registro BM&F combinados) + gráfico "Líquido por Mês" (barras verde/vermelha)
- Importação: notas duplicadas são detectadas e ignoradas automaticamente (feedback ao usuário)
- Admin: detalhe do usuário permite ativar/desativar e excluir (com confirmação)
- Proteção: Super Admin não pode ser desativado ou excluído
