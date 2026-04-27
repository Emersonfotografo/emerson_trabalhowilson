import React from "react";
import { Link } from "react-router-dom";
import { ScanFace, FolderOpen, Users, ShieldCheck, ArrowRight, Zap, Lock } from "lucide-react";
import { Button } from "../components/ui/button";

const HERO_IMG =
  "https://static.prod-images.emergentagent.com/jobs/c8eaa2de-1286-4085-83da-27cd0743d2df/images/2988e2c39fec0e7841e77ba546d3ef7be0ad93ebaf1792cc4a6cdf4f909953f0.png";
const FEATURE_IMG =
  "https://static.prod-images.emergentagent.com/jobs/c8eaa2de-1286-4085-83da-27cd0743d2df/images/01ed45cc4241b631e090709e0f56e3075e64153f22f9c17aae2d2310b879686c.png";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-neutral-950">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-black/5 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-6 md:px-12">
          <Link to="/" className="flex items-center gap-2" data-testid="landing-logo">
            <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brand text-white">
              <ScanFace className="h-4 w-4" strokeWidth={2} />
            </div>
            <span className="font-heading text-lg font-black tracking-tight">FaceOrg</span>
          </Link>
          <nav className="hidden items-center gap-8 md:flex">
            <a href="#recursos" className="text-sm text-neutral-700 hover:text-brand">
              Recursos
            </a>
            <a href="#como-funciona" className="text-sm text-neutral-700 hover:text-brand">
              Como funciona
            </a>
            <a href="#seguranca" className="text-sm text-neutral-700 hover:text-brand">
              Segurança
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" data-testid="landing-login-btn">
              <Button variant="ghost" size="sm">
                Entrar
              </Button>
            </Link>
            <Link to="/register" data-testid="landing-register-btn">
              <Button
                size="sm"
                className="bg-brand hover:bg-brand-hover text-white"
              >
                Criar conta
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-neutral-200">
        <div className="mx-auto grid max-w-[1400px] grid-cols-12 gap-6 px-6 py-16 md:px-12 md:py-24 lg:py-32">
          <div className="col-span-12 lg:col-span-7">
            <div className="label-caps mb-6 text-brand">
              Reconhecimento facial • 100% brasileiro
            </div>
            <h1 className="font-heading text-5xl font-black leading-[0.95] tracking-tighter md:text-6xl lg:text-7xl">
              Organize suas fotos
              <br />
              <span className="text-brand">por quem</span> aparece nelas.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-neutral-700 md:text-lg">
              O FaceOrg usa inteligência artificial para identificar rostos nas
              suas fotos e agrupá-las automaticamente em pastas. Upload rápido,
              detecção precisa e privacidade total — tudo em português.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" data-testid="hero-cta-primary">
                <Button
                  size="lg"
                  className="gap-2 bg-brand px-6 text-white hover:bg-brand-hover"
                >
                  Começar grátis <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#como-funciona">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-neutral-300 px-6"
                  data-testid="hero-cta-secondary"
                >
                  Ver como funciona
                </Button>
              </a>
            </div>
            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-neutral-200 pt-6">
              <Stat value="128" label="Dimensões por face" />
              <Stat value="<1s" label="Detecção por foto" />
              <Stat value="0" label="Upload externo" />
            </div>
          </div>

          <div className="col-span-12 lg:col-span-5">
            <div className="relative aspect-[4/5] overflow-hidden rounded-sm border border-neutral-200 bg-neutral-100">
              <img
                src={HERO_IMG}
                alt="Grade de faces sendo analisadas"
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-sm bg-white/90 px-4 py-3 backdrop-blur-xl">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 animate-pulse rounded-full bg-brand" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    IA ativa
                  </span>
                </div>
                <span className="font-mono text-xs text-neutral-600">
                  descriptor: 128d
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features grid */}
      <section id="recursos" className="border-b border-neutral-200 py-20 md:py-28">
        <div className="mx-auto max-w-[1400px] px-6 md:px-12">
          <div className="label-caps mb-4 text-neutral-500">Recursos</div>
          <h2 className="max-w-3xl font-heading text-3xl font-bold tracking-tight md:text-5xl">
            Três ferramentas que transformam qualquer galeria em algo
            <span className="text-brand"> inteligente.</span>
          </h2>

          <div className="mt-12 grid grid-cols-12 gap-6">
            <FeatureCard
              icon={ScanFace}
              title="Detecção automática"
              copy="Toda foto enviada passa por análise facial com descritores de 128 dimensões, feita direto no seu navegador."
            />
            <FeatureCard
              icon={Users}
              title="Agrupamento por pessoa"
              copy="Rostos parecidos são agrupados automaticamente. Renomeie e transforme os grupos em pessoas reais."
            />
            <FeatureCard
              icon={FolderOpen}
              title="Pastas manuais"
              copy="Crie pastas por evento, família ou viagem. Mova fotos livremente entre elas — sem limite."
            />
          </div>
        </div>
      </section>

      {/* How it works + image */}
      <section id="como-funciona" className="border-b border-neutral-200 bg-neutral-50 py-20 md:py-28">
        <div className="mx-auto grid max-w-[1400px] grid-cols-12 gap-8 px-6 md:px-12">
          <div className="col-span-12 lg:col-span-5">
            <div className="aspect-[4/5] overflow-hidden rounded-sm border border-neutral-200 bg-white">
              <img
                src={FEATURE_IMG}
                alt="Polaroids de pessoas empilhadas"
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
          </div>
          <div className="col-span-12 lg:col-span-7 lg:pl-8">
            <div className="label-caps mb-4 text-neutral-500">Fluxo em 3 passos</div>
            <h2 className="font-heading text-3xl font-bold tracking-tight md:text-5xl">
              Do upload à organização<br />em segundos.
            </h2>
            <ol className="mt-10 space-y-6">
              <Step
                n="01"
                title="Envie as fotos"
                copy="Arraste e solte múltiplas imagens na área de upload. Elas ficam armazenadas no seu espaço privado."
              />
              <Step
                n="02"
                title="IA identifica os rostos"
                copy="A detecção roda localmente no navegador antes do envio — nenhuma face é processada por terceiros."
              />
              <Step
                n="03"
                title="Agrupe ou organize"
                copy="Use os clusters de faces ou crie pastas personalizadas. Renomeie pessoas com um clique."
              />
            </ol>
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="seguranca" className="border-b border-neutral-200 py-20 md:py-28">
        <div className="mx-auto max-w-[1400px] px-6 md:px-12">
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-12 lg:col-span-6">
              <div className="label-caps mb-4 text-neutral-500">Segurança</div>
              <h2 className="font-heading text-3xl font-bold tracking-tight md:text-5xl">
                Seus dados, seu controle.
              </h2>
              <p className="mt-6 max-w-xl text-neutral-700">
                Senhas protegidas com bcrypt, sessões via JWT, e validação
                rigorosa de CPF. Tentativas de login suspeitas são bloqueadas
                automaticamente.
              </p>
            </div>
            <div className="col-span-12 grid gap-4 lg:col-span-6 lg:grid-cols-2">
              <SecurityCard icon={Lock} title="bcrypt + JWT" copy="Autenticação padrão indústria." />
              <SecurityCard icon={ShieldCheck} title="Validação CPF" copy="Algoritmo oficial de dígitos verificadores." />
              <SecurityCard icon={Zap} title="Brute-force lock" copy="5 tentativas → 15 min de bloqueio." />
              <SecurityCard icon={ScanFace} title="Local-first IA" copy="Faces processadas no navegador." />
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-brand py-20 text-white md:py-24">
        <div className="mx-auto flex max-w-[1400px] flex-col items-start justify-between gap-8 px-6 md:flex-row md:items-center md:px-12">
          <h2 className="font-heading text-3xl font-black tracking-tighter md:text-5xl">
            Pronto para começar?<br />
            <span className="text-[#FFCC00]">É grátis.</span>
          </h2>
          <Link to="/register" data-testid="footer-cta-register">
            <Button size="lg" className="gap-2 bg-white px-8 text-brand hover:bg-neutral-100">
              Criar conta agora <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="bg-neutral-950 py-10 text-sm text-neutral-400">
        <div className="mx-auto flex max-w-[1400px] flex-col items-start justify-between gap-4 px-6 md:flex-row md:items-center md:px-12">
          <div className="flex items-center gap-2">
            <ScanFace className="h-4 w-4" />
            <span>FaceOrg © {new Date().getFullYear()}</span>
          </div>
          <div className="text-xs">Feito com IA, em português.</div>
        </div>
      </footer>
    </div>
  );
}

function Stat({ value, label }) {
  return (
    <div>
      <div className="font-heading text-3xl font-black tracking-tighter md:text-4xl">
        {value}
      </div>
      <div className="mt-1 text-xs uppercase tracking-wider text-neutral-500">{label}</div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, copy }) {
  return (
    <div className="col-span-12 border border-neutral-200 bg-white p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg md:col-span-4 md:p-8">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-sm bg-brand text-white">
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </div>
      <h3 className="font-heading text-xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-neutral-600">{copy}</p>
    </div>
  );
}

function SecurityCard({ icon: Icon, title, copy }) {
  return (
    <div className="border border-neutral-200 bg-white p-5">
      <Icon className="mb-3 h-4 w-4 text-brand" />
      <div className="font-medium">{title}</div>
      <div className="mt-1 text-xs text-neutral-500">{copy}</div>
    </div>
  );
}

function Step({ n, title, copy }) {
  return (
    <li className="grid grid-cols-[auto_1fr] gap-5 border-l-2 border-brand pl-5">
      <div className="font-mono text-xs text-brand">{n}</div>
      <div>
        <h4 className="font-heading text-lg font-semibold">{title}</h4>
        <p className="mt-1 text-sm text-neutral-600">{copy}</p>
      </div>
    </li>
  );
}
