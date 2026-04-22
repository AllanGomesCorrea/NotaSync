# NotaSync — Frontend

Aplicação web do usuário construída com Next.js 16 (App Router) e Design System próprio.

## Stack

- **Next.js 16** (App Router, React 19, Turbopack)
- **TypeScript 5** (strict mode)
- **Tailwind CSS v4** (CSS variables, design tokens)
- **shadcn/ui v4** (base-nova style, @base-ui/react primitives)
- **Google Identity Services** (Google OAuth via CDN, sem pacote npm)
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
│   │   ├── login/page.tsx        # Página de login + Google OAuth + "Esqueci minha senha"
│   │   ├── register/page.tsx     # Página de cadastro + Google OAuth
│   │   ├── forgot-password/page.tsx # Solicitar redefinição de senha
│   │   └── reset-password/page.tsx  # Definir nova senha (via token)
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
│   ├── auth/                     # GoogleLoginButton
│   ├── providers/                # GoogleOAuthWrapper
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
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<seu-google-client-id>
```

## Páginas

| Rota | Tipo | Descrição |
|------|------|-----------|
| `/` | Pública | Landing page |
| `/login` | Pública | Login + botão Google OAuth + link "Esqueci minha senha" |
| `/register` | Pública | Cadastro + botão Google OAuth |
| `/forgot-password` | Pública | Solicitar redefinição de senha por email |
| `/reset-password` | Pública | Definir nova senha (via token na URL) |
| `/dashboard` | Autenticada | Dashboard com filtro por ano + cards + gráfico mensal com IRRF DT |
| `/notes` | Autenticada | Lista de notas paginada + filtro por ano + coluna IRRF DT |
| `/notes/[id]` | Autenticada | Detalhe da nota + operações |
| `/import` | Autenticada | Upload de PDF |
| `/profile` | Autenticada | Perfil do usuário |
| `/admin/users` | Admin | Lista de usuários |
| `/admin/users/[id]` | Admin | Detalhe + ativar/desativar/excluir/resetar senha |
| `/admin/notes` | Admin | Todas as notas (mesmas colunas + busca + filtro ano + IRRF DT) |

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
- Dashboard: cards "IRRF Day Trade" e "Taxas BM&F" (BM&F + Registro BM&F combinados) + gráfico "Líquido por Mês" com coluna IRRF DT + filtro por ano
- Notas: tabela com filtro por ano e coluna IRRF Day Trade
- Importação: notas duplicadas são detectadas e ignoradas automaticamente (feedback ao usuário)
- Admin: detalhe do usuário permite ativar/desativar, excluir e resetar senha (com confirmação)
- Proteção: Super Admin não pode ser desativado ou excluído
- Google OAuth: botão "Entrar com Google" nas páginas de login e cadastro
  - Usa Google Identity Services (script CDN), sem pacote npm — build nunca quebra
  - Se `NEXT_PUBLIC_GOOGLE_CLIENT_ID` não definido, botão e script não são carregados
  - Fluxo implicit: Google retorna access_token → frontend envia ao backend → backend verifica com Google → emite JWT
  - Vinculação automática com conta existente (mesmo email)
  - Criação automática de conta para novos usuários Google
