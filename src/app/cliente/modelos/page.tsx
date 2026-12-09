
'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

type InvitationTemplate = {
  id: string
  name: string
  category: string
  description: string | null
  preview_url: string | null
}

export default function ModelosPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const [templates, setTemplates] = useState<InvitationTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadTemplates() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        router.replace('/login')
        return
      }

      const { data, error: templatesError } = await supabase
        .from('invitation_templates')
        .select('id, name, category, description, preview_url')
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (templatesError) {
        setError('Não foi possível carregar os templates.')
        setLoading(false)
        return
      }

      setTemplates(data || [])
      setLoading(false)
    }

    loadTemplates()
  }, [supabase, router])

  function useTemplate(templateId: string) {
    router.push(
      `/cliente/convite/novo?mode=use-template&templateId=${templateId}`
    )
  }

  return (
    <main className="min-h-screen bg-[#fff7f8] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <button
          type="button"
          onClick={() => router.push('/cliente')}
          className="mb-6 rounded-lg border border-[#d9b9bd] bg-white px-4 py-2 text-sm font-medium text-[#98636b] hover:bg-[#fff0f2]"
        >
          ← Voltar ao painel
        </button>

        <header className="mb-8 text-center">
          <p className="mb-2 text-sm font-semibold text-[#b47b83]">
            NOVO CONVITE
          </p>

          <h1 className="text-3xl font-bold text-[#493b3b]">
            Como deseja começar?
          </h1>

          <p className="mt-3 text-sm text-gray-600">
            Escolha um modelo pronto ou crie seu convite do zero.
          </p>
        </header>

        <section className="mb-10 grid gap-5 md:grid-cols-2">
          <button
            type="button"
            onClick={() => router.push('/cliente/convite/novo')}
            className="rounded-2xl border-2 border-[#d9b9bd] bg-white p-6 text-left shadow-sm transition hover:border-[#b47b83] hover:shadow-md"
          >
            <div className="mb-4 flex h-48 items-center justify-center rounded-xl bg-[#f8eeee]">
              <span className="text-6xl">✦</span>
            </div>

            <h2 className="text-xl font-bold text-[#493b3b]">
              Começar do zero
            </h2>

            <p className="mt-2 text-sm text-gray-600">
              Crie seu convite escolhendo a aparência e personalizando
              todos os detalhes.
            </p>
          </button>

          <button
  type="button"
  onClick={() => router.push('/cliente/modelos/templates')}
  className="rounded-2xl border-2 border-[#d9b9bd] bg-white p-6 text-left shadow-sm transition hover:border-[#b47b83] hover:shadow-md"
>
  <div className="mb-4 flex h-48 items-center justify-center rounded-xl bg-[#f8eeee]">
    <span className="text-6xl">🎨</span>
  </div>

  <h2 className="text-xl font-bold text-[#493b3b]">
    Escolher um template
  </h2>

  <p className="mt-2 text-sm text-gray-600">
    Escolha um modelo pronto e personalize no editor.
  </p>
</button>
        </section>

        <section>
          <h2 className="mb-5 text-2xl font-bold text-[#493b3b]">
            Escolha seu modelo
          </h2>

          {loading && (
            <p className="text-sm text-gray-600">
              Carregando modelos...
            </p>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
              {error}
            </p>
          )}

          {!loading && !error && templates.length === 0 && (
            <div className="rounded-xl border border-[#ead5d8] bg-white p-8 text-center">
              <p className="font-medium text-[#493b3b]">
                Nenhum template disponível no momento.
              </p>
              <p className="mt-2 text-sm text-gray-600">
                Você pode começar do zero e criar seu convite.
              </p>
            </div>
          )}

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((template) => (
              <article
                key={template.id}
                className="overflow-hidden rounded-2xl border border-[#ead5d8] bg-white shadow-sm"
              >
                <div className="flex aspect-[3/4] items-center justify-center bg-[#f8eeee]">
                  {template.preview_url ? (
                    <img
                      src={template.preview_url}
                      alt={`Prévia do template ${template.name}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-5xl">✦</span>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#b47b83]">
                    {template.category}
                  </p>

                  <h3 className="mt-2 text-lg font-bold text-[#493b3b]">
                    {template.name}
                  </h3>

                  {template.description && (
                    <p className="mt-2 text-sm text-gray-600">
                      {template.description}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => useTemplate(template.id)}
                    className="mt-5 w-full rounded-xl bg-[#b47b83] px-4 py-3 font-semibold text-white transition hover:bg-[#98636b]"
                  >
                    Usar este template
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
