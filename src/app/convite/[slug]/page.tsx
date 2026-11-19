
'use client'

import { Suspense, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import QRCode from 'qrcode'
import { supabase } from '@/lib/supabase'
import { createPixPayload } from '@/lib/pix'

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
  id: number
  name: string
  url: string
}

type PublicProject = {
  id?: number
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
  maxCompanions?: number
  backgroundColor?: string
  textColor?: string
  titleSize?: string
  fontStyle?: string
  backgroundImage?: string
  backgroundImageWidth?: number
  backgroundImageHeight?: number
  decorations?: Decoration[]
  layout?: Record<string, CanvasPosition>
  extraTexts?: ExtraText[]
  pixKeyType?: 'CPF' | 'CNPJ' | 'EMAIL' | 'PHONE' | 'EVP'
  pixKey?: string
  pixBeneficiary?: string
  pixCity?: string
  pixApproved?: boolean
}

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

  // Busca somente convites publicados
  useEffect(() => {
    let active = true

    async function loadInvitation() {
      setLoading(true)
      setNotFound(false)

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
      } else {
        setInvitationId(data.id)
        setProject(data.public_content as PublicProject)
        setNotFound(false)
      }

      setLoading(false)
    }

    if (slug) {
      void loadInvitation()
    }

    return () => {
      active = false
    }
  }, [slug])

  // Gera o QR Code PIX quando o convite possui PIX aprovado
  useEffect(() => {
    let active = true

    async function generatePix() {
      setPixQrCode('')
      setPixPayload('')
      setPixError('')
      setPixCopied(false)

      if (
        !project?.pixApproved ||
        !project.pixKey ||
        !project.pixBeneficiary ||
        !project.pixCity
      ) {
        return
      }

      try {
        const payload = createPixPayload({
          key: project.pixKey,
          name: project.pixBeneficiary,
          city: project.pixCity,
        })

        const image = await QRCode.toDataURL(payload, {
          width: 300,
          margin: 2,
          errorCorrectionLevel: 'M',
        })

        if (active) {
          setPixPayload(payload)
          setPixQrCode(image)
        }
      } catch (error) {
        if (active) {
          setPixError(
            error instanceof Error
              ? error.message
              : 'Não foi possível gerar o QR Code PIX.'
          )
        }
      }
    }

    void generatePix()

    return () => {
      active = false
    }
  }, [project])

  // Copia o código PIX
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

  
  // Registra a resposta no Supabase e abre o WhatsApp do anfitrião.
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
      typedPhone.length === 12 || typedPhone.length === 13
    ) {
      if (!typedPhone.startsWith('55')) {
        setConfirmationError('Informe um telefone válido com DDD.')
        return
      }
    } else {
      setConfirmationError('Informe um celular válido com DDD.')
      return
    }

    const numberOfCompanions =
      answer === 'attending' ? companions : 0

    const allowedCompanions = Math.max(
      0,
      Math.min(20, project.maxCompanions ?? 0)
    )

    if (
      numberOfCompanions < 0 ||
      numberOfCompanions > allowedCompanions
    ) {
      setConfirmationError(
        'A quantidade de acompanhantes ultrapassa o limite permitido.'
      )
      return
    }

    // Prepara o WhatsApp do anfitrião.
    const hostPhone = (project.hostWhatsapp || '').replace(/\D/g, '')
    let normalizedHostPhone = hostPhone

    if (
      hostPhone.length === 10 ||
      hostPhone.length === 11
    ) {
      normalizedHostPhone = `55${hostPhone}`
    }

    // Abre uma aba durante o clique do usuário para evitar bloqueio
    // do navegador após a espera da resposta do Supabase.
    let whatsappWindow: Window | null = null

    if (
      normalizedHostPhone.startsWith('55') &&
      (normalizedHostPhone.length === 12 ||
        normalizedHostPhone.length === 13)
    ) {
      whatsappWindow = window.open('about:blank', '_blank')
    }

    setSending(true)

    try {
      const { error } = await supabase
        .from('invitation_rsvps')
        .insert({
          invitation_id: invitationId,
          guest_name: guestName.trim(),
          phone: guestPhone.trim(),
          phone_normalized: normalizedPhone,
          companions: numberOfCompanions,
          response: answer === 'attending' ? 'confirmed' : 'declined',
        })

      if (error) {
        console.error('Erro ao registrar confirmação:', error)

        if (whatsappWindow) whatsappWindow.close()

        if (error.code === '23505') {
          setConfirmationError(
            'Este número de celular já foi utilizado para responder a este convite. Cada telefone pode enviar apenas uma resposta.'
          )
        } else {
          setConfirmationError(
            `Não foi possível registrar sua resposta: ${error.message}`
          )
        }

        return
      }

      const responseText =
        answer === 'attending'
          ? 'CONFIRMOU PRESENÇA'
          : 'NÃO PODERÁ COMPARECER'

      const whatsappMessage = [
        '💜 *Nova resposta ao convite!*',
        '',
        `🎉 *Evento:* ${project.name}`,
        `👤 *Convidado:* ${guestName.trim()}`,
        `📱 *Celular:* ${guestPhone.trim()}`,
        `📋 *Resposta:* ${responseText}`,
        `👥 *Acompanhantes:* ${numberOfCompanions}`,
        '',
        'Mensagem enviada pelo Meu Estúdio.',
      ].join('\n')

    const whatsappUrl =
  `https://wa.me/${normalizedHostPhone}?text=${encodeURIComponent(whatsappMessage)}`

if (whatsappWindow) {
  whatsappWindow.location.href = whatsappUrl
} else if (
  normalizedHostPhone.startsWith('55') &&
  (normalizedHostPhone.length === 12 ||
    normalizedHostPhone.length === 13)
) {
  // Alternativa quando o navegador bloqueia a nova aba.
  window.location.href = whatsappUrl
} else {
  setConfirmationMessage(
    'Sua resposta foi registrada, mas o número do WhatsApp do anfitrião está ausente ou inválido. Verifique o cadastro do convite.'
  )
}

      setConfirmed(true)

      if (whatsappWindow) {
        setConfirmationMessage(
          answer === 'attending'
            ? 'Sua presença foi confirmada com sucesso! O WhatsApp do anfitrião foi aberto com sua confirmação. 💜'
            : 'Sua resposta foi registrada! O WhatsApp do anfitrião foi aberto para avisar que você não poderá comparecer. 💜'
        )
      }

      setGuestName('')
      setGuestPhone('')
      setCompanions(0)
    } catch (error) {
      console.error('Erro inesperado ao registrar confirmação:', error)

      if (whatsappWindow) whatsappWindow.close()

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

  const maxCompanions = Math.max(
    0,
    Math.min(20, project.maxCompanions ?? 0)
  )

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
          {canvasItems.map(([id, value, defaultSize]) => {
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
                  <span
                    aria-hidden="true"
                    style={styles.giftItemIcon}
                  >
                    🎀
                  </span>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <strong style={styles.giftName}>
                      {gift.name}
                    </strong>

                    {gift.url ? (
                      <a
                        href={gift.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={styles.link}
                      >
                        Ver sugestão na loja ↗
                      </a>
                    ) : (
                      <span style={styles.giftNoLink}>
                        Sugestão de presente
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* PIX DO ANFITRIÃO: SOMENTE QUANDO APROVADO */}
        {project.pixApproved &&
          project.pixKey &&
          project.pixBeneficiary &&
          project.pixCity && (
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
                    Se desejar, você pode enviar um presente pelo PIX.
                  </p>
                </div>
              </div>

              <div style={styles.pixContent}>
                {pixQrCode ? (
                  <img
                    src={pixQrCode}
                    alt="QR Code PIX do anfitrião"
                    style={styles.qrImage}
                  />
                ) : pixError ? (
                  <p role="alert" style={styles.pixError}>
                    {pixError}
                  </p>
                ) : (
                  <p style={styles.giftsIntro}>
                    Preparando o QR Code PIX...
                  </p>
                )}

                <div style={styles.pixBeneficiaryBox}>
                  <span style={styles.pixLabel}>
                    Beneficiário
                  </span>

                  <strong style={styles.pixBeneficiary}>
                    {project.pixBeneficiary}
                  </strong>

                  <span style={styles.pixLabel}>
                    Chave PIX ({project.pixKeyType || 'chave'})
                  </span>

                  <span style={styles.pixKeyText}>
                    {project.pixKey}
                  </span>

                  <p style={styles.pixNote}>
                    O valor fica a seu critério. Informe o valor no
                    aplicativo do seu banco antes de concluir o pagamento.
                  </p>
                </div>

                <label
                  htmlFor="pix-copy-code"
                  style={styles.pixLabel}
                >
                  PIX Copia e Cola
                </label>

                <textarea
                  id="pix-copy-code"
                  readOnly
                  value={pixPayload}
                  placeholder="O código PIX será exibido aqui."
                  style={styles.pixTextarea}
                />

                <button
                  type="button"
                  onClick={copyPixCode}
                  disabled={!pixPayload}
                  style={styles.pixCopyButton}
                >
                  {pixCopied
                    ? 'Código copiado!'
                    : 'Copiar código PIX'}
                </button>

                {pixError && (
                  <p role="alert" style={styles.pixError}>
                    {pixError}
                  </p>
                )}

                <small style={styles.pixDisclaimer}>
                  Confira o nome do beneficiário exibido pelo seu banco
                  antes de confirmar qualquer transferência.
                </small>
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

              <label htmlFor="companions">
                Quantidade de acompanhantes
              </label>

              <input
                id="companions"
                type="number"
                min="0"
                max={maxCompanions}
                value={companions}
                disabled={maxCompanions === 0}
                onChange={(event) => {
                  const value = Number(event.target.value) || 0

                  setCompanions(
                    Math.max(0, Math.min(maxCompanions, value))
                  )
                }}
                style={styles.input}
              />

              <small style={styles.companionsInfo}>
                Limite: {maxCompanions} acompanhante(s).
              </small>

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

  section: {
    padding: '24px clamp(20px, 6vw, 52px)',
    background: '#fff',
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
