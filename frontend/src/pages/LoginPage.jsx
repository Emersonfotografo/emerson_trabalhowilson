import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ScanFace, ArrowRight, Loader2 } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

export default function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const r = await login(email.trim(), password);
    setLoading(false);
    if (r.ok) nav("/app");
    else setError(r.error || "Falha no login");
  };

  return (
    <div className="flex min-h-screen bg-neutral-100">
      <div className="flex w-full flex-col justify-between bg-white p-6 md:w-[560px] md:p-12">
        <Link to="/" className="flex items-center gap-2" data-testid="login-logo">
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brand text-white">
            <ScanFace className="h-4 w-4" />
          </div>
          <span className="font-heading text-lg font-black tracking-tight">FaceOrg</span>
        </Link>

        <div className="w-full max-w-md py-10">
          <div className="label-caps mb-3 text-neutral-500">Acesso</div>
          <h1 className="font-heading text-4xl font-black tracking-tighter md:text-5xl">
            Entrar na sua conta
          </h1>
          <p className="mt-3 text-sm text-neutral-600">
            Continue organizando suas fotos por pessoa.
          </p>

          <form onSubmit={submit} className="mt-8 space-y-5" data-testid="login-form">
            <div className="space-y-2">
              <Label htmlFor="login-email">E-mail</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@email.com"
                data-testid="login-email-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="login-password">Senha</Label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                data-testid="login-password-input"
              />
            </div>

            {error && (
              <div
                className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                data-testid="login-error"
              >
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full gap-2 bg-brand text-white hover:bg-brand-hover"
              data-testid="login-submit-btn"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Entrar
            </Button>
          </form>

          <p className="mt-6 text-sm text-neutral-600">
            Ainda não tem conta?{" "}
            <Link to="/register" className="font-semibold text-brand hover:underline" data-testid="login-register-link">
              Cadastre-se
            </Link>
          </p>
        </div>

        <div className="text-xs text-neutral-400">
          © {new Date().getFullYear()} FaceOrg
        </div>
      </div>

      <div className="hidden flex-1 items-center justify-center bg-brand p-16 md:flex">
        <div className="max-w-md text-white">
          <div className="label-caps mb-6 text-[#FFCC00]">Privacidade em primeiro lugar</div>
          <h2 className="font-heading text-4xl font-black leading-tight tracking-tighter">
            Faces detectadas localmente. Descritores anônimos. Zero upload
            externo.
          </h2>
          <div className="mt-10 border-t border-white/20 pt-6 font-mono text-xs text-white/70">
            &gt; secure • bcrypt • jwt • local-ai
          </div>
        </div>
      </div>
    </div>
  );
}
