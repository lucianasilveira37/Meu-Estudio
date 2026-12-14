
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

  const inputClass =
    'w-full rounded-xl border border-[#e9e2ee] bg-white px-4 py-3 text-sm text-[#29252d] outline-none transition placeholder:text-[#aaa1b0] focus:border-[#76569f] focus:ring-2 focus:ring-[#76569f]/15'

  const labelClass =
    'mb-1.5 block text-sm font-medium text-[#49404f]'

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#faf7fc] px-4 py-10">

      {/* Decoração do fundo */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-[#e7dcf2] opacity-60 blur-3xl" />

      <div className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-[#f8eaf1] opacity-70 blur-3xl" />

      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#e9e2ee] bg-white p-6 shadow-xl shadow-[#604181]/10 sm:p-8">

        {/* Cabeçalho */}
        <div className="mb-7 text-center">

          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f0e9f8] text-3xl">
            ✉️
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[#604181]">
            Estúdio Convites
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-[#716978]">
            Crie sua conta e comece a personalizar seus convites.
          </p>

        </div>

        {/* Formulário */}
        <form onSubmit={cadastrar} className="space-y-4">

          <div>
            <label htmlFor="nome" className={labelClass}>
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
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="email" className={labelClass}>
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
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="senha" className={labelClass}>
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
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="confirmarSenha" className={labelClass}>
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
              className={inputClass}
            />
          </div>

          {/* Política de Privacidade e marketing */}
          <div className="space-y-4 rounded-2xl border border-[#e9e2ee] bg-[#faf7fc] p-4">

            <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-[#49404f]">

              <input
                type="checkbox"
                checked={privacidadeAceita}
                onChange={(e) =>
                  setPrivacidadeAceita(e.target.checked)
                }
                required
                className="mt-1 h-4 w-4 shrink-0 accent-[#76569f]"
              />

              <span>
                Declaro que li e estou ciente da{' '}
                <Link
                  href="/politica-de-privacidade"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#76569f] underline decoration-[#76569f]/40 underline-offset-2 hover:text-[#604181]"
                >
                  Política de Privacidade
                </Link>.
                <span className="ml-1 text-red-500">*</span>
              </span>

            </label>

            <div className="border-t border-[#e9e2ee]" />

            <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-[#716978]">

              <input
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) =>
                  setMarketingConsent(e.target.checked)
                }
                className="mt-1 h-4 w-4 shrink-0 accent-[#76569f]"
              />

              <span>
                Aceito receber novidades e comunicações promocionais
                por e-mail. <span className="text-[#a49aa9]">(Opcional)</span>
              </span>

            </label>

          </div>

          {/* Mensagens */}
          {erro && (
            <p
              role="alert"
              className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700"
            >
              {erro}
            </p>
          )}

          {sucesso && (
            <p
              role="status"
              className="rounded-xl border border-green-100 bg-green-50 p-3 text-sm text-green-700"
            >
              {sucesso}
            </p>
          )}

          {/* Botão */}
          <button
            type="submit"
            disabled={carregando}
            className="w-full rounded-xl bg-[#76569f] px-4 py-3.5 font-semibold text-white shadow-md shadow-[#76569f]/20 transition duration-200 hover:bg-[#604181] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
          >
            {carregando ? 'Criando conta...' : 'Criar minha conta'}
          </button>

        </form>

        {/* Link para login */}
        <p className="mt-7 text-center text-sm text-[#716978]">
          Já possui uma conta?{' '}

          <Link
            href="/login"
            className="font-semibold text-[#76569f] underline-offset-4 hover:text-[#604181] hover:underline"
          >
            Fazer login
          </Link>
        </p>

        {/* Voltar ao início */}
        <div className="mt-5 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-[#9b91a1] transition hover:text-[#604181]"
          >
            ← Voltar para o início
          </Link>
        </div>

      </div>
    </main>
  )
}
