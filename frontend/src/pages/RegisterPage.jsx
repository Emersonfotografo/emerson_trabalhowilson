import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ScanFace, ArrowRight, Loader2, Check } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { maskCPF, maskPhone, isValidCPF, onlyDigits } from "../lib/masks";

export default function RegisterPage() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    cpf: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm((s) => ({ ...s, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("As senhas não conferem.");
      return;
    }
    if (form.password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (!isValidCPF(form.cpf)) {
      setError("CPF inválido.");
      return;
    }
    setLoading(true);
    const r = await register({
      name: form.name.trim(),
      email: form.email.trim(),
      cpf: onlyDigits(form.cpf),
      phone: onlyDigits(form.phone),
      password: form.password,
    });
    setLoading(false);
    if (r.ok) nav("/app");
    else setError(r.error || "Falha ao cadastrar");
  };

  return (
    <div className="flex min-h-screen bg-neutral-100">
      <div className="flex w-full flex-col justify-between bg-white p-6 md:w-[640px] md:p-12">
        <Link to="/" className="flex items-center gap-2" data-testid="register-logo">
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-brand text-white">
            <ScanFace className="h-4 w-4" />
          </div>
          <span className="font-heading text-lg font-black tracking-tight">FaceOrg</span>
        </Link>

        <div className="w-full py-10">
          <div className="label-caps mb-3 text-neutral-500">Cadastro</div>
          <h1 className="font-heading text-4xl font-black tracking-tighter md:text-5xl">
            Criar uma conta
          </h1>
          <p className="mt-3 text-sm text-neutral-600">
            Informe seus dados para ativar o reconhecimento facial nas suas fotos.
          </p>

          <form onSubmit={submit} className="mt-8 grid grid-cols-2 gap-4" data-testid="register-form">
            <div className="col-span-2 space-y-2">
              <Label htmlFor="reg-name">Nome completo</Label>
              <Input
                id="reg-name"
                required
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="Seu nome"
                data-testid="register-name-input"
              />
            </div>

            <div className="col-span-2 space-y-2">
              <Label htmlFor="reg-email">E-mail</Label>
              <Input
                id="reg-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="voce@email.com"
                data-testid="register-email-input"
              />
            </div>

            <div className="col-span-2 space-y-2 md:col-span-1">
              <Label htmlFor="reg-cpf">CPF</Label>
              <Input
                id="reg-cpf"
                required
                value={form.cpf}
                onChange={(e) => set("cpf", maskCPF(e.target.value))}
                placeholder="000.000.000-00"
                inputMode="numeric"
                data-testid="register-cpf-input"
              />
            </div>

            <div className="col-span-2 space-y-2 md:col-span-1">
              <Label htmlFor="reg-phone">Telefone</Label>
              <Input
                id="reg-phone"
                required
                value={form.phone}
                onChange={(e) => set("phone", maskPhone(e.target.value))}
                placeholder="(11) 90000-0000"
                inputMode="tel"
                data-testid="register-phone-input"
              />
            </div>

            <div className="col-span-2 space-y-2 md:col-span-1">
              <Label htmlFor="reg-password">Senha</Label>
              <Input
                id="reg-password"
                type="password"
                required
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                placeholder="mínimo 6 caracteres"
                data-testid="register-password-input"
              />
            </div>

            <div className="col-span-2 space-y-2 md:col-span-1">
              <Label htmlFor="reg-confirm">Confirmar senha</Label>
              <Input
                id="reg-confirm"
                type="password"
                required
                value={form.confirm}
                onChange={(e) => set("confirm", e.target.value)}
                placeholder="repita a senha"
                data-testid="register-confirm-input"
              />
            </div>

            {error && (
              <div
                className="col-span-2 rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                data-testid="register-error"
              >
                {error}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="col-span-2 mt-2 w-full gap-2 bg-brand text-white hover:bg-brand-hover"
              data-testid="register-submit-btn"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Criar conta
            </Button>
          </form>

          <p className="mt-6 text-sm text-neutral-600">
            Já tem conta?{" "}
            <Link to="/login" className="font-semibold text-brand hover:underline" data-testid="register-login-link">
              Entrar
            </Link>
          </p>
        </div>

        <div className="text-xs text-neutral-400">© {new Date().getFullYear()} FaceOrg</div>
      </div>

      <div className="hidden flex-1 flex-col justify-center gap-6 bg-brand p-16 text-white md:flex">
        <div className="label-caps text-[#FFCC00]">Benefícios</div>
        <h2 className="font-heading text-4xl font-black leading-tight tracking-tighter">
          Tudo em um só lugar, pronto para sua galeria.
        </h2>
        <ul className="mt-4 space-y-4">
          {[
            "Reconhecimento facial com 128 dimensões",
            "Pastas ilimitadas por evento ou pessoa",
            "Senha protegida com bcrypt + JWT",
            "Validação automática de CPF e telefone",
          ].map((t) => (
            <li key={t} className="flex items-center gap-3 text-sm">
              <Check className="h-4 w-4 text-[#FFCC00]" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
