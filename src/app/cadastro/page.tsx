
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'

const PRIVACY_POLICY_VERSION = 'v1'

export default function CadastroPage() {
  const router = useRouter()

  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [privacidadeAceita, setPrivacidadeAceita] = useState(false)
  const [marketingConsent, setMarketingConsent] = useState(false)

  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  async function cadastrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (carregando) return

    setErro('')
    setSucesso('')

    if (nome.trim().length < 2) {
      setErro('Informe seu nome completo.')
      return
    }

    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.')
      return
    }

    if (senha !== confirmarSenha) {
      setErro('As senhas não coincidem.')
      return
    }

    if (!privacidadeAceita) {
      setErro('Você precisa confirmar a ciência da Política de Privacidade.')
      return
    }

    setCarregando(true)

    try {
      const supabase = createClient()

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: senha,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/confirm`,
          data: {
            name: nome.trim(),
            privacy_policy_accepted: true,
            privacy_policy_version: PRIVACY_POLICY_VERSION,
            marketing_consent: marketingConsent,
          },
        },
      })

      console.log('Resultado do cadastro:', data)
      console.log('Erro do Supabase:', error)

      if (error) {
        throw error
      }

      if (!data.user) {
        throw new Error('Não foi possível concluir o cadastro.')
      }

      if (!data.session) {
        setSucesso(
          'Cadastro realizado! Verifique seu e-mail para confirmar a conta antes de entrar.'
        )
        return
      }

      setSucesso('Conta criada com sucesso! Redirecionando...')

      router.push('/')
      router.refresh()
    } catch (error) {
      console.error('Erro ao cadastrar:', error)

      setErro(
        error instanceof Error
          ? error.message
          : 'Ocorreu um erro ao realizar o cadastro.'
      )
    } finally {
      setCarregando(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#fff8f8] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">

        <div className="mb-7 text-center">
          <div className="mb-3 text-4xl">✉️</div>

          <h1 className="text-3xl font-bold text-[#9b5275]">
            Estúdio Convites
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Crie sua conta e comece a personalizar seus convites.
          </p>
        </div>

        <form onSubmit={cadastrar} className="space-y-4">

          <div>
            <label
              htmlFor="nome"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Nome completo
            </label>

            <input
              id="nome"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              required
              minLength={2}
              autoComplete="name"
              placeholder="Seu nome"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#b66b8d]"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              E-mail
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              placeholder="seu@email.com"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#b66b8d]"
            />
          </div>

          <div>
            <label
              htmlFor="senha"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Senha
            </label>

            <input
              id="senha"
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Mínimo de 6 caracteres"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#b66b8d]"
            />
          </div>

          <div>
            <label
              htmlFor="confirmarSenha"
              className="mb-1 block text-sm font-medium text-gray-700"
            >
              Confirmar senha
            </label>

            <input
              id="confirmarSenha"
              type="password"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Digite a senha novamente"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-[#b66b8d]"
            />
          </div>

          {/* Política de Privacidade e marketing */}

          <div className="space-y-3 rounded-lg bg-[#fff8f8] p-4">

            <label className="flex items-start gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={privacidadeAceita}
                onChange={(e) =>
                  setPrivacidadeAceita(e.target.checked)
                }
                required
                className="mt-1 accent-[#a9577c]"
              />

              <span>
                Declaro que li e estou ciente da{' '}
                <Link
                  href="/politica-de-privacidade"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#a9577c] underline"
                >
                  Política de Privacidade
                </Link>.
                <span className="text-red-600"> *</span>
              </span>
            </label>

            <label className="flex items-start gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) =>
                  setMarketingConsent(e.target.checked)
                }
                className="mt-1 accent-[#a9577c]"
              />

              <span>
                Aceito receber novidades e comunicações promocionais
                por e-mail. (Opcional)
              </span>
            </label>

          </div>

          {erro && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {erro}
            </p>
          )}

          {sucesso && (
            <p
              role="status"
              className="rounded-lg bg-green-50 p-3 text-sm text-green-700"
            >
              {sucesso}
            </p>
          )}

          <button
            type="submit"
            disabled={carregando}
            className="w-full rounded-lg bg-[#a9577c] px-4 py-3 font-semibold text-white transition hover:bg-[#914568] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {carregando ? 'Criando conta...' : 'Criar minha conta'}
          </button>

        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Já possui uma conta?{' '}

          <Link
            href="/login"
            className="font-semibold text-[#a9577c] hover:underline"
          >
            Fazer login
          </Link>
        </p>

      </div>
    </main>
  )
}
