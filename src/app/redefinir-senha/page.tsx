
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Lock, Sparkles, Loader2 } from "lucide-react";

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
    <main className="flex min-h-screen items-center justify-center bg-[#fffaf7] px-5 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl md:p-10">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5e9e9] text-[#bd8290]">
            <Sparkles size={28} />
          </div>

          <h1 className="text-2xl font-bold text-[#493b3b]">
            Nova senha
          </h1>

          <p className="mt-2 text-sm text-[#927c7d]">
            Escolha uma nova senha para sua conta.
          </p>
        </div>

        <form onSubmit={atualizarSenha} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm font-medium text-[#493b3b]">
              Nova senha
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#eadfdf] px-4">
              <Lock size={18} className="text-[#bd8290]" />
              <input
                type="password"
                required
                minLength={6}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Mínimo de 6 caracteres"
                autoComplete="new-password"
                className="w-full py-3 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[#493b3b]">
              Confirmar nova senha
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#eadfdf] px-4">
              <Lock size={18} className="text-[#bd8290]" />
              <input
                type="password"
                required
                minLength={6}
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                placeholder="Digite novamente"
                autoComplete="new-password"
                className="w-full py-3 outline-none"
              />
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
                <Loader2 size={18} className="animate-spin" />
                Salvando...
              </>
            ) : (
              "Salvar nova senha"
            )}
          </button>
        </form>

      </div>
    </main>
  );
}
