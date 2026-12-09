
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

type InvitationTemplate = {
  id: string
  name: string
  category: string
  description: string | null
  preview_url: string | null
}

export default function TemplatesPage() {
  const router = useRouter()
  const supabase = createClient()

  const [templates, setTemplates] = useState<InvitationTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadTemplates() {
      const { data, error } = await supabase
        .from('invitation_templates')
        .select('id, name, category, description, preview_url')
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (error) {
        setError('Não foi possível carregar os templates.')
        setLoading(false)
        return
      }

      setTemplates(data || [])
      setLoading(false)
    }

    loadTemplates()
  }, [supabase])

 function useTemplate(id: string) {
  router.push(
    `/cliente/convite/novo?mode=use-template&templateId=${id}`
  )
}

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <button
          onClick={() => router.push('/cliente/modelos')}
          className="mb-8 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          ← Voltar
        </button>

        <div className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900">
            Escolha seu template
          </h1>

          <p className="mt-3 text-gray-600">
            Escolha uma aparência para personalizar no editor.
          </p>
        </div>

        {loading && (
          <p className="text-gray-600">Carregando templates...</p>
        )}

        {error && (
          <p className="rounded-xl bg-red-50 p-4 text-red-700">
            {error}
          </p>
        )}

        {!loading && !error && templates.length === 0 && (
          <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
            <p className="text-lg font-semibold text-gray-800">
              Nenhum template disponível no momento.
            </p>
            <p className="mt-2 text-sm text-gray-500">
              Você pode começar do zero e criar seu convite.
            </p>

            <button
              onClick={() => router.push('/cliente/convite/novo')}
              className="mt-6 rounded-xl bg-[#b47b83] px-6 py-3 font-semibold text-white"
            >
              Começar do zero
            </button>
          </div>
        )}

        {!loading && !error && templates.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {templates.map((template) => (
              <div
                key={template.id}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
              >
                {template.preview_url ? (
                  <img
                    src={template.preview_url}
                    alt={`Prévia do template ${template.name}`}
                    className="h-64 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-64 items-center justify-center bg-gray-100 text-gray-400">
                    Prévia não disponível
                  </div>
                )}

                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#b47b83]">
                    {template.category}
                  </p>

                  <h2 className="mt-2 text-lg font-bold text-gray-900">
                    {template.name}
                  </h2>

                  {template.description && (
                    <p className="mt-2 text-sm text-gray-600">
                      {template.description}
                    </p>
                  )}

                  <button
                    onClick={() => useTemplate(template.id)}
                    className="mt-5 w-full rounded-xl bg-[#b47b83] px-5 py-3 font-semibold text-white transition hover:bg-[#98636b]"
                  >
                    Usar este template
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
