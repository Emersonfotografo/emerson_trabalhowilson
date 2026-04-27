import React, { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import { api } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { Image as ImageIcon, Users, FolderOpen, ScanFace } from "lucide-react";
import { Link } from "react-router-dom";

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ photos: 0, folders: 0, people: 0, faces_detected: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/stats");
        setStats(data);
      } catch (_) {}
      setLoading(false);
    })();
  }, []);

  const cards = [
    { key: "photos", label: "Fotos", value: stats.photos, icon: ImageIcon, to: "/app/fotos" },
    { key: "faces", label: "Rostos detectados", value: stats.faces_detected, icon: ScanFace, to: "/app/rostos" },
    { key: "people", label: "Pessoas", value: stats.people, icon: Users, to: "/app/rostos" },
    { key: "folders", label: "Pastas", value: stats.folders, icon: FolderOpen, to: "/app/pastas" },
  ];

  return (
    <DashboardLayout>
      <div className="label-caps mb-3 text-neutral-500">Resumo</div>
      <h1 className="font-heading text-3xl font-bold tracking-tight md:text-4xl" data-testid="dashboard-title">
        Olá, {user?.name?.split(" ")[0] || "usuário"} 👋
      </h1>
      <p className="mt-2 text-sm text-neutral-600">
        Aqui está uma visão geral da sua galeria.
      </p>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c, i) => (
          <Link
            key={c.key}
            to={c.to}
            className="group border border-neutral-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand hover:shadow-lg"
            style={{ animationDelay: `${i * 60}ms` }}
            data-testid={`stat-${c.key}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-neutral-100 text-neutral-700 group-hover:bg-brand group-hover:text-white">
                <c.icon className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <span className="label-caps text-[10px] text-neutral-400">{c.label}</span>
            </div>
            <div className="mt-6 font-heading text-4xl font-black tracking-tighter">
              {loading ? "—" : c.value}
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-12 gap-6">
        <div className="col-span-12 border border-neutral-200 bg-white p-6 lg:col-span-8">
          <div className="label-caps mb-3 text-neutral-500">Próximos passos</div>
          <h2 className="font-heading text-xl font-semibold tracking-tight">
            Comece em 3 passos
          </h2>
          <ol className="mt-6 space-y-4">
            <Step n="1" text="Envie fotos na aba" link="/app/fotos" linkText="Fotos" />
            <Step n="2" text="Veja os rostos agrupados em" link="/app/rostos" linkText="Rostos" />
            <Step n="3" text="Crie pastas por evento em" link="/app/pastas" linkText="Pastas" />
          </ol>
        </div>

        <div className="col-span-12 border border-neutral-200 bg-white p-6 lg:col-span-4">
          <div className="label-caps mb-3 text-neutral-500">Conta</div>
          <h2 className="font-heading text-xl font-semibold tracking-tight">Seu perfil</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <Row k="Nome" v={user?.name} />
            <Row k="E-mail" v={user?.email} />
            <Row k="Plano" v={user?.role === "admin" ? "Administrador" : "Usuário"} />
          </dl>
        </div>
      </div>
    </DashboardLayout>
  );
}

function Step({ n, text, link, linkText }) {
  return (
    <li className="grid grid-cols-[auto_1fr] items-center gap-4 border-l-2 border-brand pl-4">
      <span className="font-mono text-xs text-brand">{n}</span>
      <span className="text-sm text-neutral-700">
        {text}{" "}
        <Link to={link} className="font-semibold text-brand hover:underline">
          {linkText}
        </Link>
        .
      </span>
    </li>
  );
}

function Row({ k, v }) {
  return (
    <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
      <dt className="text-xs uppercase tracking-wider text-neutral-500">{k}</dt>
      <dd className="truncate text-sm font-medium">{v || "—"}</dd>
    </div>
  );
}
