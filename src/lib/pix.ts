
export type PixKeyType = 'cpf' | 'phone' | 'email' | 'random'

function campo(id: string, valor: string): string {
  const tamanho = new TextEncoder().encode(valor).length

  if (tamanho > 99) {
    throw new Error(`O campo PIX ${id} ultrapassou o limite permitido.`)
  }

  return id + String(tamanho).padStart(2, '0') + valor
}

function limparTexto(valor: string, limite: number): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, limite)
}

function validarCPF(cpf: string): boolean {
  const numeros = cpf.replace(/\D/g, '')

  if (numeros.length !== 11 || /^(\d)\1{10}$/.test(numeros)) {
    return false
  }

  for (let tamanho = 9; tamanho <= 10; tamanho++) {
    let soma = 0

    for (let i = 0; i < tamanho; i++) {
      soma += Number(numeros[i]) * (tamanho + 1 - i)
    }

    const resto = (soma * 10) % 11
    const digito = resto === 10 ? 0 : resto

    if (digito !== Number(numeros[tamanho])) {
      return false
    }
  }

  return true
}

function normalizarChave(tipo: PixKeyType, chave: string): string {
  const valor = chave.trim()

  if (tipo === 'cpf') {
    const cpf = valor.replace(/\D/g, '')

    if (!validarCPF(cpf)) {
      throw new Error('Informe um CPF válido para a chave PIX.')
    }

    return cpf
  }

  if (tipo === 'phone') {
    let telefone = valor.replace(/\D/g, '')

    if (telefone.startsWith('55') && (telefone.length === 12 || telefone.length === 13)) {
      telefone = telefone.slice(2)
    }

    if (!/^\d{10,11}$/.test(telefone)) {
      throw new Error('Informe o telefone com DDD. Exemplo: (11) 99999-9999.')
    }

    return `+55${telefone}`
  }

  if (tipo === 'email') {
    const email = valor.toLowerCase()

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Informe um e-mail válido para a chave PIX.')
    }

    return email
  }

  if (tipo === 'random') {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor)) {
      throw new Error('Informe a chave aleatória PIX no formato UUID.')
    }

    return valor
  }

  throw new Error('Selecione o tipo da chave PIX.')
}

function calcularCRC16(texto: string): string {
  let crc = 0xffff
  const bytes = new TextEncoder().encode(texto)

  for (const byte of bytes) {
    crc ^= byte << 8

    for (let i = 0; i < 8; i++) {
      crc = (crc & 0x8000)
        ? ((crc << 1) ^ 0x1021)
        : (crc << 1)

      crc &= 0xffff
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export function gerarPayloadPix(dados: {
  tipo: PixKeyType
  chave: string
  beneficiario: string
  cidade: string
  valor?: number
}): string {
  const chave = normalizarChave(dados.tipo, dados.chave)
  const beneficiario = limparTexto(dados.beneficiario, 25)
  const cidade = limparTexto(dados.cidade, 15)

  if (!beneficiario) {
    throw new Error('Informe o nome do destinatário do PIX.')
  }

  if (!cidade) {
    throw new Error('Informe a cidade do destinatário.')
  }

  if (
    dados.valor !== undefined &&
    (!Number.isFinite(dados.valor) || dados.valor <= 0)
  ) {
    throw new Error('Informe um valor PIX válido.')
  }

  const contaPix =
    campo('00', 'br.gov.bcb.pix') +
    campo('01', chave)

  const valorPix = dados.valor !== undefined
    ? campo('54', dados.valor.toFixed(2))
    : ''

  const payload =
    campo('00', '01') +
    campo('01', '11') +
    campo('26', contaPix) +
    campo('52', '0000') +
    campo('53', '986') +
    valorPix +
    campo('58', 'BR') +
    campo('59', beneficiario) +
    campo('60', cidade) +
    campo('62', campo('05', '***')) +
    '6304'

  return payload + calcularCRC16(payload)
}