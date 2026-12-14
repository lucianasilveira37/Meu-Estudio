
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import {
  Sparkles,
  Mail,
  Lock,
  Loader2,
  KeyRound,
} from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendingRecovery, setSendingRecovery] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) throw error;

      const user = data.user;

      const { data: admin, error: adminError } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminError) throw adminError;

      if (admin) {
        window.location.href = "/admin";
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("client_profiles")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (profile) {
        window.location.href = "/cliente";
      } else {
        setError(
          "Sua conta foi autenticada, mas seu perfil de cliente ainda não foi encontrado. Entre em contato com o suporte."
        );

        await supabase.auth.signOut();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível entrar. Confira seus dados."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Digite seu e-mail para receber o link de redefinição.");
      return;
    }

    setSendingRecovery(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/redefinir-senha`,
        }
      );

      if (error) throw error;

      setSuccess(
        "Se esse e-mail estiver cadastrado, você receberá as instruções para redefinir sua senha. Verifique também a caixa de spam."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível enviar o e-mail de recuperação."
      );
    } finally {
      setSendingRecovery(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#faf7fc] px-5 py-12">

      {/* DECORAÇÃO DE FUNDO */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-[#f0e9f8] opacity-70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-[#f8eaf1] opacity-70 blur-3xl" />

      {/* CARTÃO DE LOGIN */}
      <div className="relative w-full max-w-md rounded-3xl border border-[#e9e2ee] bg-white p-8 shadow-xl shadow-[#604181]/10 md:p-10">

        {/* LOGO E TÍTULO */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f0e9f8] text-[#76569f]">
            <Sparkles size={28} />
          </div>

          <h1 className="text-2xl font-bold text-[#29252d]">
            Bem-vindo de volta!
          </h1>

          <p className="mt-2 text-sm text-[#716978]">
            Entre na sua conta do Estúdio de Convites.
          </p>
        </div>

        {/* FORMULÁRIO */}
        <form onSubmit={handleLogin} className="space-y-5">

          {/* E-MAIL */}
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-[#29252d]"
            >
              E-mail
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#e9e2ee] bg-white px-4 transition focus-within:border-[#76569f] focus-within:ring-2 focus-within:ring-[#76569f]/10">
              <Mail size={18} className="text-[#76569f]" />

              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                autoComplete="email"
                className="w-full bg-transparent py-3 text-[#29252d] outline-none placeholder:text-[#a39baa]"
              />
            </div>
          </div>

          {/* SENHA */}
          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-[#29252d]"
            >
              Senha
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#e9e2ee] bg-white px-4 transition focus-within:border-[#76569f] focus-within:ring-2 focus-within:ring-[#76569f]/10">
              <Lock size={18} className="text-[#76569f]" />

              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sua senha"
                autoComplete="current-password"
                className="w-full bg-transparent py-3 text-[#29252d] outline-none placeholder:text-[#a39baa]"
              />
            </div>

            {/* RECUPERAÇÃO DE SENHA */}
            <div className="mt-2 text-right">
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={sendingRecovery}
                className="inline-flex items-center gap-1 text-sm font-medium text-[#76569f] transition hover:text-[#604181] hover:underline disabled:opacity-60"
              >
                {sendingRecovery ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <KeyRound size={14} />
                )}

                Esqueci minha senha
              </button>
            </div>
          </div>

          {/* MENSAGEM DE ERRO */}
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          {/* MENSAGEM DE SUCESSO */}
          {success && (
            <p
              role="status"
              className="rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-700"
            >
              {success}
            </p>
          )}

          {/* BOTÃO ENTRAR */}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#76569f] py-4 font-semibold text-white shadow-md shadow-[#76569f]/20 transition hover:bg-[#604181] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                Entrando...
              </>
            ) : (
              "Entrar na minha conta"
            )}
          </button>
        </form>

        {/* CADASTRO */}
        <div className="mt-7 border-t border-[#e9e2ee] pt-6 text-center">
          <p className="text-sm text-[#716978]">
            Ainda não possui uma conta?
          </p>

          <Link
            href="/cadastro"
            className="mt-2 inline-block font-semibold text-[#76569f] transition hover:text-[#604181] hover:underline"
          >
            Criar minha conta
          </Link>
        </div>

        {/* VOLTAR AO INÍCIO */}
        <div className="mt-5 text-center">
          <Link
            href="/"
            className="text-sm text-[#716978] transition hover:text-[#76569f] hover:underline"
          >
            Voltar ao início
          </Link>
        </div>

      </div>
    </main>
  );
}
