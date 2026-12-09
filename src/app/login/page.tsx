
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { Sparkles, Mail, Lock, Loader2, KeyRound } from "lucide-react";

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
    <main className="flex min-h-screen items-center justify-center bg-[#fffaf7] px-5 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl md:p-10">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5e9e9] text-[#bd8290]">
            <Sparkles size={28} />
          </div>

          <h1 className="text-2xl font-bold text-[#493b3b]">
            Bem-vindo de volta!
          </h1>

          <p className="mt-2 text-sm text-[#927c7d]">
            Entre na sua conta do Estúdio de Convites.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm font-medium text-[#493b3b]">
              E-mail
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#eadfdf] px-4">
              <Mail size={18} className="text-[#bd8290]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                autoComplete="email"
                className="w-full py-3 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[#493b3b]">
              Senha
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#eadfdf] px-4">
              <Lock size={18} className="text-[#bd8290]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Sua senha"
                autoComplete="current-password"
                className="w-full py-3 outline-none"
              />
            </div>

            <div className="mt-2 text-right">
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={sendingRecovery}
                className="inline-flex items-center gap-1 text-sm font-medium text-[#bd8290] hover:underline disabled:opacity-60"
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

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {success && (
            <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#bd8290] py-4 font-semibold text-white transition hover:bg-[#a96f7d] disabled:opacity-60"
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

        <div className="mt-7 border-t border-[#f0e7e7] pt-6 text-center">
          <p className="text-sm text-[#927c7d]">
            Ainda não possui uma conta?
          </p>

          <Link
            href="/cadastro"
            className="mt-2 inline-block font-semibold text-[#bd8290] hover:underline"
          >
            Criar minha conta
          </Link>
        </div>

        <div className="mt-5 text-center">
          <Link href="/" className="text-sm text-[#bd8290] hover:underline">
            Voltar ao início
          </Link>
        </div>

      </div>
    </main>
  );
}
