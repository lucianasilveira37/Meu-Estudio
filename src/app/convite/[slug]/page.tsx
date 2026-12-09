
'use client'

import { useParams } from 'next/navigation'
import QRCode from 'qrcode'
import { createClient } from '@/lib/supabase'
import { gerarPayloadPix, type PixKeyType } from '@/lib/pix'
import { Suspense, useEffect, useMemo, useState } from 'react'

type Decoration = {
  id: number
  symbol: string
  x: number
  y: number
  size: number
  rotation?: number
}

type CanvasPosition = {
  x: number
  y: number
  size: number
  rotation: number
  hidden?: boolean
}

type ExtraText = {
  id: number
  text: string
  x: number
  y: number
  size: number
  rotation: number
}

type GiftSuggestion = {
  id: string
  category: string
  detail: string
}

type GiftRegistryItem = {
  id: string
  invitation_id: string
  name: string
  image_url: string | null
  store_name: string | null
  store_url: string | null
  display_order: number
  is_active: boolean
}



type PublicProject = {
  id?: string
  name: string
  category?: string
  symbol?: string
  date?: string
  time?: string
  location?: string
  address?: string
  mapsUrl?: string
  giftSuggestions?: GiftSuggestion[]
  message?: string
  hostWhatsapp?: string
  allowCompanions?: boolean
  maxCompanions?: number
  backgroundColor?: string
  textColor?: string
  titleSize?: string
  fontStyle?: string
  backgroundImage?: string
  backgroundImageWidth?: number
  backgroundImageHeight?: number
  frameImage?: string
frameAssetPath?: string
  decorations?: Decoration[]
  layout?: Record<string, CanvasPosition>
  extraTexts?: ExtraText[]
  pixKeyType?: string
  pixKey?: string
  pixBeneficiary?: string
  pixCity?: string
  pixApproved?: boolean
}

type GiftPreference = 'surprise' | 'pix' | 'list'

const defaultPositions: Record<string, CanvasPosition> = {
  symbol: { x: 50, y: 13, size: 48, rotation: 0 },
  eyebrow: { x: 50, y: 29, size: 12, rotation: 0 },
  title: { x: 50, y: 41, size: 27, rotation: 0 },
  message: { x: 50, y: 53, size: 16, rotation: 0 },
  date: { x: 50, y: 65, size: 15, rotation: 0 },
  time: { x: 50, y: 74, size: 15, rotation: 0 },
  location: { x: 50, y: 83, size: 15, rotation: 0 },
  address: { x: 50, y: 90, size: 12, rotation: 0 },
  maps: { x: 50, y: 96, size: 12, rotation: 0 },
}

export default function PublicInvitationPage() {
  return (
    <Suspense
      fallback={
        <main style={styles.center}>
          Carregando convite...
        </main>
      }
    >
      <PublicInvitationContent />
    </Suspense>
  )
}

function PublicInvitationContent() {
  const params = useParams<{ slug: string }>()
  const slug = params.slug

  const supabase = useMemo(() => createClient(), [])

  const [project, setProject] = useState<PublicProject | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const [guestName, setGuestName] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [companions, setCompanions] = useState(0)

  const [sending, setSending] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [confirmationMessage, setConfirmationMessage] = useState('')
  const [confirmationError, setConfirmationError] = useState('')

  const [pixQrCode, setPixQrCode] = useState('')
  const [pixPayload, setPixPayload] = useState('')
  const [pixError, setPixError] = useState('')
  const [pixCopied, setPixCopied] = useState(false)

  const [invitationId, setInvitationId] = useState<string | null>(null)
  const [registryItems, setRegistryItems] = useState<GiftRegistryItem[]>([])
  const [reservedGiftIds, setReservedGiftIds] = useState<string[]>([])

  const [selectedGiftId, setSelectedGiftId] = useState<string | null>(null)
  const [giftPreference, setGiftPreference] =
    useState<GiftPreference>('surprise')

 const pixAvailable = Boolean(
  project?.pixKey &&
  project.pixBeneficiary &&
  project.pixCity
)

  const availableGifts = registryItems.filter(
    (gift) => !reservedGiftIds.includes(gift.id)
  )

  // Carrega o convite publicado, presentes e reservas.
  useEffect(() => {
    let active = true

    async function loadInvitation() {
      setLoading(true)
      setNotFound(false)
      setRegistryItems([])
      setReservedGiftIds([])

      const { data, error } = await supabase
        .from('invitations')
        .select('id, public_content, is_published')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle()

      if (!active) return

      if (error || !data?.public_content) {
        console.error('Erro ao carregar convite:', error)
        setNotFound(true)
        setProject(null)
        setInvitationId(null)
        setLoading(false)
        return
      }

      setInvitationId(data.id)

const content = data.public_content as PublicProject

console.log('DIAGNÓSTICO DO PIX:', {
  pixApproved: content.pixApproved,
  pixKeyType: content.pixKeyType,
  temChave: Boolean(content.pixKey),
  temBeneficiario: Boolean(content.pixBeneficiary),
  temCidade: Boolean(content.pixCity),
})

setProject(content)

      const { data: gifts, error: giftsError } = await supabase
        .from('gift_registry_items')
        .select(
          'id, invitation_id, name, image_url, store_name, store_url, display_order, is_active'
        )
        .eq('invitation_id', data.id)
        .eq('is_active', true)
        .order('display_order', { ascending: true })

      if (!active) return

      if (giftsError) {
        console.error('Erro ao carregar lista de presentes:', giftsError)
        setRegistryItems([])
      } else {
        setRegistryItems(gifts || [])
      }

      const { data: reservedData, error: reservedError } = await supabase
        .rpc('get_reserved_gift_ids', {
          p_invitation_id: data.id,
        })

      if (!active) return

      if (reservedError) {
        console.error('Erro ao carregar presentes reservados:', reservedError)
      } else {
        setReservedGiftIds(
          (reservedData || []).map(
            (item: { gift_id: string }) => item.gift_id
          )
        )
      }

      setNotFound(false)
      setLoading(false)
    }

    if (slug) {
      void loadInvitation()
    }

    return () => {
      active = false
    }
  }, [slug, supabase])

 
// Gera o QR Code e o código PIX.
useEffect(() => {
  let active = true

  async function generatePix() {
    setPixQrCode('')
    setPixPayload('')
    setPixError('')
    setPixCopied(false)

    if (
      !project?.pixKey ||
      !project.pixBeneficiary ||
      !project.pixCity ||
      !project.pixKeyType
    ) {
      return
    }

    try {
      const payload = gerarPayloadPix({
        tipo: project.pixKeyType as PixKeyType,
        chave: project.pixKey,
        beneficiario: project.pixBeneficiary,
        cidade: project.pixCity,
      })

      if (!active) return

      // Disponibiliza o código mesmo se houver falha no QR Code.
      setPixPayload(payload)

      const image = await QRCode.toDataURL(payload, {
        width: 300,
        margin: 2,
        errorCorrectionLevel: 'M',
      })

      if (active) {
        setPixQrCode(image)
      }
    } catch (error) {
      if (active) {
        setPixError(
          error instanceof Error
            ? error.message
            : 'Não foi possível gerar o PIX.'
        )
      }
    }
  }

  void generatePix()

  return () => {
    active = false
  }
}, [project])


  // Copia o código PIX.
  async function copyPixCode() {
    if (!pixPayload) return

    try {
      await navigator.clipboard.writeText(pixPayload)
      setPixCopied(true)
    } catch {
      setPixError(
        'Não foi possível copiar automaticamente. Selecione e copie o código manualmente.'
      )
    }
  }

  // Registra RSVP e, se houver, reserva o presente na mesma operação.
  async function sendConfirmation(
    answer: 'attending' | 'not_attending'
  ) {
    if (!project || !invitationId || sending) return

    setConfirmationError('')
    setConfirmationMessage('')

    if (!guestName.trim()) {
      setConfirmationError('Digite seu nome para confirmar.')
      return
    }

    const typedPhone = guestPhone.replace(/\D/g, '')
    let normalizedPhone = typedPhone

    if (typedPhone.length === 10 || typedPhone.length === 11) {
      normalizedPhone = `55${typedPhone}`
    } else if (
      typedPhone.length === 12 ||
      typedPhone.length === 13
    ) {
      if (!typedPhone.startsWith('55')) {
        setConfirmationError('Informe um telefone válido com DDD.')
        return
      }
    } else {
      setConfirmationError('Informe um celular válido com DDD.')
      return
    }

    const allowedCompanions = project.allowCompanions
      ? Math.max(0, Math.min(20, project.maxCompanions ?? 0))
      : 0

    const numberOfCompanions =
      answer === 'attending' && project.allowCompanions
        ? companions
        : 0

    if (
      numberOfCompanions < 0 ||
      numberOfCompanions > allowedCompanions
    ) {
      setConfirmationError(
        'A quantidade de acompanhantes ultrapassa o limite permitido.'
      )
      return
    }

    // Valida a opção de presente antes de abrir o WhatsApp.
    if (answer === 'attending') {
      if (!giftPreference) {
        setConfirmationError('Escolha uma opção de presente.')
        return
      }

      if (giftPreference === 'pix' && !pixAvailable) {
        setConfirmationError(
          'A opção de presente PIX não está disponível neste convite.'
        )
        return
      }

      if (giftPreference === 'list') {
        if (!selectedGiftId) {
          setConfirmationError('Selecione um presente da lista.')
          return
        }

        if (reservedGiftIds.includes(selectedGiftId)) {
          setConfirmationError(
            'Este presente já foi escolhido. Selecione outro.'
          )
          return
        }
      }
    }

    // Prepara o WhatsApp do anfitrião.
    const hostPhone = (project.hostWhatsapp || '').replace(/\D/g, '')
    let normalizedHostPhone = hostPhone

    if (hostPhone.length === 10 || hostPhone.length === 11) {
      normalizedHostPhone = `55${hostPhone}`
    }

    const validHostPhone =
      normalizedHostPhone.startsWith('55') &&
      (normalizedHostPhone.length === 12 ||
        normalizedHostPhone.length === 13)

    // Abre uma aba durante o clique para evitar bloqueio do navegador.
    let whatsappWindow: Window | null = null

    if (validHostPhone) {
      whatsappWindow = window.open('about:blank', '_blank')
    }

    setSending(true)

    try {
      const { error } = await supabase.rpc(
        'submit_invitation_rsvp',
        {
          p_invitation_id: invitationId,
          p_guest_name: guestName.trim(),
          p_phone: guestPhone.trim(),
          p_phone_normalized: normalizedPhone,
          p_companions: numberOfCompanions,
          p_response:
            answer === 'attending' ? 'confirmed' : 'declined',
          p_gift_preference:
            answer === 'attending' ? giftPreference : null,
          p_gift_id:
            answer === 'attending' && giftPreference === 'list'
              ? selectedGiftId
              : null,
        }
      )

      if (error) {
        console.error('Erro ao registrar confirmação:', error)

        whatsappWindow?.close()

        if (error.code === '23505') {
          setConfirmationError(
            'Este número de celular já foi utilizado para responder a este convite. Cada telefone pode enviar apenas uma resposta.'
          )
        } else if (
          error.message?.includes('PRESENTE_INDISPONIVEL')
        ) {
          setConfirmationError(
            'Este presente acabou de ser escolhido por outra pessoa. Selecione outro.'
          )

          if (selectedGiftId) {
            setReservedGiftIds((current) =>
              current.includes(selectedGiftId)
                ? current
                : [...current, selectedGiftId]
            )
          }
        } else {
          setConfirmationError(
            `Não foi possível registrar sua resposta: ${error.message}`
          )
        }

        return
      }

      // Atualiza a lista visualmente depois da reserva bem-sucedida.
      if (
        answer === 'attending' &&
        giftPreference === 'list' &&
        selectedGiftId
      ) {
        setReservedGiftIds((current) =>
          current.includes(selectedGiftId)
            ? current
            : [...current, selectedGiftId]
        )
      }

      const responseText =
        answer === 'attending'
          ? 'CONFIRMOU PRESENÇA'
          : 'NÃO PODERÁ COMPARECER'

      let giftDescription = ''

      if (answer === 'attending') {
        if (giftPreference === 'surprise') {
          giftDescription = 'Presente surpresa'
        } else if (giftPreference === 'pix') {
          giftDescription = 'Presente pelo PIX'
        } else if (giftPreference === 'list') {
          const selectedGift = registryItems.find(
            (gift) => gift.id === selectedGiftId
          )

          giftDescription = selectedGift
            ? `Presente da lista: ${selectedGift.name}`
            : 'Presente escolhido da lista'
        }
      }

      const whatsappMessage = [
        '💜 *Nova resposta ao convite!*',
        '',
        `🎉 *Evento:* ${project.name}`,
        `👤 *Convidado:* ${guestName.trim()}`,
        `📱 *Celular:* ${guestPhone.trim()}`,
        `📋 *Resposta:* ${responseText}`,
        `👥 *Acompanhantes:* ${numberOfCompanions}`,
        ...(giftDescription
          ? [`🎁 *Presente:* ${giftDescription}`]
          : []),
        '',
        'Mensagem enviada pelo Meu Estúdio.',
      ].join('\n')

      if (validHostPhone) {
        const whatsappUrl =
          `https://wa.me/${normalizedHostPhone}?text=${encodeURIComponent(whatsappMessage)}`

        if (whatsappWindow) {
          whatsappWindow.location.href = whatsappUrl
        } else {
          window.location.href = whatsappUrl
        }

        setConfirmationMessage(
          answer === 'attending'
            ? 'Sua presença foi confirmada! O WhatsApp do anfitrião foi aberto com sua confirmação. 💜'
            : 'Sua resposta foi registrada! O WhatsApp do anfitrião foi aberto para avisar que você não poderá comparecer. 💜'
        )
      } else {
        setConfirmationMessage(
          'Sua resposta foi registrada, mas o número do WhatsApp do anfitrião está ausente ou inválido.'
        )
      }

      setConfirmed(true)
      setGuestName('')
      setGuestPhone('')
      setCompanions(0)
      setSelectedGiftId(null)
      setGiftPreference('surprise')
    } catch (error) {
      console.error('Erro inesperado ao registrar confirmação:', error)

      whatsappWindow?.close()

      setConfirmationError(
        'Ocorreu um erro ao enviar sua resposta. Tente novamente.'
      )
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <main style={styles.center}>
        Carregando convite...
      </main>
    )
  }

  if (notFound || !project) {
    return (
      <main style={styles.center}>
        <h1>Convite não encontrado</h1>
        <p>Este convite não existe ou ainda não foi publicado.</p>
      </main>
    )
  }

  const maxCompanions = project.allowCompanions
    ? Math.max(0, Math.min(20, project.maxCompanions ?? 0))
    : 0

  const mapsLink =
    project.mapsUrl ||
    (project.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(project.address)}`
      : '')

  const canvasItems: [string, string, number][] = [
    ['symbol', project.symbol || '', 48],
    ['eyebrow', 'VOCÊ É NOSSO CONVIDADO', 12],
    [
      'title',
      project.name || '',
      Number.parseInt(project.titleSize || '27', 10) || 27,
    ],
    ['message', project.message || '', 16],
    [
      'date',
      project.date
        ? `📅 ${new Date(`${project.date}T12:00:00`).toLocaleDateString('pt-BR')}`
        : '',
      15,
    ],
    ['time', project.time ? `🕒 ${project.time}` : '', 15],
    ['location', project.location ? `📍 ${project.location}` : '', 15],
    ['address', project.address ? ` ${project.address}` : '', 12],
    ['maps', mapsLink ? 'Ver localização no Google Maps ↗' : '', 12],
  ]

  return (
    <main style={styles.page}>
      <article style={styles.card}>
        {/* IMAGEM E COMPOSIÇÃO DO CONVITE */}
        <div
          style={{
            ...styles.canvas,
            backgroundColor: project.backgroundColor || '#f9e9f1',
            backgroundImage: project.backgroundImage
              ? `url("${project.backgroundImage}")`
              : undefined,
            aspectRatio:
              project.backgroundImageWidth &&
              project.backgroundImageHeight
                ? `${project.backgroundImageWidth} / ${project.backgroundImageHeight}`
                : '3 / 4',
          }}
        >
{/* MOLDURA DO CONVITE */}
{project.frameImage && (
  <img
    src={project.frameImage}
    alt="Moldura do convite"
    draggable={false}
    style={{
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'fill',
      pointerEvents: 'none',
      zIndex: 0,
    }}
  />
)}

          {canvasItems.map(([id, value, defaultSize]) => {
            {project.frameImage && (
  <img
    src={project.frameImage}
    alt="Moldura do convite"
    draggable={false}
    style={{
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      objectFit: 'fill',
      pointerEvents: 'none',
      zIndex: 0,
    }}
  />
)}
            const position =
              project.layout?.[id] || defaultPositions[id]

            if (!value || position?.hidden) return null

            const isMaps = id === 'maps'

            const content = isMaps ? (
              <a
                href={mapsLink}
                target="_blank"
                rel="noreferrer"
                style={{
                  color: 'inherit',
                  textDecoration: 'underline',
                  fontWeight: 700,
                }}
              >
                {value}
              </a>
            ) : (
              value
            )

            return (
              <div
                key={id}
                style={{
                  position: 'absolute',
                  left: `${position?.x ?? 50}%`,
                  top: `${position?.y ?? 50}%`,
                  transform: `translate(-50%, -50%) rotate(${position?.rotation ?? 0}deg)`,
                  fontFamily: project.fontStyle || 'Georgia',
                  fontSize: `${position?.size || defaultSize}px`,
                  fontWeight: [
                    'title',
                    'date',
                    'time',
                    'location',
                  ].includes(id)
                    ? 600
                    : 400,
                  color: project.textColor || '#8064a9',
                  textAlign: 'center',
                  maxWidth: '90%',
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                  padding: 5,
                  lineHeight: 1.25,
                }}
              >
                {content}
              </div>
            )
          })}

          {/* TEXTOS ADICIONAIS */}
          {(project.extraTexts || []).map((item) => (
            <div
              key={item.id}
              style={{
                position: 'absolute',
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
                fontSize: item.size,
                color: project.textColor || '#8064a9',
                maxWidth: '90%',
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                textAlign: 'center',
              }}
            >
              {item.text}
            </div>
          ))}

          {/* DECORAÇÕES */}
          {(project.decorations || []).map((item) => (
            <div
              key={item.id}
              style={{
                position: 'absolute',
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: `translate(-50%, -50%) rotate(${item.rotation || 0}deg)`,
                fontSize: item.size,
                lineHeight: 1,
              }}
            >
              {item.symbol}
            </div>
          ))}
        </div>

        {/* SUGESTÕES DE PRESENTES */}
        {(project.giftSuggestions || []).length > 0 && (
          <section
            style={styles.giftsSection}
            aria-labelledby="gift-suggestions-title"
          >
            <div style={styles.giftsHeading}>
              <span aria-hidden="true" style={styles.giftEmoji}>
                🎁
              </span>

              <div>
                <h2
                  id="gift-suggestions-title"
                  style={styles.sectionTitle}
                >
                  Sugestões de presentes
                </h2>

                <p style={styles.giftsIntro}>
                  Se desejar presentear, estas são algumas sugestões:
                </p>
              </div>
            </div>

            <div style={styles.giftList}>
              {(project.giftSuggestions || []).map((gift) => (
                <div key={gift.id} style={styles.giftItem}>
                  <span aria-hidden="true" style={styles.giftItemIcon}>
                    🎀
                  </span>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong style={styles.giftName}>
                      {gift.category}
                    </strong>

                    <span style={styles.giftNoLink}>
                      {gift.detail}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* LISTA DE PRESENTES CADASTRADA PELO ANFITRIÃO */}
        {registryItems.length > 0 && (
          <section style={styles.giftsSection}>
            <div style={styles.giftsHeading}>
              <span style={styles.giftEmoji}>🎁</span>

              <div>
                <h2 style={styles.sectionTitle}>
                  Lista de Presentes
                </h2>

                <p style={styles.giftsIntro}>
                  Escolha um presente na confirmação de presença.
                  Os presentes já escolhidos ficam indisponíveis.
                </p>
              </div>
            </div>

            <div style={styles.giftList}>
             
{registryItems.map((gift) => {
  const reservado = reservedGiftIds.includes(gift.id)
  const selecionado = selectedGiftId === gift.id

  return (
    <div
      key={gift.id}
      style={{
        ...styles.giftItem,
        border: selecionado
          ? '2px solid #8064a9'
          : '1px solid #eee4f4',
        background: selecionado ? '#f5effb' : '#fff',
      }}
    >
      {gift.image_url && (
        <img
          src={gift.image_url}
          alt={gift.name}
          style={styles.giftImage}
        />
      )}

      <div style={{ minWidth: 0, flex: 1 }}>
        <strong style={styles.giftName}>
          {gift.name}
        </strong>

        {gift.store_name && (
          <span style={styles.giftNoLink}>
            Loja: {gift.store_name}
          </span>
        )}

        {gift.store_url && (
          <a
            href={gift.store_url}
            target="_blank"
            rel="noopener noreferrer"
            style={styles.link}
          >
            Ver presente na loja ↗
          </a>
        )}

        <span
          style={{
            display: 'block',
            marginTop: 7,
            marginBottom: 9,
            fontSize: 12,
            color: reservado ? '#b42318' : '#27834b',
            fontWeight: 700,
          }}
        >
          {reservado
            ? 'Já escolhido'
            : selecionado
              ? 'Presente selecionado'
              : 'Disponível'}
        </span>

        <button
          type="button"
          disabled={reservado}
          onClick={() => {
            setSelectedGiftId(gift.id)
            setGiftPreference('list')
            setConfirmationError('')
          }}
          style={{
            ...styles.giftSelectButton,
            background: selecionado ? '#5e427f' : '#8064a9',
            opacity: reservado ? 0.5 : 1,
            cursor: reservado ? 'not-allowed' : 'pointer',
          }}
        >
          {reservado
            ? 'Indisponível'
            : selecionado
              ? '✓ Presente escolhido'
              : 'Escolher este presente'}
        </button>
      </div>
    </div>
  )
})}

            </div>
          </section>
        )}

      {/* PIX DO ANFITRIÃO: SOMENTE QUANDO APROVADO */}
{pixAvailable && (
  <section
    style={styles.pixSection}
    aria-labelledby="pix-title"
  >
    <div style={styles.pixHeading}>
      <span aria-hidden="true" style={styles.pixEmoji}>
        💜
      </span>

      <div>
        <h2 id="pix-title" style={styles.sectionTitle}>
          Presenteie pelo PIX
        </h2>

        <p style={styles.giftsIntro}>
          Se desejar, seus convidados poderão enviar um presente diretamente pelo PIX.
        </p>
      </div>
    </div>

    
<div style={styles.pixContent}>
  <h3 style={styles.pixLabel}>
    QR Code do PIX
  </h3>

  <p style={styles.giftsIntro}>
    Faça a leitura do código pelo aplicativo do banco.
  </p>

  {pixQrCode ? (
    <img
      src={pixQrCode}
      alt="QR Code PIX"
      style={styles.qrImage}
    />
  ) : (
    <p style={styles.giftsIntro}>
      {pixError || 'Preparando o QR Code PIX...'}
    </p>
  )}

  <label
    htmlFor="pix-copy-code"
    style={styles.pixLabel}
  >
    Código PIX copia e cola
  </label>

  <textarea
    id="pix-copy-code"
    readOnly
    value={pixPayload}
    placeholder="Preparando código PIX..."
    style={styles.pixTextarea}
  />

  <button
    type="button"
    onClick={copyPixCode}
    disabled={!pixPayload}
    style={{
      ...styles.pixCopyButton,
      opacity: pixPayload ? 1 : 0.5,
    }}
  >
    {pixCopied
      ? 'Código copiado!'
      : '📋 Copiar código PIX'}
  </button>

  {pixError && (
    <p role="alert" style={styles.pixError}>
      {pixError}
    </p>
  )}
</div>

  </section>
)}

        {/* CONFIRMAÇÃO DE PRESENÇA */}
        <section style={styles.rsvp}>
          <h2 style={styles.sectionTitle}>
            Confirme sua presença
          </h2>

          <p>
            Informe seus dados e escolha uma das opções abaixo.
            Sua resposta será registrada diretamente no Meu Estúdio.
          </p>

          {confirmed ? (
            <div style={styles.successMessage}>
              <h3>Resposta registrada! 💜</h3>
              <p>{confirmationMessage}</p>
            </div>
          ) : (
            <form
              style={styles.form}
              onSubmit={(event) => event.preventDefault()}
            >
              <label htmlFor="guest-name">
                Seu nome
              </label>

              <input
                id="guest-name"
                type="text"
                required
                maxLength={120}
                value={guestName}
                onChange={(event) => {
                  setGuestName(event.target.value)
                  setConfirmationError('')
                }}
                placeholder="Digite seu nome completo"
                style={styles.input}
              />

              <label htmlFor="guest-phone">
                Número de celular com DDD
              </label>

              <input
                id="guest-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                maxLength={20}
                value={guestPhone}
                onChange={(event) => {
                  setGuestPhone(event.target.value)
                  setConfirmationError('')
                }}
                placeholder="(88) 99999-9999"
                style={styles.input}
              />

              <small style={styles.companionsInfo}>
                Cada número de celular pode responder uma única vez a este convite.
              </small>

              {/* ACOMPANHANTES */}
              {project.allowCompanions && maxCompanions > 0 ? (
                <>
                  <label htmlFor="companions">
                    Quantidade de acompanhantes
                  </label>

                  <input
                    id="companions"
                    type="number"
                    min="0"
                    max={maxCompanions}
                    value={companions}
                    onChange={(event) => {
                      const value = Number(event.target.value) || 0

                      setCompanions(
                        Math.max(0, Math.min(maxCompanions, value))
                      )
                    }}
                    style={styles.input}
                  />

                  <small style={styles.companionsInfo}>
                    Você poderá levar até {maxCompanions} acompanhante(s).
                  </small>
                </>
              ) : (
                <p style={styles.companionsInfo}>
                  Este convite não permite acompanhantes.
                </p>
              )}

              {/* ESCOLHA DO PRESENTE */}
              <div style={styles.giftChoiceSection}>
                <strong style={styles.giftChoiceTitle}>
                  Como deseja presentear?
                </strong>

                <label style={styles.giftChoice}>
                  <input
                    type="radio"
                    name="giftPreference"
                    value="surprise"
                    checked={giftPreference === 'surprise'}
                    onChange={() => {
                      setGiftPreference('surprise')
                      setSelectedGiftId(null)
                      setConfirmationError('')
                    }}
                  />
                  <span>
                    🎁 Presente surpresa
                  </span>
                </label>

                {pixAvailable && (
                  <label style={styles.giftChoice}>
                    <input
                      type="radio"
                      name="giftPreference"
                      value="pix"
                      checked={giftPreference === 'pix'}
                      onChange={() => {
                        setGiftPreference('pix')
                        setSelectedGiftId(null)
                        setConfirmationError('')
                      }}
                    />
                    <span>
                      💜 Presente PIX
                    </span>
                  </label>
                )}

                {availableGifts.length > 0 && (
                  <label style={styles.giftChoice}>
                    <input
                      type="radio"
                      name="giftPreference"
                      value="list"
                      checked={giftPreference === 'list'}
                      onChange={() => {
                        setGiftPreference('list')
                        setConfirmationError('')
                      }}
                    />
                    <span>
                      🛍️ Um presente da lista
                    </span>
                  </label>
                )}

                {giftPreference === 'list' && (
                  <div style={styles.giftSelectContainer}>
                    <label htmlFor="selected-gift">
                      Selecione o presente:
                    </label>

                    <select
                      id="selected-gift"
                      value={selectedGiftId || ''}
                      onChange={(event) => {
                        setSelectedGiftId(event.target.value || null)
                        setConfirmationError('')
                      }}
                      style={styles.input}
                    >
                      <option value="">
                        Escolha um presente
                      </option>

                      {availableGifts.map((gift) => (
                        <option key={gift.id} value={gift.id}>
                          {gift.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {registryItems.length > 0 &&
                  availableGifts.length === 0 && (
                    <small style={styles.companionsInfo}>
                      Todos os presentes da lista já foram escolhidos.
                    </small>
                  )}

                <small style={styles.companionsInfo}>
                  A escolha do presente será registrada junto com a confirmação de presença.
                </small>
              </div>

              {confirmationError && (
                <p
                  role="alert"
                  style={styles.confirmationError}
                >
                  {confirmationError}
                </p>
              )}

              <button
                type="button"
                disabled={sending}
                onClick={() => void sendConfirmation('attending')}
                style={{
                  ...styles.button,
                  opacity: sending ? 0.6 : 1,
                }}
              >
                {sending
                  ? 'Registrando...'
                  : 'Vou comparecer'}
              </button>

              <button
                type="button"
                disabled={sending}
                onClick={() => void sendConfirmation('not_attending')}
                style={{
                  ...styles.buttonSecondary,
                  opacity: sending ? 0.6 : 1,
                }}
              >
                {sending
                  ? 'Registrando...'
                  : 'Não poderei comparecer'}
              </button>
            </form>
          )}
        </section>
      </article>

      <footer style={styles.footer}>
        Convite criado com carinho no Meu Estúdio
      </footer>
    </main>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    padding: '28px 14px',
    background: '#faf7fc',
    color: '#55466a',
    fontFamily: 'Arial, sans-serif',
  },

  center: {
    minHeight: '100vh',
    display: 'grid',
    placeContent: 'center',
    textAlign: 'center',
    padding: 24,
    background: '#faf7fc',
    color: '#8064a9',
    fontFamily: 'Arial, sans-serif',
  },

  card: {
    maxWidth: 760,
    margin: '0 auto',
    background: '#fff',
    borderRadius: 22,
    overflow: 'hidden',
    boxShadow: '0 12px 40px rgba(80,50,100,.10)',
  },

  canvas: {
    position: 'relative',
    width: '100%',
    overflow: 'hidden',
    backgroundSize: '100% 100%',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    border: '1px solid #eee',
  },

  giftsSection: {
    padding: '26px clamp(20px, 6vw, 52px)',
    background: 'linear-gradient(145deg, #fff 0%, #fbf7ff 100%)',
    borderTop: '1px solid #f0e8f5',
    borderBottom: '1px solid #f0e8f5',
  },

  giftsHeading: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },

  giftEmoji: {
    display: 'grid',
    placeItems: 'center',
    width: 48,
    height: 48,
    flexShrink: 0,
    borderRadius: 15,
    background: '#f1e8f8',
    fontSize: 25,
  },

  sectionTitle: {
    color: '#8064a9',
    fontSize: 22,
    margin: '0 0 6px',
  },

  giftsIntro: {
    margin: 0,
    color: '#786b83',
    fontSize: 14,
    lineHeight: 1.5,
  },

  giftList: {
    display: 'grid',
    gap: 10,
  },

  giftItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '14px 16px',
    background: '#fff',
    border: '1px solid #eee4f4',
    borderRadius: 14,
    boxShadow: '0 3px 12px rgba(80,50,100,.04)',
  },

  giftImage: {
    width: 76,
    height: 76,
    objectFit: 'cover',
    borderRadius: 10,
    flexShrink: 0,
  },

  giftItemIcon: {
    fontSize: 21,
    flexShrink: 0,
  },

  giftName: {
    display: 'block',
    color: '#55466a',
    fontSize: 15,
    marginBottom: 5,
    overflowWrap: 'anywhere',
  },

  giftNoLink: {
    display: 'block',
    color: '#9a8aa7',
    fontSize: 12,
  },

  link: {
    color: '#8064a9',
    fontWeight: 700,
    textDecoration: 'underline',
    fontSize: 13,
  },

  pixSection: {
    padding: '26px clamp(20px, 6vw, 52px)',
    background: '#fff',
    borderBottom: '1px solid #f0e8f5',
  },

  pixHeading: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },

  pixEmoji: {
    display: 'grid',
    placeItems: 'center',
    width: 48,
    height: 48,
    flexShrink: 0,
    borderRadius: 15,
    background: '#f1e8f8',
    fontSize: 25,
  },

  pixContent: {
    display: 'grid',
    justifyItems: 'center',
    gap: 12,
    padding: 18,
    border: '1px solid #eee4f4',
    borderRadius: 16,
    background: '#fbf8fd',
  },

  qrImage: {
    display: 'block',
    width: 260,
    maxWidth: '100%',
    height: 'auto',
    padding: 10,
    background: '#fff',
    borderRadius: 12,
  },

  pixBeneficiaryBox: {
    display: 'grid',
    gap: 5,
    width: '100%',
    textAlign: 'center',
    padding: 12,
  },

  pixLabel: {
    display: 'block',
    width: '100%',
    color: '#8b7b98',
    fontSize: 12,
    fontWeight: 700,
    textAlign: 'left',
  },

  pixBeneficiary: {
    color: '#55466a',
    fontSize: 17,
    overflowWrap: 'anywhere',
    marginBottom: 8,
  },

  pixKeyText: {
    color: '#55466a',
    fontSize: 14,
    overflowWrap: 'anywhere',
  },

  pixNote: {
    margin: '8px 0 0',
    color: '#786b83',
    fontSize: 13,
    lineHeight: 1.5,
  },

  pixTextarea: {
    width: '100%',
    minHeight: 92,
    padding: 12,
    border: '1px solid #ddcfe8',
    borderRadius: 10,
    background: '#fff',
    color: '#55466a',
    fontSize: 12,
    overflowWrap: 'anywhere',
    resize: 'vertical',
  },

  pixCopyButton: {
    width: '100%',
    border: 0,
    borderRadius: 12,
    padding: 14,
    background: '#8064a9',
    color: '#fff',
    fontWeight: 700,
    cursor: 'pointer',
  },

  pixError: {
    color: '#b42318',
    fontSize: 13,
    textAlign: 'center',
    margin: 0,
  },

  pixDisclaimer: {
    color: '#8b7b98',
    fontSize: 11,
    lineHeight: 1.5,
    textAlign: 'center',
  },

  rsvp: {
    margin: '24px 20px',
    padding: 22,
    borderRadius: 16,
    background: '#f7f0fa',
  },

  form: {
    display: 'grid',
    gap: 10,
    marginTop: 16,
  },

  input: {
    width: '100%',
    padding: '12px 14px',
    border: '1px solid #ddcfe8',
    borderRadius: 10,
    background: '#fff',
    color: '#55466a',
  },

  giftChoiceSection: {
    display: 'grid',
    gap: 8,
    marginTop: 12,
    padding: 14,
    background: '#fbf8fd',
    border: '1px solid #eee4f4',
    borderRadius: 12,
  },

  giftChoiceTitle: {
    color: '#55466a',
    marginBottom: 4,
  },

  giftChoice: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    background: '#fff',
    border: '1px solid #eee4f4',
    borderRadius: 10,
    color: '#55466a',
    cursor: 'pointer',
  },

  giftSelectContainer: {
    display: 'grid',
    gap: 8,
    padding: 10,
  },

  companionsInfo: {
    color: '#8b7b98',
    fontSize: 12,
  },

  button: {
    border: 0,
    borderRadius: 12,
    padding: 14,
    marginTop: 10,
    background: '#8064a9',
    color: '#fff',
    fontWeight: 700,
    cursor: 'pointer',
  },

  buttonSecondary: {
    border: '1px solid #8064a9',
    borderRadius: 12,
    padding: 14,
    marginTop: 4,
    background: '#fff',
    color: '#8064a9',
    fontWeight: 700,
    cursor: 'pointer',
  },

  confirmationError: {
    color: '#b42318',
    background: '#fff0ef',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    margin: 0,
  },

  successMessage: {
    marginTop: 18,
    padding: 18,
    borderRadius: 12,
    background: '#edf8f0',
    color: '#216b3a',
    lineHeight: 1.6,
  },

  footer: {
    textAlign: 'center',
    padding: 22,
    color: '#9a8aa7',
    fontSize: 12,
  },
}
