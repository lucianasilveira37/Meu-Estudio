
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Lock, Sparkles, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function RedefinirSenhaPage() {
  const router = useRouter();

  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function atualizarSenha(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (senha.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }

    if (senha !== confirmarSenha) {
      setError("As senhas não coincidem.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.updateUser({
        password: senha,
      });

      if (error) throw error;

      setSuccess("Senha alterada com sucesso! Redirecionando...");

      setTimeout(() => {
        router.push("/login");
      }, 2000);

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível alterar sua senha. Solicite um novo link."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#faf7fc] px-5 py-12">

      {/* DECORAÇÃO DE FUNDO */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-[#f0e9f8] opacity-70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-[#f8eaf1] opacity-70 blur-3xl" />

      {/* CARTÃO */}
      <div className="relative w-full max-w-md rounded-3xl border border-[#e9e2ee] bg-white p-8 shadow-xl shadow-[#604181]/10 md:p-10">

        {/* CABEÇALHO */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f0e9f8] text-[#76569f]">
            <Sparkles size={28} />
          </div>

          <h1 className="text-2xl font-bold text-[#29252d]">
            Nova senha
          </h1>

          <p className="mt-2 text-sm text-[#716978]">
            Escolha uma nova senha para sua conta.
          </p>
        </div>

        {/* FORMULÁRIO */}
        <form onSubmit={atualizarSenha} className="space-y-5">

          {/* NOVA SENHA */}
          <div>
            <label
              htmlFor="senha"
              className="mb-2 block text-sm font-medium text-[#29252d]"
            >
              Nova senha
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#e9e2ee] bg-white px-4 transition focus-within:border-[#76569f] focus-within:ring-2 focus-within:ring-[#76569f]/10">
              <Lock size={18} className="text-[#76569f]" />

              <input
                id="senha"
                type="password"
                required
                minLength={6}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Mínimo de 6 caracteres"
                autoComplete="new-password"
                className="w-full bg-transparent py-3 text-[#29252d] outline-none placeholder:text-[#a39baa]"
              />
            </div>
          </div>

          {/* CONFIRMAR SENHA */}
          <div>
            <label
              htmlFor="confirmarSenha"
              className="mb-2 block text-sm font-medium text-[#29252d]"
            >
              Confirmar nova senha
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#e9e2ee] bg-white px-4 transition focus-within:border-[#76569f] focus-within:ring-2 focus-within:ring-[#76569f]/10">
              <Lock size={18} className="text-[#76569f]" />

              <input
                id="confirmarSenha"
                type="password"
                required
                minLength={6}
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                placeholder="Digite novamente"
                autoComplete="new-password"
                className="w-full bg-transparent py-3 text-[#29252d] outline-none placeholder:text-[#a39baa]"
              />
            </div>
          </div>

          {/* ERRO */}
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          {/* SUCESSO */}
          {success && (
            <p
              role="status"
              className="rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-700"
            >
              {success}
            </p>
          )}

          {/* SALVAR */}
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#76569f] py-4 font-semibold text-white shadow-md shadow-[#76569f]/20 transition hover:bg-[#604181] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Salvando...
              </>
            ) : (
              "Salvar nova senha"
            )}
          </button>
        </form>

        {/* VOLTAR AO LOGIN */}
        <div className="mt-7 border-t border-[#e9e2ee] pt-6 text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#76569f] transition hover:text-[#604181] hover:underline"
          >
            <ArrowLeft size={16} />
            Voltar para o login
          </Link>
        </div>

      </div>
    </main>
  );
}
