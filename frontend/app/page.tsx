import Link from "next/link";
import { ArrowRight, FileText, BarChart3, Shield, Zap } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { HeroBanner } from "@/components/layout/HeroBanner";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Logo />
          <nav className="hidden items-center gap-8 md:flex">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Funcionalidades
            </a>
            <a href="#how-it-works" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Como funciona
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Entrar
            </Link>
            <Link
              href="/register"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Começar grátis
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-6 pb-20 pt-24 md:pt-32">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="max-w-xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                <Zap className="size-3 text-primary" />
                Extração automática de dados
              </div>
              <h1 className="font-serif text-4xl leading-tight tracking-tight md:text-5xl lg:text-6xl">
                Suas notas de corretagem,{" "}
                <span className="text-primary">sincronizadas</span>
              </h1>
              <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
                Importe seus PDFs de notas de corretagem da B3 e tenha todos os dados
                extraídos automaticamente. Visualize operações, custos e resultados
                em dashboards intuitivos.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Criar conta gratuita
                  <ArrowRight className="size-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-background px-6 text-sm font-medium hover:bg-muted transition-colors"
                >
                  Ver como funciona
                </a>
              </div>
            </div>
            <div className="relative">
              <HeroBanner />
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-t border-border bg-card py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-16 text-center">
            <h2 className="font-serif text-3xl tracking-tight md:text-4xl">
              Tudo que você precisa
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Extraia, organize e visualize suas notas de corretagem em poucos cliques.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: FileText,
                title: "Extração Inteligente",
                desc: "Upload do PDF e extração automática de 28+ campos por nota, incluindo operações, taxas e valores líquidos.",
              },
              {
                icon: BarChart3,
                title: "Dashboard Completo",
                desc: "Visualize seus dados em gráficos interativos. Volume mensal, custos acumulados, evolução do patrimônio.",
              },
              {
                icon: Shield,
                title: "Seguro e Privado",
                desc: "Seus dados ficam protegidos com criptografia. Autenticação JWT com tokens de curta duração.",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="group rounded-xl border border-border bg-background p-6 transition-all hover:border-primary/30 hover:shadow-lg"
              >
                <div className="mb-4 inline-flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <feature.icon className="size-5" />
                </div>
                <h3 className="mb-2 text-base font-semibold">{feature.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-16 text-center">
            <h2 className="font-serif text-3xl tracking-tight md:text-4xl">
              Como funciona
            </h2>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              { step: "01", title: "Faça upload", desc: "Envie o PDF da sua nota de corretagem da B3." },
              { step: "02", title: "Extração automática", desc: "Nosso motor identifica e extrai todos os campos e operações." },
              { step: "03", title: "Visualize e analise", desc: "Acesse dashboards com gráficos, tabelas e exportações detalhadas." },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-primary text-2xl font-bold text-primary-foreground">
                  {item.step}
                </div>
                <h3 className="mb-2 text-lg font-semibold">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden border-t border-border bg-neutral-900 py-24">
        <div className="mx-auto max-w-7xl px-6 text-center">
          <Logo variant="light" className="mx-auto mb-6 justify-center" />
          <h2 className="font-serif text-3xl tracking-tight text-neutral-50 md:text-4xl">
            Comece a sincronizar suas notas agora
          </h2>
          <p className="mx-auto mt-4 max-w-md text-neutral-400">
            Cadastre-se gratuitamente e importe sua primeira nota de corretagem em segundos.
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Criar conta grátis
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-border bg-card py-8">
        <div className="mx-auto max-w-7xl px-6 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} NotaSync — Synchronized Finance. Todos os direitos reservados.
        </div>
      </footer>
    </div>
  );
}
