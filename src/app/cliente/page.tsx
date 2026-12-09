
'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

type Invitation = {
  id: string
  slug: string
  title: string
  is_published: boolean
  created_at: string
  updated_at: string | null
  owner_id: string
}



export default function ClientePage() {
  const router = useRouter()
  const supabase = createClient()

  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [userEmail, setUserEmail] = useState('')
  const [processingId, setProcessingId] = useState<string | null>(null)

  const loadInvitations = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        router.replace('/login')
        return
      }

      setUserEmail(user.email || '')

      // Busca somente os convites pertencentes ao usuário autenticado.
      const { data, error: invitationsError } = await supabase
        .from('invitations')
        .select(
          'id, slug, title, is_published, created_at, updated_at, owner_id'
        )
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false })

      if (invitationsError) {
        throw invitationsError
      }

      setInvitations((data || []) as Invitation[])
    } catch (err) {
      console.error('Erro ao carregar convites:', err)
      setError('Não foi possível carregar seus convites. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }, [router, supabase])

  useEffect(() => {
    loadInvitations()
  }, [loadInvitations])


  async function handleSignOut() {
  setError('')

  const { error: signOutError } = await supabase.auth.signOut()

  if (signOutError) {
    console.error('Erro ao sair:', signOutError)
    setError('Não foi possível sair da conta. Tente novamente.')
    return
  }

  router.replace('/login')
}

  async function togglePublished(invitation: Invitation) {
    setProcessingId(invitation.id)
    setError('')

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        router.replace('/login')
        return
      }

      // Confere se o convite pertence ao usuário atual.
      if (invitation.owner_id !== user.id) {
        setError('Você não tem permissão para alterar este convite.')
        return
      }

      const newStatus = !invitation.is_published

      const { error: updateError } = await supabase
        .from('invitations')
        .update({ is_published: newStatus })
        .eq('id', invitation.id)
        .eq('owner_id', user.id)

      if (updateError) {
        throw updateError
      }

      setInvitations((current) =>
        current.map((item) =>
          item.id === invitation.id
            ? { ...item, is_published: newStatus }
            : item
        )
      )
    } catch (err) {
      console.error('Erro ao alterar publicação:', err)
      setError('Não foi possível alterar a publicação do convite.')
    } finally {
      setProcessingId(null)
    }
  }

  async function deleteInvitation(invitation: Invitation) {
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir o convite "${invitation.title}"? Essa ação não poderá ser desfeita.`
    )

    if (!confirmed) return

    setProcessingId(invitation.id)
    setError('')

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        router.replace('/login')
        return
      }

      // Impede que um cliente tente excluir convite de outra conta.
      if (invitation.owner_id !== user.id) {
        setError('Você não tem permissão para excluir este convite.')
        return
      }

      const { error: deleteError } = await supabase
        .from('invitations')
        .delete()
        .eq('id', invitation.id)
        .eq('owner_id', user.id)

      if (deleteError) {
        throw deleteError
      }

      setInvitations((current) =>
        current.filter((item) => item.id !== invitation.id)
      )
    } catch (err) {
      console.error('Erro ao excluir convite:', err)
      setError('Não foi possível excluir o convite.')
    } finally {
      setProcessingId(null)
    }
  }

  async function copyLink(slug: string) {
    const url = `${window.location.origin}/convite/${slug}`

    try {
      await navigator.clipboard.writeText(url)
      alert('Link do convite copiado!')
    } catch {
      alert('Não foi possível copiar o link.')
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString('pt-BR')
  }

 return (
  <main className="min-h-screen bg-[#fff7f8] px-4 py-6 sm:px-8">
    <div className="mx-auto max-w-7xl lg:flex lg:gap-8">

      {/* MENU LATERAL */}
      <aside className="mb-6 w-full shrink-0 rounded-2xl border border-[#f1dfe1] bg-white p-5 shadow-sm lg:sticky lg:top-6 lg:mb-0 lg:h-[calc(100vh-3rem)] lg:w-64">

        <div className="mb-8">
          <p className="text-xs font-semibold tracking-widest text-[#b47b83]">
            MEU ESTÚDIO
          </p>

          <h2 className="mt-2 text-xl font-bold text-[#493b3b]">
            Área do Cliente
          </h2>

          {userEmail && (
            <p className="mt-2 break-all text-xs text-gray-500">
              {userEmail}
            </p>
          )}
        </div>

        <nav className="flex flex-col gap-2">

          <a
            href="#inicio"
            className="flex items-center gap-3 rounded-xl bg-[#fff0f2] px-4 py-3 font-semibold text-[#98636b]"
          >
            <span>⌂</span>
            Início
          </a>
          <button
  onClick={() => router.push('/cliente/convite/novo')}
  className="rounded-xl bg-[#b47b83] px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-[#98636b]"
>
  + Criar novo convite
</button>





          <a
            href="#convites"
            className="flex items-center gap-3 rounded-xl px-4 py-3 font-medium text-gray-600 transition hover:bg-[#fff7f8] hover:text-[#98636b]"
          >
            <span>💌</span>
            Meus convites
          </a>
<Link
  href="/cliente/financeiro"
  className="flex items-center gap-3 rounded-xl px-4 py-3 font-medium text-gray-600 transition hover:bg-[#fff7f8] hover:text-[#98636b]"
>
  <span>💰</span>
  Financeiro
</Link>
          <a
            href="#minha-conta"
            className="flex items-center gap-3 rounded-xl px-4 py-3 font-medium text-gray-600 transition hover:bg-[#fff7f8] hover:text-[#98636b]"
          >
            <span>👤</span>
            Minha conta
          </a>

            <button
    onClick={handleSignOut}
    className="rounded-xl border border-[#d9b9bd] bg-white px-6 py-3 font-semibold text-[#98636b] transition hover:bg-[#fff0f2]"
  >
    Sair da conta
  </button>

        </nav>

        <div className="mt-8 border-t border-[#f1dfe1] pt-5">
          
        </div>

      </aside>

      {/* CONTEÚDO PRINCIPAL */}
      <div className="min-w-0 flex-1">

        {/* CABEÇALHO */}
        <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm font-medium text-[#b47b83]">
              MEU ESTÚDIO
            </p>

            <h1 className="text-3xl font-bold text-[#493b3b]">
              Área do Cliente
            </h1>

            <p className="mt-2 text-sm text-gray-600">
              Gerencie seus convites em um só lugar.
            </p>

            {userEmail && (
              <p className="mt-1 text-xs text-gray-500">
                Conta: {userEmail}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">

<button
  onClick={() => router.push('/cliente/convite/novo')}
  className="rounded-xl bg-[#b47b83] px-6 py-3 font-semibold text-white shadow-sm transition hover:bg-[#98636b]"
>
  + Criar novo convite
</button>


  <button
    onClick={handleSignOut}
    className="rounded-xl border border-[#d9b9bd] bg-white px-6 py-3 font-semibold text-[#98636b] transition hover:bg-[#fff0f2]"
  >
    Sair da conta
  </button>
</div>
        </header>

        {/* MENSAGEM DE ERRO */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* RESUMO */}
        {!loading && (
          <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#f1dfe1] bg-white p-5">
              <p className="text-sm text-gray-500">Total de convites</p>
              <p className="mt-2 text-3xl font-bold text-[#493b3b]">
                {invitations.length}
              </p>
            </div>

            <div className="rounded-2xl border border-[#f1dfe1] bg-white p-5">
              <p className="text-sm text-gray-500">Publicados</p>
              <p className="mt-2 text-3xl font-bold text-green-700">
                {invitations.filter((item) => item.is_published).length}
              </p>
            </div>

            <div className="rounded-2xl border border-[#f1dfe1] bg-white p-5">
              <p className="text-sm text-gray-500">Não publicados</p>
              <p className="mt-2 text-3xl font-bold text-[#b47b83]">
                {invitations.filter((item) => !item.is_published).length}
              </p>
            </div>
          </section>
        )}

        {/* LISTA DE CONVITES */}
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#493b3b]">
              Meus convites
            </h2>

            <button
              onClick={loadInvitations}
              disabled={loading}
              className="text-sm font-medium text-[#98636b] hover:underline disabled:opacity-50"
            >
              Atualizar
            </button>
          </div>

          {loading ? (
            <div className="rounded-2xl bg-white p-12 text-center text-gray-500">
              Carregando seus convites...
            </div>
          ) : invitations.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d9b9bd] bg-white p-12 text-center">
              <div className="mb-3 text-4xl">💌</div>

              <h3 className="text-lg font-bold text-[#493b3b]">
                Você ainda não tem convites
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Crie seu primeiro convite e comece a personalizá-lo.
              </p>

              <button
                onClick={() => router.push('/cliente/convite/novo')}
                className="mt-6 rounded-xl bg-[#b47b83] px-6 py-3 font-semibold text-white hover:bg-[#98636b]"
              >
                Criar meu primeiro convite
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {invitations.map((invitation) => (
                <article
                  key={invitation.id}
                  className="rounded-2xl border border-[#f1dfe1] bg-white p-5 shadow-sm"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-[#493b3b]">
                        {invitation.title || 'Convite sem título'}
                      </h3>

                      <p className="mt-1 text-xs text-gray-500">
                        Criado em {formatDate(invitation.created_at)}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                        invitation.is_published
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {invitation.is_published
                        ? 'Publicado'
                        : 'Não publicado'}
                    </span>
                  </div>

                  <div className="mb-5 rounded-lg bg-[#fff7f8] p-3">
                    <p className="break-all text-xs text-gray-500">
                      /convite/{invitation.slug}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/cliente/convite/${invitation.id}`}
                      className="rounded-lg bg-[#b47b83] px-4 py-2 text-sm font-semibold text-white hover:bg-[#98636b]"
                    >
                      Editar
                    </Link>

                    <Link
  href={`/cliente/convite/${invitation.id}/relatorio`}
  className="rounded-lg border border-[#d9b9bd] bg-[#fff7f8] px-4 py-2 text-sm font-semibold text-[#98636b] hover:bg-[#f5e5e7]"
>
  📊 Relatório
</Link>

                    <Link
                      href={`/convite/${invitation.slug}`}
                      target="_blank"
                      className="rounded-lg border border-[#d9b9bd] px-4 py-2 text-sm font-semibold text-[#98636b] hover:bg-[#fff7f8]"
                    >
                      Visualizar
                    </Link>

                    <button
                      onClick={() => copyLink(invitation.slug)}
                      className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                    >
                      Copiar link
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                    <button
                      onClick={() => togglePublished(invitation)}
                      disabled={processingId === invitation.id}
                      className="text-sm font-medium text-[#98636b] hover:underline disabled:opacity-50"
                    >
                      {processingId === invitation.id
                        ? 'Aguarde...'
                        : invitation.is_published
                          ? 'Despublicar'
                          : 'Publicar'}
                    </button>

                    <button
                      onClick={() => deleteInvitation(invitation)}
                      disabled={processingId === invitation.id}
                      className="text-sm font-medium text-red-600 hover:underline disabled:opacity-50"
                    >
                      Excluir
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        
      
{/* FINANCEIRO */}
<section
  id="financeiro"
  className="mb-8 scroll-mt-6 rounded-2xl border border-[#f1dfe1] bg-white p-6"
>
  <h2 className="text-xl font-bold text-[#493b3b]">
    Financeiro
  </h2>

  <p className="mt-2 text-sm text-gray-500">
    Consulte seus planos, pagamentos, comprovantes e assinatura.
  </p>

  <Link
    href="/cliente/financeiro"
    className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#bd8290] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#a96f7d]"
  >
    Acessar meu financeiro
  </Link>
</section>


{/* MINHA CONTA */}
<section
  id="minha-conta"
  className="mb-8 scroll-mt-6 rounded-2xl border border-[#f1dfe1] bg-white p-6"
>
  <h2 className="text-xl font-bold text-[#493b3b]">
    Minha conta
  </h2>

  <p className="mt-2 text-sm text-gray-500">
    Aqui ficarão seus dados pessoais e configurações da conta.
  </p>

  <p className="mt-4 text-sm font-medium text-[#b47b83]">
    Área em construção.
  </p>
</section>
        {/* RODAPÉ */}
        <footer className="mt-12 border-t border-[#ead5d8] pt-5 text-center text-xs text-gray-500">
          Meu Estúdio • Gerenciamento de convites
        </footer>

      </div>
    </div>
  </main>
  )
}