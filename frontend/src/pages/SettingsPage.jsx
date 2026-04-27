import React from "react";
import DashboardLayout from "../components/DashboardLayout";
import { useAuth } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { LogOut, ShieldCheck, ScanFace, Info } from "lucide-react";
import { maskCPF, maskPhone } from "../lib/masks";

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <DashboardLayout>
      <div className="label-caps mb-3 text-neutral-500">Conta</div>
      <h1 className="font-heading text-3xl font-bold tracking-tight md:text-4xl" data-testid="settings-title">
        Configurações
      </h1>
      <p className="mt-2 text-sm text-neutral-600">
        Detalhes da sua conta e informações sobre segurança.
      </p>

      <div className="mt-8 grid grid-cols-12 gap-6">
        <section className="col-span-12 border border-neutral-200 bg-white p-6 lg:col-span-7">
          <h2 className="font-heading text-xl font-semibold">Perfil</h2>
          <dl className="mt-6 space-y-4 text-sm">
            <Row k="Nome" v={user?.name} testid="profile-name" />
            <Row k="E-mail" v={user?.email} testid="profile-email" />
            <Row k="CPF" v={maskCPF(user?.cpf || "")} testid="profile-cpf" />
            <Row k="Telefone" v={maskPhone(user?.phone || "")} testid="profile-phone" />
            <Row k="Tipo" v={user?.role === "admin" ? "Administrador" : "Usuário"} testid="profile-role" />
            <Row
              k="Cadastrado em"
              v={user?.created_at ? new Date(user.created_at).toLocaleDateString("pt-BR") : "—"}
              testid="profile-created"
            />
          </dl>
          <div className="mt-8 border-t border-neutral-200 pt-6">
            <Button
              variant="destructive"
              onClick={async () => {
                await logout();
                nav("/");
              }}
              data-testid="settings-logout-btn"
            >
              <LogOut className="mr-2 h-4 w-4" /> Sair da conta
            </Button>
          </div>
        </section>

        <aside className="col-span-12 space-y-4 lg:col-span-5">
          <InfoCard
            icon={ShieldCheck}
            title="Segurança"
            items={[
              "Senha protegida com bcrypt",
              "Sessão via JWT (24h)",
              "Bloqueio de 15min após 5 tentativas falhas",
            ]}
          />
          <InfoCard
            icon={ScanFace}
            title="Reconhecimento facial"
            items={[
              "Detecção local com face-api.js",
              "Descritor facial de 128 dimensões",
              "Agrupamento por distância euclidiana (<0,55)",
            ]}
          />
          <InfoCard
            icon={Info}
            title="Privacidade"
            items={[
              "Suas fotos ficam na sua conta",
              "Descritores anônimos armazenados só para agrupar",
              "Você pode apagar fotos e grupos a qualquer momento",
            ]}
          />
        </aside>
      </div>
    </DashboardLayout>
  );
}

function Row({ k, v, testid }) {
  return (
    <div className="grid grid-cols-3 items-center border-b border-neutral-100 pb-3">
      <dt className="text-xs uppercase tracking-wider text-neutral-500">{k}</dt>
      <dd className="col-span-2 font-medium" data-testid={testid}>
        {v || "—"}
      </dd>
    </div>
  );
}

function InfoCard({ icon: Icon, title, items }) {
  return (
    <div className="border border-neutral-200 bg-white p-5">
      <div className="mb-3 flex items-center gap-2">
        <Icon className="h-4 w-4 text-brand" />
        <h3 className="font-heading font-semibold">{title}</h3>
      </div>
      <ul className="space-y-1.5 text-sm text-neutral-700">
        {items.map((i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="mt-1.5 h-1 w-1 rounded-full bg-brand" />
            {i}
          </li>
        ))}
      </ul>
    </div>
  );
}
