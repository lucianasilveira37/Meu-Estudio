type PixPayloadOptions = { key: string; name: string; city: string }
export type PixKeyType = 'CPF' | 'CNPJ' | 'EMAIL' | 'PHONE' | 'EVP'

function tlv(id: string, value: string): string {
  const length = new TextEncoder().encode(value).length
  return `${id}${String(length).padStart(2, '0')}${value}`
}

function normalizeText(value: string, maxLength: number): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, '').trim().toUpperCase().slice(0, maxLength)
}

export function validatePixKey(type: PixKeyType, value: string): string | null {
  const key = value.trim()
  const digits = key.replace(/\D/g, '')
  if (!key) return 'Informe a chave PIX.'
  if (type === 'CPF' && digits.length !== 11) return 'O CPF deve conter 11 números.'
  if (type === 'CNPJ' && digits.length !== 14) return 'O CNPJ deve conter 14 números.'
  if (type === 'EMAIL' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)) return 'Informe um e-mail válido como chave PIX.'
  if (type === 'PHONE' && !/^\+?\d{10,15}$/.test(key.replace(/[\s()-]/g, ''))) return 'Informe um telefone com DDD e código do país, se necessário.'
  if (type === 'EVP' && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) return 'A chave aleatória deve estar no formato UUID.'
  return null
}

function crc16(payload: string): string {
  let crc = 0xffff
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000) !== 0 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export function createPixPayload({ key, name, city }: PixPayloadOptions): string {
  const cleanKey = key.trim()
  const cleanName = normalizeText(name, 25)
  const cleanCity = normalizeText(city, 15)
  if (!cleanKey || !cleanName || !cleanCity) throw new Error('Preencha a chave PIX, o nome do beneficiário e a cidade.')
  if (new TextEncoder().encode(cleanKey).length > 77) throw new Error('A chave PIX é muito longa.')
  const pixAccount = tlv('00', 'BR.GOV.BCB.PIX') + tlv('01', cleanKey)
  const payload = [
    tlv('00', '01'), tlv('01', '11'), tlv('26', pixAccount),
    tlv('52', '0000'), tlv('53', '986'), tlv('58', 'BR'),
    tlv('59', cleanName), tlv('60', cleanCity), tlv('62', tlv('05', '***')), '6304',
  ].join('')
  return payload + crc16(payload)
}
