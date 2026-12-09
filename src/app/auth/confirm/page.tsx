
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

export default function ConfirmPage() {
  const router = useRouter()

  const [mensagem, setMensagem] = useState(
    'Confirmando seu e-mail...'
  )
  const [erro, setErro] = useState(false)

  useEffect(() => {
    let ativo = true

    async function confirmarEmail() {
      const supabase = createClient()

      try {
        const url = new URL(window.location.href)

        const errorCode = url.searchParams.get('error_code')
        const errorDescription = url.searchParams.get('error_description')

        if (errorCode || url.hash.includes('error=')) {
          const hashParams = new URLSearchParams(
            url.hash.replace(/^#/, '')
          )

          const descricao =
            errorDescription ||
            hashParams.get('error_description') ||
            'O link de confirmação é inválido ou expirou.'

          throw new Error(descricao.replace(/\+/g, ' '))
        }

        // Confirmação pelo fluxo PKCE
        const code = url.searchParams.get('code')

        if (code) {
          const { error } =
            await supabase.auth.exchangeCodeForSession(code)

          if (error) throw error
        }

        // Confere se existe uma sessão autenticada
        const { data, error: sessionError } =
          await supabase.auth.getSession()

        if (sessionError) throw sessionError

        if (!data.session) {
          throw new Error(
            'Não foi possível confirmar sua conta. Solicite um novo link de confirmação.'
          )
        }

        if (!ativo) return

        setMensagem(
          'E-mail confirmado! Redirecionando para seu estúdio...'
        )

        router.replace('/')
        router.refresh()

      } catch (error) {
        if (!ativo) return

        setErro(true)

        setMensagem(
          error instanceof Error
            ? error.message
            : 'Não foi possível confirmar seu e-mail.'
        )
      }
    }

    void confirmarEmail()

    return () => {
      ativo = false
    }
  }, [router])

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#fff8f8] px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">

        <div className="mb-4 text-5xl">
          {erro ? '⚠️' : '✉️'}
        </div>

        <h1 className="text-2xl font-bold text-[#9b5275]">
          Estúdio Convites
        </h1>

        <p
          role={erro ? 'alert' : 'status'}
          className={`mt-4 text-sm ${
            erro ? 'text-red-700' : 'text-gray-600'
          }`}
        >
          {mensagem}
        </p>

        {erro && (
          <a
            href="/cadastro"
            className="mt-6 inline-block rounded-lg bg-[#a9577c] px-6 py-3 font-semibold text-white"
          >
            Voltar ao cadastro
          </a>
        )}

      </div>
    </main>
  )
}
