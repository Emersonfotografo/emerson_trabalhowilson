import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Image as ImageIcon,
  Users,
  FolderOpen,
  Settings,
  LogOut,
  ScanFace,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "./ui/button";

const NAV = [
  { to: "/app", end: true, icon: LayoutDashboard, label: "Resumo", id: "nav-dashboard" },
  { to: "/app/fotos", icon: ImageIcon, label: "Fotos", id: "nav-photos" },
  { to: "/app/rostos", icon: Users, label: "Rostos", id: "nav-faces" },
  { to: "/app/pastas", icon: FolderOpen, label: "Pastas", id: "nav-folders" },
  { to: "/app/configuracoes", icon: Settings, label: "Configurações", id: "nav-settings" },
];

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <div className="flex min-h-screen bg-neutral-100">
      <aside
        className="hidden w-[240px] shrink-0 flex-col border-r border-neutral-200 bg-white md:flex"
        data-testid="sidebar"
      >
        <div className="flex h-16 items-center gap-2 border-b border-neutral-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brand text-white">
            <ScanFace className="h-4 w-4" strokeWidth={2} />
          </div>
          <span className="font-heading text-lg font-bold tracking-tight">FaceOrg</span>
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-3">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              data-testid={item.id}
              className={({ isActive }) =>
                [
                  "flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-brand text-white"
                    : "text-neutral-700 hover:bg-neutral-100 hover:text-brand",
                ].join(" ")
              }
            >
              <item.icon className="h-4 w-4" strokeWidth={1.75} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-neutral-200 p-3">
          <div className="mb-2 flex items-center gap-3 rounded-sm bg-neutral-50 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-xs font-semibold text-white">
              {user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{user?.name}</div>
              <div className="truncate text-xs text-neutral-500">{user?.email}</div>
            </div>
          </div>
          <Button
            variant="outline"
            className="w-full justify-start gap-2 text-sm"
            onClick={async () => {
              await logout();
              nav("/login");
            }}
            data-testid="logout-btn"
          >
            <LogOut className="h-4 w-4" /> Sair
          </Button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-neutral-200 bg-white px-4 md:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-sm bg-brand text-white">
            <ScanFace className="h-3.5 w-3.5" />
          </div>
          <span className="font-heading text-base font-bold">FaceOrg</span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await logout();
            nav("/login");
          }}
          data-testid="mobile-logout-btn"
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </div>

      <main className="flex-1 overflow-x-hidden pt-14 md:pt-0">
        <div className="mx-auto max-w-[1400px] p-4 md:p-8">{children}</div>

        {/* Mobile bottom nav */}
        <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-neutral-200 bg-white md:hidden">
          {NAV.slice(0, 4).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              data-testid={`m-${item.id}`}
              className={({ isActive }) =>
                [
                  "flex flex-1 flex-col items-center justify-center py-2 text-[10px] font-medium uppercase tracking-wider",
                  isActive ? "text-brand" : "text-neutral-500",
                ].join(" ")
              }
            >
              <item.icon className="mb-0.5 h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </main>
    </div>
  );
}
