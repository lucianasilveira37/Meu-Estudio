
'use client'

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import * as XLSX from 'xlsx'

type Invitation = {
  id: string
  title: string | null
  owner_id: string
}

type RSVP = {
  id: string
  guest_name: string
  companions: number
  response: string
  gift_preference: string | null
  created_at: string
}

type Gift = {
  id: string
  name: string
  image_url: string | null
}

type GiftReservation = {
  gift_id: string
  guest_name: string
}

type ReportItem = RSVP & {
  gift_name: string | null
  gift_image: string | null
}

type PrintMode = 'all' | 'confirmations' | 'gifts'

function InvitationReportContent() {
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()

  const id = params.id as string

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [invitation, setInvitation] = useState<Invitation | null>(null)
  const [reports, setReports] = useState<ReportItem[]>([])
  const [printMode, setPrintMode] = useState<PrintMode>('all')

  useEffect(() => {
    let active = true

    async function loadReport() {
      try {
        setLoading(true)
        setError('')

        const { data: authData, error: authError } =
          await supabase.auth.getUser()

        if (authError || !authData.user) {
          throw new Error(
            'Você precisa estar logado para acessar este relatório.'
          )
        }
        

        const { data: invitationData, error: invitationError } =
          await supabase
            .from('invitations')
            .select('id, title, owner_id')
            .eq('id', id)
            .maybeSingle()

        if (invitationError) throw invitationError

        if (!invitationData) {
          throw new Error('Convite não encontrado.')
        }

        if (invitationData.owner_id !== authData.user.id) {
          throw new Error(
            'Você não tem permissão para acessar este relatório.'
          )
        }

        const { data: rsvpData, error: rsvpError } =
          await supabase
            .from('invitation_rsvps')
            .select(
              'id, guest_name, companions, response, gift_preference, created_at'
            )
            .eq('invitation_id', id)
            .order('created_at', { ascending: false })

        if (rsvpError) throw rsvpError

        const { data: giftData, error: giftError } =
          await supabase
            .from('gift_registry_items')
            .select('id, name, image_url')
            .eq('invitation_id', id)

        if (giftError) throw giftError

        const { data: reservationData, error: reservationError } =
          await supabase
            .from('invitation_gift_reservations')
            .select('gift_id, guest_name')
            .eq('invitation_id', id)

        if (reservationError) throw reservationError

        const gifts = (giftData || []) as Gift[]
        const reservations = (reservationData || []) as GiftReservation[]

        const giftMap = new Map(
          gifts.map((gift) => [
            gift.id,
            {
              name: gift.name,
              image: gift.image_url,
            },
          ])
        )

        const reportsData: ReportItem[] = (
          (rsvpData || []) as RSVP[]
        ).map((rsvp) => {
          const reservation = reservations.find(
            (item) =>
              item.guest_name.trim().toLowerCase() ===
              rsvp.guest_name.trim().toLowerCase()
          )

          const gift = reservation
            ? giftMap.get(reservation.gift_id)
            : null

          return {
            ...rsvp,
            gift_name: gift?.name || null,
            gift_image: gift?.image || null,
          }
        })

        if (!active) return

        setInvitation(invitationData as Invitation)
        setReports(reportsData)
      } catch (err) {
        if (!active) return

        console.error('ERRO NO RELATÓRIO:', err)

        setError(
          err instanceof Error
            ? err.message
            : JSON.stringify(err)
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    if (id) loadReport()

    return () => {
      active = false
    }
  }, [id])

  const confirmed = reports.filter(
    (item) => item.response === 'confirmed'
  )

  const declined = reports.filter(
    (item) => item.response === 'declined'
  )

  const giftReports = reports.filter(
    (item) =>
      item.response === 'confirmed' &&
      item.gift_preference === 'list' &&
      item.gift_name
  )

  const totalCompanions = confirmed.reduce(
    (total, item) => total + (item.companions || 0),
    0
  )

  const totalPeople = confirmed.length + totalCompanions

  function formatDate(date: string) {
    return new Date(date).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  function giftLabel(preference: string | null) {
    switch (preference) {
      case 'surprise':
        return 'Presente surpresa'
      case 'pix':
        return 'PIX'
      case 'list':
        return 'Presente da lista'
      default:
        return 'Não informado'
    }
  }

  function handlePrint(mode: PrintMode) {
    setPrintMode(mode)

    window.setTimeout(() => {
      window.print()
    }, 200)
  }

  function exportExcel() {
    const workbook = XLSX.utils.book_new()

    const guestsSheet = reports.map((item) => ({
      'Nome do convidado': item.guest_name,
      'Resposta':
        item.response === 'confirmed'
          ? 'Presença confirmada'
          : 'Presença recusada',
      'Acompanhantes':
        item.response === 'confirmed' ? item.companions : 0,
      'Preferência de presente': giftLabel(item.gift_preference),
      'Presente escolhido': item.gift_name || '',
      'Data da resposta': formatDate(item.created_at),
    }))

    const confirmationsSheet = confirmed.map((item) => ({
      'Nome do convidado': item.guest_name,
      'Acompanhantes': item.companions || 0,
      'Total de pessoas': 1 + (item.companions || 0),
      'Preferência de presente': giftLabel(item.gift_preference),
      'Presente escolhido': item.gift_name || '',
      'Data da confirmação': formatDate(item.created_at),
    }))

    const giftsSheet = giftReports.map((item) => ({
      'Nome do convidado': item.guest_name,
      'Presente reservado': item.gift_name || '',
      'Data da resposta': formatDate(item.created_at),
    }))

    const guestsWorksheet = XLSX.utils.json_to_sheet(guestsSheet)
    const confirmationsWorksheet =
      XLSX.utils.json_to_sheet(confirmationsSheet)
    const giftsWorksheet = XLSX.utils.json_to_sheet(giftsSheet)

    XLSX.utils.book_append_sheet(
      workbook,
      guestsWorksheet,
      'Convidados'
    )

    XLSX.utils.book_append_sheet(
      workbook,
      confirmationsWorksheet,
      'Confirmacoes'
    )

    XLSX.utils.book_append_sheet(
      workbook,
      giftsWorksheet,
      'Presentes'
    )

    const fileName = `relatorio-${(invitation?.title || 'convite')
      .replace(/[^a-zA-Z0-9À-ÿ-_ ]/g, '')
      .trim()
      .replace(/\s+/g, '-')}.xlsx`

    XLSX.writeFile(workbook, fileName)
  }

  useEffect(() => {
    function handleAfterPrint() {
      setPrintMode('all')
    }

    window.addEventListener('afterprint', handleAfterPrint)

    return () => {
      window.removeEventListener('afterprint', handleAfterPrint)
    }
  }, [])

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <p className="text-gray-500">Carregando relatório...</p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-sm p-8 max-w-md w-full text-center">
          <h1 className="text-xl font-bold text-gray-800 mb-3">
            Não foi possível abrir o relatório
          </h1>

          <p className="text-gray-500 mb-6">{error}</p>

          <button
            onClick={() => router.back()}
            className="bg-gray-900 text-white px-6 py-3 rounded-xl"
          >
            Voltar
          </button>
        </div>
      </main>
    )
  }

  return (
    <main
      className={`report-page min-h-screen bg-gray-50 p-4 md:p-8 print-mode-${printMode}`}
    >
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 15mm;
          }

          body {
            background: white !important;
          }

          .report-page {
            background: white !important;
            padding: 0 !important;
            min-height: auto !important;
          }

          .no-print {
            display: none !important;
          }

          .print-mode-confirmations [data-print-section='gifts'],
          .print-mode-confirmations [data-print-section='guests'] {
            display: block !important;
          }

          .print-mode-confirmations .print-declined {
            display: none !important;
          }

          .print-mode-gifts [data-print-section='summary'],
          .print-mode-gifts [data-print-section='guests'] {
            display: none !important;
          }

          .print-mode-gifts [data-print-section='gifts'] {
            display: block !important;
          }

          .print-mode-all [data-print-section='gifts'] {
            display: none !important;
          }

          .print-mode-all [data-print-section='summary'],
          .print-mode-all [data-print-section='guests'] {
            display: block !important;
          }

          .print-card {
            break-inside: avoid;
            page-break-inside: avoid;
            box-shadow: none !important;
            border: 1px solid #ddd !important;
          }

          .print-table {
            width: 100%;
            border-collapse: collapse;
          }

          .print-table th,
          .print-table td {
            border: 1px solid #ccc;
            padding: 8px;
            text-align: left;
            font-size: 11px;
          }

          .print-table th {
            background: #f3f4f6 !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }

          img {
            max-width: 100%;
          }
        }
      `}</style>

      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-sm text-gray-500 mb-1">
              Relatório do convite
            </p>

            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              {invitation?.title || 'Relatório de confirmações'}
            </h1>

            <p className="text-gray-500 mt-2">
              Acompanhe as respostas dos seus convidados.
            </p>
          </div>

          <button
            onClick={() => router.back()}
            className="no-print px-5 py-3 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
          >
            Voltar ao convite
          </button>
        </div>

        {/* Opções de impressão e Excel */}
        <section className="no-print bg-white rounded-2xl shadow-sm p-5 mb-8">
          <h2 className="text-lg font-bold text-gray-900 mb-4">
            Imprimir e exportar relatório
          </h2>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => handlePrint('all')}
              className="rounded-xl bg-gray-900 text-white px-5 py-3 font-semibold hover:bg-gray-700"
            >
              🖨️ Imprimir relatório completo
            </button>

            <button
              onClick={() => handlePrint('confirmations')}
              className="rounded-xl bg-green-600 text-white px-5 py-3 font-semibold hover:bg-green-700"
            >
              📋 Imprimir confirmações
            </button>

            <button
              onClick={() => handlePrint('gifts')}
              className="rounded-xl bg-purple-600 text-white px-5 py-3 font-semibold hover:bg-purple-700"
            >
              🎁 Imprimir reservas de presentes
            </button>

            <button
              onClick={exportExcel}
              className="rounded-xl bg-blue-600 text-white px-5 py-3 font-semibold hover:bg-blue-700"
            >
              📊 Exportar para Excel
            </button>
          </div>

          <p className="text-xs text-gray-500 mt-3">
            Para salvar em PDF, escolha a opção “Salvar como PDF”
            na janela que abrir depois de clicar em imprimir.
          </p>
        </section>

        {/* Resumo */}
        <section
          data-print-section="summary"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
        >
          <div className="print-card bg-white rounded-2xl p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Total de respostas
            </p>
            <p className="text-3xl font-bold text-gray-900 mt-2">
              {reports.length}
            </p>
          </div>

          <div className="print-card bg-white rounded-2xl p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Confirmados
            </p>
            <p className="text-3xl font-bold text-green-600 mt-2">
              {confirmed.length}
            </p>
          </div>

          <div className="print-card bg-white rounded-2xl p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Recusaram
            </p>
            <p className="text-3xl font-bold text-red-500 mt-2">
              {declined.length}
            </p>
          </div>

          <div className="print-card bg-white rounded-2xl p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Pessoas confirmadas
            </p>
            <p className="text-3xl font-bold text-blue-600 mt-2">
              {totalPeople}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Incluindo {totalCompanions} acompanhantes
            </p>
          </div>
        </section>

        {/* Lista de convidados */}
        <section
          data-print-section="guests"
          className="bg-white rounded-2xl shadow-sm overflow-hidden"
        >
          <div className="p-5 md:p-6 border-b border-gray-100">
            <h2 className="text-xl font-bold text-gray-900">
              Lista de convidados
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Todas as respostas recebidas pelo convite.
            </p>
          </div>

          {reports.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-gray-500">
                Ainda não existem respostas para este convite.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {reports.map((item) => (
                <div
                  key={item.id}
                  className={`print-card p-5 md:p-6 flex flex-col gap-4 ${
                    item.response !== 'confirmed'
                      ? 'print-declined'
                      : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-gray-900 text-lg">
                        {item.guest_name}
                      </h3>

                      <p className="text-sm text-gray-400 mt-1">
                        Respondeu em {formatDate(item.created_at)}
                      </p>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        item.response === 'confirmed'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {item.response === 'confirmed'
                        ? 'Presença confirmada'
                        : 'Presença recusada'}
                    </span>
                  </div>

                  {item.response === 'confirmed' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="bg-gray-50 rounded-xl p-4">
                        <p className="text-xs text-gray-500">
                          Acompanhantes
                        </p>

                        <p className="font-semibold text-gray-800 mt-1">
                          {item.companions}
                        </p>
                      </div>

                      <div className="bg-gray-50 rounded-xl p-4">
                        <p className="text-xs text-gray-500">
                          Preferência de presente
                        </p>

                        <p className="font-semibold text-gray-800 mt-1">
                          {giftLabel(item.gift_preference)}
                        </p>
                      </div>
                    </div>
                  )}

                  {item.response === 'confirmed' &&
                    item.gift_preference === 'list' && (
                      <div className="border border-gray-100 rounded-xl p-4 flex items-center gap-4">
                        {item.gift_image ? (
                          <img
                            src={item.gift_image}
                            alt={item.gift_name || 'Presente'}
                            className="w-16 h-16 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center text-2xl">
                            🎁
                          </div>
                        )}

                        <div>
                          <p className="text-xs text-gray-500">
                            Presente escolhido
                          </p>

                          <p className="font-semibold text-gray-800 mt-1">
                            {item.gift_name || 'Presente não identificado'}
                          </p>
                        </div>
                      </div>
                    )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Reservas de presentes - impressão separada */}
        <section
          data-print-section="gifts"
          className="bg-white rounded-2xl shadow-sm overflow-hidden mt-8"
        >
          <div className="p-5 md:p-6 border-b border-gray-100">
            <h2 className="text-xl font-bold text-gray-900">
              Reservas de presentes
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Presentes da lista escolhidos pelos convidados.
            </p>
          </div>

          {giftReports.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-gray-500">
                Nenhum presente da lista foi reservado até o momento.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto p-5">
              <table className="print-table w-full text-sm">
                <thead>
                  <tr>
                    <th>Convidado</th>
                    <th>Presente reservado</th>
                    <th>Data da resposta</th>
                  </tr>
                </thead>

                <tbody>
                  {giftReports.map((item) => (
                    <tr key={item.id}>
                      <td>{item.guest_name}</td>
                      <td>{item.gift_name}</td>
                      <td>{formatDate(item.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="text-xs text-gray-400 text-center mt-6">
          Relatório atualizado com as respostas registradas no convite.
        </p>
      </div>
    </main>
  )
}
export default function InvitationReportPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-center text-gray-500">
          Carregando relatório...
        </div>
      }
    >
      <InvitationReportContent />
    </Suspense>
  );
}
