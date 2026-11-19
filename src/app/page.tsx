
'use client'

import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import QRCode from 'qrcode'
import { createPixPayload, validatePixKey } from '@/lib/pix'
import { supabase } from '@/lib/supabase'

const templates = [
  { name: 'Aniversário Floral', category: 'Aniversário', color: 'pink', symbol: '🌸' },
  { name: 'Jardim Encantado', category: 'Infantil', color: 'green', symbol: '🦋' },
  { name: 'Casamento Elegante', category: 'Casamento', color: 'cream', symbol: '💍' },
  { name: 'Aniversário Dourado', category: 'Aniversário', color: 'gold', symbol: '✨' },
  { name: 'Chá de Bebê', category: 'Chá de bebê', color: 'blue', symbol: '🧸' },
  { name: 'Festa Tropical', category: 'Festa', color: 'orange', symbol: '🌴' },
]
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

type Project = {
  id: number
  name: string
  category: string
  symbol: string
  date: string
  time: string
  location: string
  address?: string
  mapsUrl?: string
  giftSuggestions?: GiftSuggestion[]
  message: string
  hostWhatsapp?: string
  maxCompanions?: number
  pixKeyType?: 'CPF' | 'CNPJ' | 'EMAIL' | 'PHONE' | 'EVP'
  pixKey?: string
  pixBeneficiary?: string
  pixCity?: string
  pixApproved?: boolean
  isPublished?: boolean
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
}
type RSVP = {
  id: string
  invitation_id: string
  guest_name: string
  companions: number
  response: 'confirmed' | 'declined'
  created_at: string
}

type Background = {
  id: string
  owner_id: string
  name: string
  description: string | null
  category: string
  image_url: string
  storage_path: string | null
  is_published: boolean
  created_at: string
}

const ADMIN_UID = 'b46b5575-2338-42ec-95b9-d860dbe1d792'

const backgroundCategories = [
  'Casamento',
  'Aniversário',
  'Infantil',
  'Chá de bebê',
  'Festa',
  'Floral',
  'Minimalista',
  'Outros',
]


function slugForProject(ownerId: string, projectId: number) {
  return `convite-${ownerId.replace(/-/g, '').slice(0, 12)}-${projectId}`
}

function emptyProject(): Omit<Project, 'id'> {
  return {
    name: 'Meu novo convite',
    category: 'Personalizado',
    symbol: '🎨',
    date: '',
    time: '',
    location: '',
    address: '',
    mapsUrl: '',
    giftSuggestions: [],
    message: 'Será um prazer ter você conosco!',
    hostWhatsapp: '',
    maxCompanions: 0,
    pixKeyType: 'CPF',
    pixKey: '',
    pixBeneficiary: '',
    pixCity: '',
    pixApproved: false,
    isPublished: false,
    backgroundColor: '#f9e9f1',
    textColor: '#8064a9',
    titleSize: '27px',
    fontStyle: 'Georgia',
    backgroundImage: '',
    decorations: [],
    layout: {},
    extraTexts: [],
  }
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  const [active, setActive] = useState('Início')
  const [search, setSearch] = useState('')
  const [projects, setProjects] = useState<Project[]>([])
  const [loaded, setLoaded] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [draft, setDraft] = useState<Omit<Project, 'id'>>(emptyProject)
  const [giftName, setGiftName] = useState('')
  const [giftUrl, setGiftUrl] = useState('')
  const [pixQrCode, setPixQrCode] = useState('')
  const [pixPayload, setPixPayload] = useState('')
  const [pixError, setPixError] = useState('')
  const previewRef = useRef<HTMLDivElement>(null)

 const [reportProject, setReportProject] = useState<Project | null>(null)
const [reportRsvps, setReportRsvps] = useState<RSVP[]>([])
const [reportLoading, setReportLoading] = useState(false)
const [reportError, setReportError] = useState('')


const [backgrounds, setBackgrounds] = useState<Background[]>([])
const [backgroundLoading, setBackgroundLoading] = useState(false)
const [backgroundName, setBackgroundName] = useState('')
const [backgroundDescription, setBackgroundDescription] = useState('')
const [backgroundCategory, setBackgroundCategory] = useState('Outros')
const [backgroundFile, setBackgroundFile] = useState<File | null>(null)
const [backgroundSaving, setBackgroundSaving] = useState(false)
const [backgroundSearch, setBackgroundSearch] = useState('')


  async function moveProjectImageToStorage(project: Project, ownerId: string): Promise<Project> {
    const image = project.backgroundImage || ''
    if (!image || image.startsWith('http://') || image.startsWith('https://')) return project

    if (!image.startsWith('data:image/')) {
      throw new Error('A imagem do convite está em um formato não reconhecido. Escolha a foto novamente.')
    }

    const blob = await (await fetch(image)).blob()
    const path = `${ownerId}/${slugForProject(ownerId, project.id)}/background.jpg`
    const { error } = await supabase.storage
      .from('convites')
      .upload(path, blob, {
        upsert: true,
        contentType: 'image/jpeg',
        cacheControl: '3600',
      })

    if (error) throw error

    const { data } = supabase.storage.from('convites').getPublicUrl(path)
    return { ...project, backgroundImage: data.publicUrl }
  }

const [draggingLayer, setDraggingLayer] = useState<string | null>(null)
const [selectedLayer, setSelectedLayer] = useState<string | null>(null)

const defaultPositions: Record<string, CanvasPosition> = {
  symbol: { x: 50, y: 13, size: 48, rotation: 0 },
  eyebrow: { x: 50, y: 29, size: 12, rotation: 0 },
  title: { x: 50, y: 41, size: 27, rotation: 0 },
  message: { x: 50, y: 53, size: 16, rotation: 0 },
  date: { x: 50, y: 65, size: 15, rotation: 0 },
  time: { x: 50, y: 74, size: 15, rotation: 0 },
  location: { x: 50, y: 83, size: 15, rotation: 0 },
}

function getPosition(id: string): CanvasPosition {
  return draft.layout?.[id] || defaultPositions[id] || {
    x: 50, y: 50, size: 18, rotation: 0,
  }
}

function addDecoration(symbol: string) {
  const decoration: Decoration = {
    id: Date.now(), symbol, x: 50, y: 50, size: 42, rotation: 0,
  }
  setDraft((previous) => ({
    ...previous,
    decorations: [...(previous.decorations || []), decoration],
  }))
  setSelectedLayer(`decor-${decoration.id}`)
}

function addTextLayer() {
  const text = window.prompt('Digite o texto que deseja adicionar ao convite:')
  if (!text?.trim()) return
  const item: ExtraText = {
    id: Date.now(), text: text.trim(), x: 50, y: 50, size: 20, rotation: 0,
  }
  setDraft((previous) => ({
    ...previous,
    extraTexts: [...(previous.extraTexts || []), item],
  }))
  setSelectedLayer(`text-${item.id}`)
}

function moveCanvasLayer(event: PointerEvent<HTMLDivElement>) {
  if (!draggingLayer || !previewRef.current) return
  const rect = previewRef.current.getBoundingClientRect()
  const x = Math.max(2, Math.min(98, ((event.clientX - rect.left) / rect.width) * 100))
  const y = Math.max(2, Math.min(98, ((event.clientY - rect.top) / rect.height) * 100))

  if (draggingLayer.startsWith('decor-')) {
    const id = Number(draggingLayer.replace('decor-', ''))
    setDraft((previous) => ({
      ...previous,
      decorations: (previous.decorations || []).map((item) =>
        item.id === id ? { ...item, x, y } : item
      ),
    }))
  } else if (draggingLayer.startsWith('text-')) {
    const id = Number(draggingLayer.replace('text-', ''))
    setDraft((previous) => ({
      ...previous,
      extraTexts: (previous.extraTexts || []).map((item) =>
        item.id === id ? { ...item, x, y } : item
      ),
    }))
  } else {
    setDraft((previous) => ({
      ...previous,
      layout: {
        ...(previous.layout || {}),
        [draggingLayer]: {
          ...(previous.layout?.[draggingLayer] || defaultPositions[draggingLayer]),
          x, y,
        },
      },
    }))
  }
}

function updateSelectedLayer(changes: Partial<CanvasPosition>) {
  if (!selectedLayer) return
  if (selectedLayer.startsWith('decor-')) {
    const id = Number(selectedLayer.replace('decor-', ''))
    setDraft((previous) => ({
      ...previous,
      decorations: (previous.decorations || []).map((item) =>
        item.id === id ? { ...item, size: changes.size ?? item.size, rotation: changes.rotation ?? item.rotation ?? 0 } : item
      ),
    }))
  } else if (selectedLayer.startsWith('text-')) {
    const id = Number(selectedLayer.replace('text-', ''))
    setDraft((previous) => ({
      ...previous,
      extraTexts: (previous.extraTexts || []).map((item) =>
        item.id === id ? {
          ...item,
          size: changes.size ?? item.size,
          rotation: changes.rotation ?? item.rotation,
        } : item
      ),
    }))
  } else {
    setDraft((previous) => ({
      ...previous,
      layout: {
        ...(previous.layout || {}),
        [selectedLayer]: {
          ...getPosition(selectedLayer),
          ...changes,
        },
      },
    }))
  }
}

function deleteSelectedLayer() {
  if (!selectedLayer) return
  if (selectedLayer.startsWith('decor-')) {
    const id = Number(selectedLayer.replace('decor-', ''))
    setDraft((previous) => ({
      ...previous,
      decorations: (previous.decorations || []).filter((item) => item.id !== id),
    }))
  } else if (selectedLayer.startsWith('text-')) {
    const id = Number(selectedLayer.replace('text-', ''))
    setDraft((previous) => ({
      ...previous,
      extraTexts: (previous.extraTexts || []).filter((item) => item.id !== id),
    }))
  } else {
    setDraft((previous) => ({
      ...previous,
      layout: {
        ...(previous.layout || {}),
        [selectedLayer]: { ...getPosition(selectedLayer), hidden: true },
      },
    }))
  }
  setSelectedLayer(null)
}

function restoreLayer(id: string) {
  setDraft((previous) => ({
    ...previous,
    layout: {
      ...(previous.layout || {}),
      [id]: { ...getPosition(id), hidden: false },
    },
  }))
}

function uploadBackground(file: File) {
  if (!file.type.startsWith('image/')) {
    alert('Escolha um arquivo de imagem válido.')
    return
  }

  // Evita arquivos enormes que podem exceder o armazenamento do navegador.
  if (file.size > 12 * 1024 * 1024) {
    alert('A imagem é muito grande. Escolha uma imagem de até 12 MB.')
    return
  }

  const image = new Image()
  const reader = new FileReader()

  reader.onerror = () => {
    alert('Não foi possível ler essa imagem.')
  }

  image.onerror = () => {
    alert('Não foi possível abrir essa imagem. Tente outro arquivo.')
  }

  reader.onload = () => {
    image.onload = () => {
      const canvas = document.createElement('canvas')
      const maxSize = 1200

      const ratio = Math.min(
        maxSize / image.width,
        maxSize / image.height,
        1
      )

      canvas.width = Math.max(1, Math.round(image.width * ratio))
      canvas.height = Math.max(1, Math.round(image.height * ratio))

      const context = canvas.getContext('2d')

      if (!context) {
        alert('Não foi possível processar essa imagem.')
        return
      }

      context.drawImage(image, 0, 0, canvas.width, canvas.height)

      try {
        const compressedImage = canvas.toDataURL('image/jpeg', 0.72)

        setDraft((previous) => ({
          ...previous,
          backgroundImage: compressedImage,
          backgroundImageWidth: canvas.width,
          backgroundImageHeight: canvas.height,
        }))
      } catch {
        alert('Não foi possível preparar essa imagem. Tente outra.')
      }
    }

    image.src = reader.result as string
  }

  reader.readAsDataURL(file)
}

  useEffect(() => {
    let cancelled = false
    async function generatePixQrCode() {
      setPixError('')
      setPixQrCode('')
      setPixPayload('')
      if (!draft.pixKey?.trim() || !draft.pixBeneficiary?.trim() || !draft.pixCity?.trim()) return
      try {
        const payload = createPixPayload({ key: draft.pixKey, name: draft.pixBeneficiary, city: draft.pixCity })
        const image = await QRCode.toDataURL(payload, { width: 280, margin: 2, errorCorrectionLevel: 'M' })
        if (!cancelled) { setPixPayload(payload); setPixQrCode(image) }
      } catch (error) {
        if (!cancelled) setPixError(error instanceof Error ? error.message : 'Não foi possível gerar o QR Code.')
      }
    }
    void generatePixQrCode()
    return () => { cancelled = true }
  }, [draft.pixKey, draft.pixBeneficiary, draft.pixCity])

  // Recupera a proporção de imagens salvas antes desta atualização.
  useEffect(() => {
    if (!draft.backgroundImage || (draft.backgroundImageWidth && draft.backgroundImageHeight)) return

    const image = new Image()
    image.onload = () => {
      setDraft((previous) => {
        if (!previous.backgroundImage || (previous.backgroundImageWidth && previous.backgroundImageHeight)) {
          return previous
        }
        return {
          ...previous,
          backgroundImageWidth: image.naturalWidth,
          backgroundImageHeight: image.naturalHeight,
        }
      })
    }
    image.src = draft.backgroundImage
  }, [draft.backgroundImage, draft.backgroundImageWidth, draft.backgroundImageHeight])

  // Verifica a sessão e acompanha login/logout no Supabase.
  useEffect(() => {
    let mounted = true

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession()
      if (!mounted) return
      if (error) setAuthError('Não foi possível verificar seu acesso. Atualize a página e tente novamente.')
      const sessionUser = data.session?.user ?? null

if (sessionUser && sessionUser.id !== ADMIN_UID) {
  await supabase.auth.signOut()
  setUser(null)
  setAuthError('Esta conta não tem autorização para acessar o Meu Estúdio.')
} else {
  setUser(sessionUser)
}
      setAuthLoading(false)
    }

    void checkSession()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
  if (!mounted) return

  const sessionUser = session?.user ?? null

  if (sessionUser && sessionUser.id !== ADMIN_UID) {
    setUser(null)
    setAuthError('Esta conta não tem autorização para acessar o Meu Estúdio.')
    void supabase.auth.signOut()
  } else {
    setUser(sessionUser)
  }

  setAuthLoading(false)
})

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Carrega os convites do Supabase. Se ainda não houver nenhum lá,
  // importa uma única vez os convites antigos que estavam no navegador.
  useEffect(() => {
    let cancelled = false

    async function loadProjects() {
      if (!user) {
        setProjects([])
        setLoaded(false)
        return
      }

      setLoaded(false)
      const { data: rows, error } = await supabase
        .from('invitations')
        .select('slug, title, public_content')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false })

      if (cancelled) return

      if (error) {
        console.error('Erro ao buscar convites no Supabase:', error)
        alert('Não foi possível carregar os convites da nuvem. Confira a conexão e as permissões da tabela invitations.')
        setLoaded(true)
        return
      }

      if (rows && rows.length > 0) {
        const cloudProjects = rows
          .map((row) => row.public_content as Project)
          .filter((project) => project && typeof project.id === 'number' && typeof project.name === 'string')
        setProjects(cloudProjects)
        setLoaded(true)
        return
      }

      let localProjects: Project[] = []
      try {
        const saved = localStorage.getItem('meu-estudio-convites')
        if (saved) {
          const parsed: unknown = JSON.parse(saved)
          if (Array.isArray(parsed)) localProjects = parsed as Project[]
        }
      } catch (storageError) {
        console.error('Erro ao ler os convites antigos do navegador:', storageError)
      }

      if (localProjects.length > 0) {
        let projectsReadyForCloud: Project[]
        try {
          projectsReadyForCloud = await Promise.all(
            localProjects.map((project) => moveProjectImageToStorage(project, user.id))
          )
        } catch (imageError) {
          console.error('Erro ao enviar imagens antigas para o Storage:', imageError)
          alert('Os convites antigos continuam preservados no navegador, mas não foi possível enviar uma das imagens para a nuvem. Confira se o bucket convites foi criado e tente novamente.')
          setProjects(localProjects)
          setLoaded(true)
          return
        }

        const records = projectsReadyForCloud.map((project) => ({
          slug: slugForProject(user.id, project.id),
          title: project.name,
          public_content: project,
          is_published: false,
          owner_id: user.id,
        }))

        const { error: importError } = await supabase
          .from('invitations')
          .insert(records)

        if (cancelled) return

        if (importError) {
          console.error('Erro ao importar convites antigos:', importError)
          alert('Seus convites antigos continuam guardados neste navegador, mas não foi possível copiá-los para a nuvem. Nenhum deles foi apagado.')
          setProjects(localProjects)
          setLoaded(true)
          return
        }
      }

      if (!cancelled) {
        // Atualiza a lista com os endereços das imagens já guardadas no Storage.
        const { data: importedRows } = await supabase
          .from('invitations')
          .select('public_content')
          .eq('owner_id', user.id)
          .order('created_at', { ascending: false })
        const importedProjects = (importedRows || [])
          .map((row) => row.public_content as Project)
          .filter((project) => project && typeof project.id === 'number')
        setProjects(importedProjects.length ? importedProjects : localProjects)
        setLoaded(true)
      }
    }

    void loadProjects()
    return () => { cancelled = true }
  }, [user])


async function loadBackgrounds() {
  if (!user || user.id !== ADMIN_UID) return

  setBackgroundLoading(true)

  const { data, error } = await supabase
    .from('background_library')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Erro ao carregar biblioteca:', error)
    alert(`Não foi possível carregar os fundos: ${error.message}`)
  } else {
    setBackgrounds((data || []) as Background[])
  }

  setBackgroundLoading(false)
}

async function saveBackground(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()

  if (!user || user.id !== ADMIN_UID) {
    alert('Somente a administradora pode cadastrar fundos.')
    return
  }

  if (!backgroundName.trim() || !backgroundFile) {
    alert('Informe o nome e escolha uma imagem.')
    return
  }

  if (!backgroundFile.type.startsWith('image/')) {
    alert('Escolha um arquivo de imagem válido.')
    return
  }

  if (backgroundFile.size > 12 * 1024 * 1024) {
    alert('A imagem deve ter no máximo 12 MB.')
    return
  }

  setBackgroundSaving(true)

  try {
    const extension = backgroundFile.name.split('.').pop()?.toLowerCase() || 'jpg'
    const path = `${user.id}/${crypto.randomUUID()}.${extension}`

    const { error: uploadError } = await supabase.storage
      .from('fundos')
      .upload(path, backgroundFile, {
        upsert: false,
        contentType: backgroundFile.type,
        cacheControl: '3600',
      })

    if (uploadError) throw uploadError

    const { data: publicData } = supabase.storage
      .from('fundos')
      .getPublicUrl(path)

    const { error: insertError } = await supabase
      .from('background_library')
      .insert({
        owner_id: user.id,
        name: backgroundName.trim(),
        description: backgroundDescription.trim() || null,
        category: backgroundCategory,
        image_url: publicData.publicUrl,
        storage_path: path,
        is_published: false,
      })

    if (insertError) {
      await supabase.storage.from('fundos').remove([path])
      throw insertError
    }

    setBackgroundName('')
    setBackgroundDescription('')
    setBackgroundCategory('Outros')
    setBackgroundFile(null)

    const fileInput = document.getElementById('library-background-file') as HTMLInputElement | null
    if (fileInput) fileInput.value = ''

    await loadBackgrounds()
    alert('Fundo cadastrado com sucesso!')
  } catch (error) {
    console.error('Erro ao cadastrar fundo:', error)
    alert(error instanceof Error ? error.message : 'Não foi possível cadastrar o fundo.')
  } finally {
    setBackgroundSaving(false)
  }
}

async function updateBackground(
  background: Background,
  changes: Partial<Pick<Background, 'name' | 'description' | 'category' | 'is_published'>>
) {
  if (!user || user.id !== ADMIN_UID) {
    alert('Acesso não autorizado.')
    return
  }

  const { error } = await supabase
    .from('background_library')
    .update(changes)
    .eq('id', background.id)
    .eq('owner_id', user.id)

  if (error) {
    alert(`Não foi possível atualizar o fundo: ${error.message}`)
    return
  }

  await loadBackgrounds()
}

async function editBackground(background: Background) {
  const name = window.prompt('Nome do fundo:', background.name)
  if (name === null) return

  if (!name.trim()) {
    alert('O nome não pode ficar vazio.')
    return
  }

  const description = window.prompt(
    'Descrição do fundo:',
    background.description || ''
  )
  if (description === null) return

  const category = window.prompt(
    `Categoria (${backgroundCategories.join(', ')}):`,
    background.category
  )
  if (category === null) return

  await updateBackground(background, {
    name: name.trim(),
    description: description.trim(),
    category: backgroundCategories.includes(category)
      ? category
      : 'Outros',
  })
}

async function toggleBackgroundPublication(background: Background) {
  await updateBackground(background, {
    is_published: !background.is_published,
  })
}

async function deleteBackground(background: Background) {
  if (!user || user.id !== ADMIN_UID) {
    alert('Acesso não autorizado.')
    return
  }

useEffect(() => {
  if (user?.id === ADMIN_UID && active === 'Biblioteca') {
    void loadBackgrounds()
  }
}, [user, active])


  const confirmed = window.confirm(
    `Deseja realmente excluir o fundo "${background.name}"?`
  )

  if (!confirmed) return

  const { error: rowError } = await supabase
    .from('background_library')
    .delete()
    .eq('id', background.id)
    .eq('owner_id', user.id)

  if (rowError) {
    alert(`Não foi possível excluir o fundo: ${rowError.message}`)
    return
  }

  if (background.storage_path) {
    const { error: storageError } = await supabase.storage
      .from('fundos')
      .remove([background.storage_path])

    if (storageError) {
      console.error('Não foi possível remover o arquivo:', storageError)
      alert('O registro foi excluído, mas não foi possível remover a imagem do Storage.')
    }
  }

  await loadBackgrounds()
}

function chooseLibraryBackground(background: Background) {
  if (!background.is_published) {
    alert('Publique este fundo na Biblioteca antes de utilizá-lo.')
    return
  }

  setDraft((previous) => ({
    ...previous,
    backgroundImage: background.image_url,
    backgroundImageWidth: undefined,
    backgroundImageHeight: undefined,
  }))

  setSelectedLayer(null)
  alert('Fundo aplicado ao convite! Não esqueça de salvar.')
}


  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAuthError('')
    setLoginLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) {
        setAuthError('E-mail ou senha incorretos. Confira seus dados e tente novamente.')
      } else {
        setPassword('')
      }
    } catch {
      setAuthError('Não foi possível entrar. Verifique sua conexão e tente novamente.')
    } finally {
      setLoginLoading(false)
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut()
    if (error) {
      alert('Não foi possível sair da conta. Tente novamente.')
      return
    }
    setUser(null)
    setActive('Início')
  }

  function createProject(template?: typeof templates[number]) {
    setEditingId(null)
    setSelectedLayer(null)
    setDraggingLayer(null)
    setGiftName('')
    setGiftUrl('')

    setDraft({
      ...emptyProject(),
      ...(template
        ? {
            name: template.name,
            category: template.category,
            symbol: template.symbol,
          }
        : {}),
    })

    setActive('Editor')
  }

  function openProject(project: Project) {
    setEditingId(project.id)
    setSelectedLayer(null)
    setDraggingLayer(null)
    setGiftName('')
    setGiftUrl('')

    setDraft({
      name: project.name,
      category: project.category,
      symbol: project.symbol,
      date: project.date || '',
      time: project.time || '',
      location: project.location || '',
      address: project.address || '',
      mapsUrl: project.mapsUrl || '',
      giftSuggestions: project.giftSuggestions || [],
      message: project.message || '',
      hostWhatsapp: project.hostWhatsapp || '',
      maxCompanions: project.maxCompanions ?? 0,
      pixKeyType: project.pixKeyType || 'CPF',
      pixKey: project.pixKey || '',
      pixBeneficiary: project.pixBeneficiary || '',
      pixCity: project.pixCity || '',
      pixApproved: project.pixApproved || false,
      isPublished: project.isPublished || false,
      backgroundColor: project.backgroundColor || '#f9e9f1',
textColor: project.textColor || '#8064a9',
titleSize: project.titleSize || '27px',
fontStyle: project.fontStyle || 'Georgia',
backgroundImage: project.backgroundImage || '',
decorations: project.decorations || [],
      layout: project.layout || {},
      extraTexts: project.extraTexts || [],
    })

    setActive('Editor')
  }

  async function saveProject() {
    if (!draft.name.trim()) {
      alert('Digite um nome para o convite.')
      return
    }

    if (!user) {
      alert('Sua sessão expirou. Entre novamente para salvar.')
      return
    }

    let project: Project = editingId !== null
      ? { ...draft, id: editingId }
      : { ...draft, id: Date.now() }

    try {
      project = await moveProjectImageToStorage(project, user.id)
    } catch (imageError) {
      console.error('Erro ao enviar imagem para o Supabase Storage:', imageError)
      const message = imageError instanceof Error ? imageError.message : 'Erro desconhecido ao enviar a imagem.'
      alert(`Não foi possível guardar a imagem na nuvem: ${message}. Confira se o bucket convites foi criado.`)
      return
    }

    const { error } = await supabase
      .from('invitations')
      .upsert({
        slug: slugForProject(user.id, project.id),
        title: project.name.trim(),
        public_content: project,
        is_published: Boolean(project.isPublished),
        owner_id: user.id,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'slug' })

    if (error) {
      console.error('Erro ao salvar convite no Supabase:', error)
      alert(`Não foi possível salvar o convite na nuvem: ${error.message}`)
      return
    }

    setProjects((previous) => editingId !== null
      ? previous.map((item) => item.id === project.id ? project : item)
      : [project, ...previous])
    setEditingId(null)
    setActive('Meus convites')
    alert('Convite salvo na nuvem com sucesso!')
  }

  async function publishProject(project: Project) {
    if (!user) { alert('Sua sessão expirou. Entre novamente para publicar.'); return }
    if (!project.backgroundImage) { alert('Adicione e salve a imagem do convite antes de publicar.'); return }
    const hasPix = Boolean(project.pixKey?.trim() || project.pixBeneficiary?.trim() || project.pixCity?.trim())
    if (hasPix) {
      if (!project.pixKey?.trim() || !project.pixBeneficiary?.trim() || !project.pixCity?.trim()) {
        alert('Para publicar o PIX, preencha a chave, o beneficiário e a cidade.'); return
      }
      const keyError = validatePixKey(project.pixKeyType || 'CPF', project.pixKey)
      if (keyError) { alert(keyError); return }
      if (!project.pixApproved) { alert('O PIX ainda não foi aprovado pelo cliente. Confira os dados e marque a aprovação antes de publicar.'); return }
      try { createPixPayload({ key: project.pixKey, name: project.pixBeneficiary, city: project.pixCity }) }
      catch (error) { alert(error instanceof Error ? error.message : 'Confira os dados do PIX.'); return }
    }
    const slug = slugForProject(user.id, project.id)
    const { error } = await supabase.from('invitations').update({ is_published: true, updated_at: new Date().toISOString() }).eq('slug', slug).eq('owner_id', user.id)
    if (error) { console.error('Erro ao publicar convite:', error); alert(`Não foi possível publicar o convite: ${error.message}`); return }
    const updated = { ...project, isPublished: true }
    setProjects((previous) => previous.map((item) => item.id === project.id ? updated : item))
    const url = `${window.location.origin}/convite/${slug}`
    try { await navigator.clipboard.writeText(url); alert(`Convite publicado! O link foi copiado:
${url}`) }
    catch { alert(`Convite publicado! Copie este link:
${url}`) }
  }

  async function deleteProject(id: number) {
    const confirmed = window.confirm('Deseja realmente excluir este convite?')
    if (!confirmed) return
    if (!user) {
      alert('Sua sessão expirou. Entre novamente para excluir.')
      return
    }

    const { error } = await supabase
      .from('invitations')
      .delete()
      .eq('slug', slugForProject(user.id, id))
      .eq('owner_id', user.id)

    if (error) {
      console.error('Erro ao excluir convite no Supabase:', error)
      alert(`Não foi possível excluir o convite: ${error.message}`)
      return
    }

    setProjects((previous) => previous.filter((project) => project.id !== id))
  }
async function openReport(project: Project) {
  if (!user) {
    alert('Sua sessão expirou. Entre novamente.')
    return
  }

  setReportProject(project)
  setReportRsvps([])
  setReportError('')
  setReportLoading(true)
  setActive('Relatórios')

  try {
    // Localiza o identificador real do convite no Supabase.
    const slug = slugForProject(user.id, project.id)

    const { data: invitation, error: invitationError } = await supabase
      .from('invitations')
      .select('id')
      .eq('slug', slug)
      .eq('owner_id', user.id)
      .maybeSingle()

    if (invitationError) throw invitationError

    if (!invitation) {
      throw new Error('Não foi possível localizar este convite na nuvem.')
    }

    // Busca somente as respostas deste convite.
    const { data, error } = await supabase
      .from('invitation_rsvps')
      .select('id, invitation_id, guest_name, companions, response, created_at')
      .eq('invitation_id', invitation.id)
      .order('created_at', { ascending: false })

    if (error) throw error

    setReportRsvps((data || []) as RSVP[])
  } catch (error) {
    console.error('Erro ao carregar relatório:', error)
    setReportError(
      error instanceof Error
        ? error.message
        : 'Não foi possível carregar as confirmações.'
    )
  } finally {
    setReportLoading(false)
  }
}

function exportReportCSV() {
  if (!reportProject) return

  const confirmed = reportRsvps.filter(
    (item) => item.response === 'confirmed'
  )

  const rows = [
    ['Convidado', 'Resposta', 'Acompanhantes', 'Data da resposta'],
    ...reportRsvps.map((item) => [
      item.guest_name,
      item.response === 'confirmed' ? 'Confirmado' : 'Recusado',
      String(item.companions),
      new Date(item.created_at).toLocaleString('pt-BR'),
    ]),
  ]

  const csv = rows
    .map((row) =>
      row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(';')
    )
    .join('\n')

  const blob = new Blob(['\uFEFF' + csv], {
    type: 'text/csv;charset=utf-8;',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = `relatorio-${reportProject.name
    .trim()
    .replace(/[^a-z0-9]/gi, '-')
    .toLowerCase()}.csv`

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

function printReport() {
  window.print()
}
  const filteredTemplates = templates.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()) ||
    item.category.toLowerCase().includes(search.toLowerCase())
  )

  const filteredProjects = projects.filter((project) =>
    project.name.toLowerCase().includes(search.toLowerCase())
  )

  if (authLoading) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#faf7fc', color: '#8064a9', fontSize: 18 }}>
        Verificando seu acesso...
      </main>
    )
  }

  if (!user) {
    return (
      <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, background: '#faf7fc' }}>
        <form onSubmit={handleLogin} style={{ width: '100%', maxWidth: 420, background: '#fff', padding: 32, borderRadius: 18, boxShadow: '0 8px 35px rgba(0,0,0,0.08)' }}>
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <div style={{ fontSize: 36, color: '#8064a9' }}>✦</div>
            <h1 style={{ fontSize: 27, color: '#8064a9' }}>Meu Estúdio</h1>
            <p style={{ color: '#777', marginTop: 8 }}>Acesso exclusivo da administradora</p>
          </div>
          <label htmlFor="admin-email">E-mail</label>
          <input id="admin-email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Seu e-mail" className="search" style={{ width: '100%', margin: '8px 0 18px' }} />
          <label htmlFor="admin-password">Senha</label>
          <input id="admin-password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Sua senha" className="search" style={{ width: '100%', margin: '8px 0 18px' }} />
          {authError && <p role="alert" style={{ color: '#b42318', fontSize: 13, marginBottom: 14 }}>{authError}</p>}
          <button type="submit" className="primary-button" disabled={loginLoading} style={{ width: '100%', opacity: loginLoading ? 0.7 : 1 }}>
            {loginLoading ? 'Entrando...' : 'Entrar no estúdio'}
          </button>
        </form>
      </main>
    )
  }

  return (
    <main className="studio">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">✦</div>
          <div>
            <h2>Meu Estúdio</h2>
            <span>CONVITES DIGITAIS</span>
          </div>
        </div>

        <div className="side-label">MENU PRINCIPAL</div>

      {[
  ['⌂', 'Início'],
  ['▧', 'Meus convites'],
  ['✿', 'Templates'],
  ['▤', 'Relatórios'],
  ['＋', 'Criar convite'],
].map(([icon, label]) => (
          <button
            key={label}
            className={`nav-item ${active === label ? 'selected' : ''}`}
            onClick={() =>
              label === 'Criar convite'
                ? createProject()
                : setActive(label)
            }
          >
            <span>{icon}</span>
            {label}
          </button>
        ))}

        <div className="side-label tools-label">FERRAMENTAS</div>

        {[
          ['▣', 'Biblioteca'],
          ['⚙', 'Configurações'],
        ].map(([icon, label]) => (
          <button
            key={label}
            className={`nav-item ${active === label ? 'selected' : ''}`}
            onClick={() => setActive(label)}
          >
            <span>{icon}</span>
            {label}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">E</div>
            <div>
              <strong>Administradora</strong>
              <span>Meu espaço privado</span>
            </div>
          </div>
          <div className="version">ESTÚDIO DIGITAL · VERSÃO 1.0</div>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            Meu Estúdio <span>/</span> <strong>{active}</strong>
          </div>

          <div className="top-actions">
            <span className="status"><i /> Espaço privado</span>
            <div className="top-avatar">E</div>
            <button type="button" className="open-project" onClick={handleLogout}>Sair</button>
          </div>
        </header>

        <div className="content">

          {!loaded ? (
            <p>Carregando seus convites...</p>
          ) : active === 'Editor' ? (
            <section>
              <button
                className="text-button"
                onClick={() => setActive('Meus convites')}
              >
                ← Voltar aos meus convites
              </button>

              <div className="welcome">
                <div>
                  <span className="eyebrow">SEU ESPAÇO CRIATIVO</span>
                  <h1>Editor de convite <span>✦</span></h1>
                  <p>Personalize as informações do seu convite.</p>
                </div>
              </div>

              <div className="stats" style={{ alignItems: 'start' }}>
                <div className="stat-card" style={{ display: 'block', flex: 1 }}>
                  <h2>Informações do convite</h2>

                  <label>Nome do convite</label>
                  <input
                    className="search"
                    style={{ width: '100%', margin: '8px 0 18px' }}
                    value={draft.name}
                    onChange={(e) =>
                      setDraft({ ...draft, name: e.target.value })
                    }
                    placeholder="Ex.: Aniversário da Ana"
                  />

                  <label>Categoria</label>
                  <select
                    className="search"
                    style={{ width: '100%', margin: '8px 0 18px' }}
                    value={draft.category}
                    onChange={(e) =>
                      setDraft({ ...draft, category: e.target.value })
                    }
                  >
                    {[
                      'Personalizado',
                      'Aniversário',
                      'Casamento',
                      'Infantil',
                      'Chá de bebê',
                      'Festa',
                    ].map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>

                  <label>Data da comemoração</label>
                  <input
                    type="date"
                    className="search"
                    style={{ width: '100%', margin: '8px 0 18px' }}
                    value={draft.date}
                    onChange={(e) =>
                      setDraft({ ...draft, date: e.target.value })
                    }
                  />

                  <label>Horário</label>
                  <input
                    type="time"
                    className="search"
                    style={{ width: '100%', margin: '8px 0 18px' }}
                    value={draft.time}
                    onChange={(e) =>
                      setDraft({ ...draft, time: e.target.value })
                    }
                  />

                  <h3 style={{ fontSize: 18, margin: '18px 0 12px' }}>📍 Localização e endereço</h3>

                  <label>Nome do local</label>
                  <input
                    className="search"
                    style={{ width: '100%', margin: '8px 0 18px' }}
                    value={draft.location}
                    onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                    placeholder="Ex.: Espaço de Festas Alegria"
                  />

                  <label>Endereço completo</label>
                  <textarea
                    className="search"
                    style={{ width: '100%', minHeight: 76, margin: '8px 0 18px', padding: 12 }}
                    value={draft.address || ''}
                    onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                    placeholder="Rua, número, bairro, cidade e estado"
                  />

                  <label>Link da localização no Google Maps</label>
                  <input
                    type="url"
                    className="search"
                    style={{ width: '100%', margin: '8px 0 6px' }}
                    value={draft.mapsUrl || ''}
                    onChange={(e) => setDraft({ ...draft, mapsUrl: e.target.value })}
                    placeholder="Cole aqui o link do Google Maps"
                  />
                  <small style={{ display: 'block', color: '#777', marginBottom: 18 }}>
                    No convite público, o convidado poderá tocar no link para abrir a localização.
                  </small>

                  <hr style={{ margin: '24px 0', borderColor: '#eee' }} />
                  <h3 style={{ fontSize: 18, marginBottom: 12 }}>🎁 Sugestões de presentes</h3>
                  <label>Nome do presente</label>
                  <input
                    className="search"
                    style={{ width: '100%', margin: '8px 0 12px' }}
                    value={giftName}
                    onChange={(e) => setGiftName(e.target.value)}
                    placeholder="Ex.: Livro, perfume, brinquedo..."
                  />
                  <button
                    type="button"
                    className="open-project"
                    style={{ marginBottom: 14 }}
                    onClick={() => {
                      if (!giftName.trim()) {
                        alert('Digite o nome da sugestão de presente.')
                        return
                      }
                      setDraft((previous) => ({
                        ...previous,
                        giftSuggestions: [
                          ...(previous.giftSuggestions || []),
                          { id: Date.now(), name: giftName.trim(), url: giftUrl.trim() },
                        ],
                      }))
                      setGiftName('')
                      setGiftUrl('')
                    }}
                  >
                    ＋ Adicionar sugestão
                  </button>
                  {(draft.giftSuggestions || []).length > 0 && (
                    <div style={{ display: 'grid', gap: 8, marginBottom: 18 }}>
                      {(draft.giftSuggestions || []).map((gift) => (
                        <div key={gift.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 10, background: '#faf7fc', borderRadius: 10 }}>
                          <div style={{ minWidth: 0 }}>
                            <strong>{gift.name}</strong>
                            {gift.url && <small style={{ display: 'block', color: '#777', overflowWrap: 'anywhere' }}>{gift.url}</small>}
                          </div>
                          <button
                            type="button"
                            className="open-project"
                            style={{ color: '#b42318', flexShrink: 0 }}
                            onClick={() => setDraft((previous) => ({
                              ...previous,
                              giftSuggestions: (previous.giftSuggestions || []).filter((item) => item.id !== gift.id),
                            }))}
                          >Excluir</button>
                        </div>
                      ))}
                    </div>
                  )}
                  <label>Link da loja (opcional)</label>
                  <input
                    type="url"
                    className="search"
                    style={{ width: '100%', margin: '8px 0 12px' }}
                    value={giftUrl}
                    onChange={(e) => setGiftUrl(e.target.value)}
                    placeholder="https://..."
                  />
                  

                  <hr style={{ margin: '24px 0', borderColor: '#eee' }} />
                  <h3 style={{ fontSize: 18, marginBottom: 12 }}>💠 PIX para os convidados</h3>
                  <p style={{ fontSize: 13, color: '#777', marginBottom: 16 }}>
                    Cadastre os dados PIX do dono da festa. O convidado informará o valor diretamente no aplicativo do banco.
                  </p>
                  <label>Tipo de chave PIX</label>
                  <select className="search" style={{ width: '100%', margin: '8px 0 18px' }} value={draft.pixKeyType || 'CPF'} onChange={(e) => setDraft({ ...draft, pixKeyType: e.target.value as Project['pixKeyType'], pixApproved: false })}>
                    <option value="CPF">CPF</option><option value="CNPJ">CNPJ</option><option value="EMAIL">E-mail</option><option value="PHONE">Telefone</option><option value="EVP">Chave aleatória</option>
                  </select>
                  <label>Chave PIX</label>
                  <input className="search" style={{ width: '100%', margin: '8px 0 18px' }} value={draft.pixKey || ''} onChange={(e) => setDraft({ ...draft, pixKey: e.target.value, pixApproved: false })} placeholder="Digite a chave PIX do anfitrião" />
                  <label>Nome do beneficiário</label>
                  <input className="search" maxLength={25} style={{ width: '100%', margin: '8px 0 18px' }} value={draft.pixBeneficiary || ''} onChange={(e) => setDraft({ ...draft, pixBeneficiary: e.target.value, pixApproved: false })} placeholder="Nome que aparece no banco" />
                  <label>Cidade do beneficiário</label>
                  <input className="search" maxLength={15} style={{ width: '100%', margin: '8px 0 18px' }} value={draft.pixCity || ''} onChange={(e) => setDraft({ ...draft, pixCity: e.target.value, pixApproved: false })} placeholder="Ex.: Jaguaruana" />
                  {pixError && <p role="alert" style={{ color: '#b42318', fontSize: 13, marginBottom: 12 }}>{pixError}</p>}
                  {pixQrCode && <div style={{ background: '#faf7fc', border: '1px solid #eadff2', borderRadius: 12, padding: 16, marginBottom: 18, textAlign: 'center' }}>
                    <strong>Prévia do QR Code PIX</strong>
                    <img src={pixQrCode} alt="QR Code PIX para conferência" style={{ display: 'block', width: 220, height: 220, margin: '12px auto' }} />
                    <small style={{ color: '#777' }}>Prévia administrativa. O QR Code só deverá ser exibido aos convidados após a aprovação.</small>
                  </div>}
                  {pixPayload && <div style={{ marginBottom: 18 }}>
                    <label>Código PIX Copia e Cola</label>
                    <textarea readOnly className="search" value={pixPayload} style={{ width: '100%', minHeight: 100, padding: 12, margin: '8px 0', overflowWrap: 'anywhere' }} />
                    <button type="button" className="open-project" onClick={async () => { try { await navigator.clipboard.writeText(pixPayload); alert('Código PIX copiado!') } catch { alert('Não foi possível copiar automaticamente. Selecione e copie o código.') } }}>Copiar código PIX</button>
                  </div>}
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, margin: '12px 0', cursor: 'pointer' }}>
                    <input type="checkbox" checked={Boolean(draft.pixApproved)} disabled={!draft.pixKey?.trim() || !draft.pixBeneficiary?.trim() || !draft.pixCity?.trim() || !pixQrCode} onChange={(e) => setDraft({ ...draft, pixApproved: e.target.checked })} />
                    <span>O cliente conferiu os dados e autorizou a exibição deste PIX no convite.</span>
                  </label>
                  <small style={{ display: 'block', color: '#946200', background: '#fff8e8', padding: 12, borderRadius: 8, marginBottom: 18 }}>
                    Atenção: esta aprovação manual não comprova que a chave pertence ao beneficiário. Confira os dados com o cliente antes de publicar.
                  </small>

                  <label>WhatsApp do dono da festa</label>
                  <input
                    type="tel"
                    className="search"
                    style={{ width: '100%', margin: '8px 0 6px' }}
                    value={draft.hostWhatsapp || ''}
                    onChange={(e) =>
                      setDraft({ ...draft, hostWhatsapp: e.target.value })
                    }
                    placeholder="Ex.: (88) 99999-9999"
                  />
                  <small style={{ display: 'block', color: '#777', marginBottom: 18 }}>
                    O convidado será direcionado para este número ao confirmar presença. Informe DDD e número.
                  </small>

                  <label>Máximo de acompanhantes por convidado</label>
                  <input
                    type="number"
                    min="0"
                    max="20"
                    className="search"
                    style={{ width: '100%', margin: '8px 0 6px' }}
                    value={draft.maxCompanions ?? 0}
                    onChange={(e) =>
                      setDraft({ ...draft, maxCompanions: Math.max(0, Math.min(20, Number(e.target.value) || 0)) })
                    }
                  />
                  <small style={{ display: 'block', color: '#777', marginBottom: 18 }}>
                    Use 0 se o convidado não puder levar acompanhantes.
                  </small>

                  <label>Mensagem para os convidados</label>
                  <textarea
                    className="search"
                    style={{
                      width: '100%',
                      minHeight: 110,
                      margin: '8px 0 18px',
                      padding: 12,
                    }}
                    value={draft.message}
                    onChange={(e) =>
                      setDraft({ ...draft, message: e.target.value })
                    }
                    placeholder="Escreva uma mensagem especial..."
                  />
                  <h3 style={{ margin: '12px 0', fontSize: 18 }}>
  ✨ Personalização visual
</h3>

<label>Cor do fundo</label>
<div style={{ display: 'flex', gap: 12, margin: '12px 0 20px', flexWrap: 'wrap' }}>
  {['#f9e9f1', '#eee7fa', '#e5f3eb', '#fff1d6', '#e3eff9', '#ffffff'].map((color) => (
    <button
      key={color}
      type="button"
      onClick={() => setDraft({ ...draft, backgroundColor: color })}
      style={{
        width: 38,
        height: 38,
        borderRadius: '50%',
        background: color,
        border: draft.backgroundColor === color ? '3px solid #8064a9' : '1px solid #ccc',
        cursor: 'pointer',
      }}
      aria-label={`Selecionar fundo ${color}`}
    />
  ))}
</div>

<label>Cor dos textos</label>
<input
  type="color"
  value={draft.textColor || '#8064a9'}
  onChange={(e) => setDraft({ ...draft, textColor: e.target.value })}
  style={{ display: 'block', width: 65, height: 42, margin: '8px 0 20px', cursor: 'pointer' }}
/>

<label>Estilo da fonte</label>
<select
  className="search"
  style={{ width: '100%', margin: '8px 0 18px' }}
  value={draft.fontStyle || 'Georgia'}
  onChange={(e) => setDraft({ ...draft, fontStyle: e.target.value })}
>
  <option value="Georgia">Elegante</option>
  <option value="Arial">Moderna</option>
  <option value="cursive">Manuscrita</option>
  <option value="serif">Clássica</option>
  <option value="sans-serif">Minimalista</option>
</select>

<label>Tamanho do título</label>
<select
  className="search"
  style={{ width: '100%', margin: '8px 0 18px' }}
  value={draft.titleSize || '27px'}
  onChange={(e) => setDraft({
     ...draft,
     titleSize: e.target.value,
     layout: {
       ...(draft.layout || {}),
       title: { ...getPosition('title'), size: Number.parseInt(e.target.value, 10) },
     },
   })}
>
  <option value="22px">Pequeno</option>
  <option value="27px">Médio</option>
  <option value="34px">Grande</option>
  <option value="40px">Extra grande</option>
</select>

                  <hr style={{ margin: '24px 0', borderColor: '#eee' }} />

                  <h3 style={{ fontSize: 18, marginBottom: 12 }}>
                    📷 Foto de fundo
                  </h3>

                  <label
                    htmlFor="background-upload"
                    className="primary-button"
                    style={{
                      display: 'inline-block',
                      cursor: 'pointer',
                      marginBottom: 12,
                    }}
                  >
                    Escolher foto do computador
                  </label>

                  <input
                    id="background-upload"
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) uploadBackground(file)
                      e.currentTarget.value = ''
                    }}
                  />

                  {draft.backgroundImage && (
                    <button
                      type="button"
                      className="open-project"
                      onClick={() =>
                        setDraft((previous) => ({
                          ...previous,
                          backgroundImage: '',
                          backgroundImageWidth: undefined,
                          backgroundImageHeight: undefined,
                        }))
                      }
                      style={{ display: 'block', marginBottom: 16 }}
                    >
                      Remover foto de fundo
                    </button>
                  )}
                  
<div style={{
  margin: '16px 0 20px',
  padding: 14,
  background: '#faf7fc',
  borderRadius: 12,
}}>
  <h3 style={{ fontSize: 17, marginBottom: 8 }}>
    🖼️ Escolher da minha Biblioteca
  </h3>

  <p style={{ fontSize: 13, color: '#777', marginBottom: 12 }}>
    Selecione um dos fundos publicados na sua Biblioteca.
  </p>

  <button
    type="button"
    className="open-project"
    onClick={() => setActive('Biblioteca')}
  >
    Abrir Biblioteca
  </button>

  {backgrounds.filter((item) => item.is_published).length > 0 && (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
      gap: 10,
      marginTop: 14,
    }}>
      {backgrounds
        .filter((item) => item.is_published)
        .map((item) => (
          <button
            type="button"
            key={item.id}
            onClick={() => chooseLibraryBackground(item)}
            style={{
              padding: 5,
              border: '1px solid #eadff2',
              borderRadius: 10,
              background: '#fff',
              cursor: 'pointer',
            }}
          >
            <img
              src={item.image_url}
              alt={item.name}
              style={{
                width: '100%',
                height: 115,
                objectFit: 'cover',
                borderRadius: 7,
              }}
            />
            <small style={{ display: 'block', marginTop: 5 }}>
              {item.name}
            </small>
          </button>
        ))}
    </div>
  )}
</div>


                  <hr style={{ margin: '24px 0', borderColor: '#eee' }} />

                  <h3 style={{ fontSize: 18, marginBottom: 12 }}>
                    ✨ Elementos decorativos
                  </h3>

                  <p style={{ fontSize: 13, marginBottom: 12 }}>
                    Escolha um elemento. Depois, arraste-o diretamente na prévia.
                  </p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {['🌸', '🌺', '🌷', '🦋', '♡', '♥', '✨', '⭐', '🎀', '🌿', '💍', '🕊️'].map((symbol) => (
                      <button
                        key={symbol}
                        type="button"
                        onClick={() => addDecoration(symbol)}
                        aria-label={`Adicionar elemento ${symbol}`}
                        style={{
                          fontSize: 25,
                          background: '#f7f2fa',
                          border: '1px solid #eadff2',
                          borderRadius: 10,
                          width: 48,
                          height: 48,
                          cursor: 'pointer',
                        }}
                      >
                        {symbol}
                      </button>
                    ))}
                  </div>

                  <div style={{ marginTop: 18, padding: 14, background: '#faf7fc', borderRadius: 12 }}>
                    <strong>Adicionar ao convite</strong>
                    <button type="button" className="open-project" onClick={addTextLayer} style={{ margin: '10px 8px 10px 0' }}>
                      ＋ Adicionar texto
                    </button>
                    <p style={{ fontSize: 12, color: '#777' }}>Selecione qualquer item na prévia para mover, girar, redimensionar ou excluir.</p>
                    {selectedLayer?.startsWith('text-') && (
                      <div style={{ marginTop: 12 }}>
                        <label>Editar texto selecionado</label>
                        <textarea
                          className="search"
                          value={(draft.extraTexts || []).find((item) => `text-${item.id}` === selectedLayer)?.text || ''}
                          onChange={(e) => {
                            const id = Number(selectedLayer.replace('text-', ''))
                            setDraft((previous) => ({
                              ...previous,
                              extraTexts: (previous.extraTexts || []).map((item) =>
                                item.id === id ? { ...item, text: e.target.value } : item
                              ),
                            }))
                          }}
                          style={{ width: '100%', minHeight: 70, marginTop: 8, padding: 10 }}
                        />
                      </div>
                    )}
                    {selectedLayer && (
                      <div style={{ marginTop: 12 }}>
                        <label>Tamanho do item selecionado</label>
                        <input type="range" min="10" max="100" value={
                          selectedLayer.startsWith('decor-')
                            ? (draft.decorations || []).find((d) => `decor-${d.id}` === selectedLayer)?.size || 42
                            : selectedLayer.startsWith('text-')
                              ? (draft.extraTexts || []).find((t) => `text-${t.id}` === selectedLayer)?.size || 20
                              : getPosition(selectedLayer).size
                        } onChange={(e) => updateSelectedLayer({ size: Number(e.target.value) })} style={{ width: '100%', margin: '10px 0' }} />
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button type="button" className="open-project" onClick={() => updateSelectedLayer({ rotation: (selectedLayer.startsWith('text-') ? ((draft.extraTexts || []).find((t) => `text-${t.id}` === selectedLayer)?.rotation || 0) : getPosition(selectedLayer).rotation) - 15 })}>↶ Girar</button>
                          <button type="button" className="open-project" onClick={() => updateSelectedLayer({ rotation: (selectedLayer.startsWith('text-') ? ((draft.extraTexts || []).find((t) => `text-${t.id}` === selectedLayer)?.rotation || 0) : getPosition(selectedLayer).rotation) + 15 })}>↷ Girar</button>
                          <button type="button" className="open-project" onClick={deleteSelectedLayer} style={{ color: '#b42318' }}>Excluir selecionado</button>
                        </div>
                      </div>
                    )}
                    <div style={{ marginTop: 12 }}>
                      <label>Restaurar item removido</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                        {Object.keys(defaultPositions).filter((id) => draft.layout?.[id]?.hidden).map((id) => (
                          <button type="button" className="open-project" key={id} onClick={() => restoreLayer(id)}>{id}</button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    className="primary-button"
                    onClick={saveProject}
                  >
                    ✓ Salvar convite
                  </button>
                </div>

                <div
                  className="stat-card"
                  style={{ display: 'block', flex: 1, minWidth: 240 }}
                >
                  <h2>Prévia do convite</h2>

                  <div
                    ref={previewRef}
                    onPointerMove={moveCanvasLayer}
                    onPointerUp={() => setDraggingLayer(null)}
                    onPointerCancel={() => setDraggingLayer(null)}
                    onPointerDown={() => setSelectedLayer(null)}
                    style={{
                      position: 'relative',
                      overflow: 'hidden',
                      backgroundColor: draft.backgroundImage ? '#fff' : (draft.backgroundColor || '#f9e9f1'),
                      backgroundImage: draft.backgroundImage ? `url("${draft.backgroundImage}")` : undefined,
                      backgroundSize: 'contain',
                      backgroundRepeat: 'no-repeat',
                      backgroundPosition: 'center',
                      borderRadius: 16,
                      width: '100%',
                      aspectRatio: draft.backgroundImageWidth && draft.backgroundImageHeight
                        ? `${draft.backgroundImageWidth} / ${draft.backgroundImageHeight}`
                        : undefined,
                      minHeight: draft.backgroundImage ? 0 : 520,
                      height: draft.backgroundImage ? 'auto' : 520,
                      touchAction: 'none',
                      isolation: 'isolate',
                      border: '1px solid #eee',
                    }}
                  >
                    {([
                      ['symbol', draft.symbol, 48],
                      ['eyebrow', 'VOCÊ É NOSSO CONVIDADO', 12],
                      ['title', draft.name, 27],
                      ['message', draft.message, 16],
                      ['date', draft.date ? `📅 ${draft.date}` : '', 15],
                      ['time', draft.time ? `🕒 ${draft.time}` : '', 15],
                      ['location', draft.location ? `📍 ${draft.location}` : '', 15],
                    ] as [string, string, number][]).map(([id, value, defaultSize]) => {
                      const position = getPosition(id)
                      if (!value || position.hidden) return null
                      const isSelected = selectedLayer === id
                      return (
                        <div
                          key={id}
                          onPointerDown={(event) => {
                            event.preventDefault()
                            event.stopPropagation()
                            setSelectedLayer(id)
                            setDraggingLayer(id)
                            previewRef.current?.setPointerCapture(event.pointerId)
                          }}
                          onClick={(event) => { event.stopPropagation(); setSelectedLayer(id) }}
                          style={{
                            position: 'absolute',
                            left: `${position.x}%`,
                            top: `${position.y}%`,
                            transform: `translate(-50%, -50%) rotate(${position.rotation}deg)`,
                            fontFamily: draft.fontStyle || 'Georgia',
                            fontSize: `${position.size || defaultSize}px`,
                            fontWeight: id === 'title' || id === 'date' || id === 'time' || id === 'location' ? 600 : 400,
                            color: draft.textColor || '#8064a9',
                            textAlign: 'center',
                            maxWidth: '90%',
                            whiteSpace: 'pre-wrap',
                            overflowWrap: 'anywhere',
                            cursor: draggingLayer === id ? 'grabbing' : 'grab',
                            userSelect: 'none',
                            padding: 5,
                            border: isSelected ? '2px dashed #8064a9' : '2px solid transparent',
                            borderRadius: 6,
                            zIndex: isSelected ? 20 : 2,
                            touchAction: 'none',
                          }}
                        >{value}</div>
                      )
                    })}
                    {(draft.extraTexts || []).map((item) => {
                      const id = `text-${item.id}`
                      return (
                        <div key={item.id}
                          onPointerDown={(event) => {
                            event.preventDefault(); event.stopPropagation()
                            setSelectedLayer(id); setDraggingLayer(id)
                            previewRef.current?.setPointerCapture(event.pointerId)
                          }}
                          style={{
                            position: 'absolute', left: `${item.x}%`, top: `${item.y}%`,
                            transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
                            fontSize: item.size, color: draft.textColor || '#8064a9',
                            maxWidth: '90%', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
                            cursor: 'grab', padding: 5, border: selectedLayer === id ? '2px dashed #8064a9' : '2px solid transparent',
                            borderRadius: 6, zIndex: 10, touchAction: 'none', userSelect: 'none',
                          }}
                        >{item.text}</div>
                      )
                    })}
                    {(draft.decorations || []).map((item) => {
                      const id = `decor-${item.id}`
                      return (
                        <div key={item.id}
                          onPointerDown={(event) => {
                            event.preventDefault(); event.stopPropagation()
                            setDraggingLayer(id); setSelectedLayer(id)
                            previewRef.current?.setPointerCapture(event.pointerId)
                          }}
                          onClick={(event) => { event.stopPropagation(); setSelectedLayer(id) }}
                          style={{
                            position: 'absolute', left: `${item.x}%`, top: `${item.y}%`,
                            transform: `translate(-50%, -50%) rotate(${item.rotation || 0}deg)`,
                            fontSize: item.size, lineHeight: 1, cursor: 'grab',
                            userSelect: 'none', touchAction: 'none',
                            outline: selectedLayer === id ? '2px dashed #8064a9' : 'none',
                            borderRadius: 8, padding: 4, zIndex: 15,
                          }}
                        >{item.symbol}</div>
                      )
                    })}
                  </div>

                  <p style={{ marginTop: 12, fontSize: 12 }}>
                    Esta é uma prévia inicial do seu convite.
                  </p>
                </div>
              </div>
            </section>
            ) : active === 'Relatórios' ? (
  <section>
    <button
      className="text-button"
      onClick={() => {
        setReportProject(null)
        setActive('Meus convites')
      }}
    >
      ← Voltar aos meus convites
    </button>

    {!reportProject ? (
      <>
        <div className="welcome">
          <div>
            <span className="eyebrow">ACOMPANHAMENTO DE PRESENÇA</span>
            <h1>Relatórios <span>✦</span></h1>
            <p>Escolha um convite para consultar as confirmações.</p>
          </div>
        </div>

        <div className="project-list">
          {projects.map((project) => (
            <div className="project-row" key={project.id}>
              <div className="project-symbol">{project.symbol}</div>
              <div className="project-details">
                <strong>{project.name}</strong>
                <span>{project.category}</span>
              </div>
              <button
                className="open-project"
                onClick={() => openReport(project)}
              >
                Ver relatório →
              </button>
            </div>
          ))}

          {projects.length === 0 && (
            <p>Você ainda não possui convites cadastrados.</p>
          )}
        </div>
      </>
    ) : (
      <>
        <div className="welcome">
          <div>
            <span className="eyebrow">RELATÓRIO DE PRESENÇA</span>
            <h1>{reportProject.name} <span>✦</span></h1>
            <p>Acompanhe as respostas dos convidados deste convite.</p>
          </div>
        </div>

        {reportLoading ? (
          <p>Carregando confirmações...</p>
        ) : reportError ? (
          <div className="stat-card">
            <p style={{ color: '#b42318' }}>{reportError}</p>
            <button
              className="open-project"
              onClick={() => openReport(reportProject)}
            >
              Tentar novamente
            </button>
          </div>
        ) : (
          <>
            {(() => {
              const confirmed = reportRsvps.filter(
                (item) => item.response === 'confirmed'
              )

              const declined = reportRsvps.filter(
                (item) => item.response === 'declined'
              )

              const companions = confirmed.reduce(
                (total, item) => total + Number(item.companions || 0),
                0
              )

              const totalPeople = confirmed.length + companions

              return (
                <>
                  <div className="stats">
                    <div className="stat-card">
                      <div className="stat-icon mint">✓</div>
                      <div>
                        <span>Confirmados</span>
                        <strong>{confirmed.length}</strong>
                      </div>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon peach">×</div>
                      <div>
                        <span>Recusados</span>
                        <strong>{declined.length}</strong>
                      </div>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon lavender">♧</div>
                      <div>
                        <span>Acompanhantes</span>
                        <strong>{companions}</strong>
                      </div>
                    </div>

                    <div className="stat-card">
                      <div className="stat-icon lavender">♙</div>
                      <div>
                        <span>Total de pessoas</span>
                        <strong>{totalPeople}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="section-heading">
                    <div>
                      <h2>Respostas dos convidados</h2>
                      <p>
                        {reportRsvps.length} resposta(s) registrada(s).
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        className="open-project"
                        onClick={exportReportCSV}
                        disabled={reportRsvps.length === 0}
                      >
                        ↓ Baixar CSV
                      </button>

                      <button
                        className="open-project"
                        onClick={printReport}
                      >
                        Imprimir
                      </button>

                      <button
                        className="open-project"
                        onClick={() => openReport(reportProject)}
                      >
                        Atualizar
                      </button>
                    </div>
                  </div>

                  <div className="project-list">
                    {reportRsvps.map((item) => (
                      <div
                        className="project-row"
                        key={item.id}
                        style={{ flexWrap: 'wrap' }}
                      >
                        <div className="project-symbol">
                          {item.response === 'confirmed' ? '✓' : '×'}
                        </div>

                        <div className="project-details">
                          <strong>{item.guest_name}</strong>
                          <span>
                            {item.response === 'confirmed'
                              ? 'Confirmou presença'
                              : 'Não poderá comparecer'}
                          </span>
                        </div>

                        <span>
                          {item.response === 'confirmed'
                            ? `${item.companions} acompanhante(s)`
                            : 'Sem acompanhantes'}
                        </span>

                        <small style={{ color: '#777' }}>
                          {new Date(item.created_at).toLocaleString('pt-BR')}
                        </small>

                        <span
                          className="draft-tag"
                          style={{
                            background: item.response === 'confirmed'
                              ? '#e8f6ed'
                              : '#fff0ed',
                            color: item.response === 'confirmed'
                              ? '#247a45'
                              : '#b42318',
                          }}
                        >
                          {item.response === 'confirmed'
                            ? 'Confirmado'
                            : 'Recusado'}
                        </span>
                      </div>
                    ))}

                    {reportRsvps.length === 0 && (
                      <div className="stat-card">
                        <p>
                          Ainda não há respostas registradas para este convite.
                        </p>
                        <small style={{ color: '#777' }}>
                          Quando os convidados confirmarem ou recusarem pelo
                          convite, as respostas aparecerão aqui.
                        </small>
                      </div>
                    )}
                  </div>

                  <p style={{ color: '#777', fontSize: 12, marginTop: 18 }}>
                    O total de pessoas considera somente convidados confirmados
                    e seus acompanhantes. Respostas recusadas não entram nessa
                    contagem.
                  </p>
                </>
              )
            })()}
          </>
        )}
      </>
    )}
  </section>
  

) : active === 'Biblioteca' ? (
  <section>
    <div className="welcome">
      <div>
        <span className="eyebrow">SEU ACERVO PRIVADO</span>
        <h1>Biblioteca de fundos <span>✦</span></h1>
        <p>Organize as imagens que você utiliza nos convites.</p>
      </div>
    </div>

    <div className="stat-card" style={{ display: 'block', marginBottom: 24 }}>
      <h2 style={{ marginBottom: 16 }}>＋ Adicionar novo fundo</h2>

      <form onSubmit={saveBackground}>
        <label>Nome do fundo</label>
        <input
          className="search"
          required
          value={backgroundName}
          onChange={(e) => setBackgroundName(e.target.value)}
          placeholder="Ex.: Flores delicadas"
          style={{ width: '100%', margin: '8px 0 16px' }}
        />

        <label>Descrição (opcional)</label>
        <textarea
          className="search"
          value={backgroundDescription}
          onChange={(e) => setBackgroundDescription(e.target.value)}
          placeholder="Descreva este fundo..."
          style={{ width: '100%', minHeight: 75, padding: 12, margin: '8px 0 16px' }}
        />

        <label>Categoria</label>
        <select
          className="search"
          value={backgroundCategory}
          onChange={(e) => setBackgroundCategory(e.target.value)}
          style={{ width: '100%', margin: '8px 0 16px' }}
        >
          {backgroundCategories.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>

        <label>Imagem do fundo</label>
        <input
          id="library-background-file"
          type="file"
          accept="image/*"
          required
          onChange={(e) => setBackgroundFile(e.target.files?.[0] || null)}
          style={{ display: 'block', margin: '10px 0 18px' }}
        />

        <button
          type="submit"
          className="primary-button"
          disabled={backgroundSaving}
        >
          {backgroundSaving ? 'Enviando imagem...' : 'Salvar fundo na Biblioteca'}
        </button>
      </form>
    </div>

    <div className="section-heading">
      <div>
        <h2>Meus fundos</h2>
        <p>{backgrounds.length} imagem(ns) cadastrada(s).</p>
      </div>

      <button className="open-project" onClick={() => loadBackgrounds()}>
        Atualizar
      </button>
    </div>

    <input
      className="search"
      placeholder="Buscar por nome ou categoria..."
      value={backgroundSearch}
      onChange={(e) => setBackgroundSearch(e.target.value)}
      style={{ width: '100%', marginBottom: 18 }}
    />

    {backgroundLoading ? (
      <p>Carregando sua Biblioteca...</p>
    ) : (
      <div className="template-grid">
        {backgrounds
          .filter((item) =>
            `${item.name} ${item.category}`
              .toLowerCase()
              .includes(backgroundSearch.toLowerCase())
          )
          .map((item) => (
            <div className="template-card" key={item.id}>
              <img
                src={item.image_url}
                alt={item.name}
                style={{
                  width: '100%',
                  height: 210,
                  objectFit: 'cover',
                  borderRadius: 12,
                }}
              />

              <div className="template-info">
                <div>
                  <strong>{item.name}</strong>
                  <span>{item.category}</span>
                  <span style={{
                    color: item.is_published ? '#247a45' : '#946200',
                    fontWeight: 600,
                  }}>
                    {item.is_published ? 'Publicado' : 'Rascunho'}
                  </span>
                </div>
              </div>

              {item.description && (
                <p style={{ padding: '0 12px', fontSize: 12, color: '#777' }}>
                  {item.description}
                </p>
              )}

              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 6,
                padding: 12,
              }}>
                <button
                  className="open-project"
                  onClick={() => editBackground(item)}
                >
                  Editar
                </button>

                <button
                  className="open-project"
                  onClick={() => toggleBackgroundPublication(item)}
                >
                  {item.is_published ? 'Retirar publicação' : 'Publicar'}
                </button>

                <button
                  className="open-project"
                  onClick={() => {
                    if (item.is_published) {
                      chooseLibraryBackground(item)
                      setActive('Editor')
                    } else {
                      alert('Publique o fundo antes de utilizá-lo no editor.')
                    }
                  }}
                >
                  Usar no convite
                </button>

                <button
                  className="open-project"
                  style={{ color: '#b42318' }}
                  onClick={() => deleteBackground(item)}
                >
                  Excluir
                </button>
              </div>
            </div>
          ))}

        {backgrounds.length === 0 && !backgroundLoading && (
          <p>Sua Biblioteca ainda está vazia. Adicione seu primeiro fundo acima.</p>
        )}
      </div>
    )}
  </section>




          ) : active === 'Início' ? (
            <>
              <section className="welcome">
                <div>
                  <span className="eyebrow">SEU ESPAÇO CRIATIVO</span>
                  <h1>Olá! Vamos criar algo especial? <span>✦</span></h1>
                  <p>Seu estúdio de criação de convites digitais está pronto.</p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => createProject()}
                >
                  <span>＋</span> Criar novo convite
                </button>
              </section>

              <section className="stats">
                <div className="stat-card">
                  <div className="stat-icon lavender">▧</div>
                  <div>
                    <span>Meus convites</span>
                    <strong>{projects.length}</strong>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon peach">✿</div>
                  <div>
                    <span>Templates disponíveis</span>
                    <strong>{templates.length}</strong>
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-icon mint">↗</div>
                  <div>
                    <span>Links publicados</span>
                    <strong>0</strong>
                  </div>
                </div>
              </section>

              <section className="quick-create">
                <div className="quick-text">
                  <span className="eyebrow">COMECE POR AQUI</span>
                  <h2>Seu próximo convite começa aqui.</h2>
                  <p>Escolha um modelo ou comece uma criação do zero.</p>
                  <button onClick={() => createProject()}>
                    Começar a criar <span>→</span>
                  </button>
                </div>

                <div className="decoration">
                  <div className="decor-card decor-one">✿</div>
                  <div className="decor-card decor-two">✦</div>
                  <div className="decor-card decor-three">♡</div>
                  <div className="decor-circle" />
                </div>
              </section>

              <section className="section-heading">
                <div>
                  <h2>Modelos para começar</h2>
                  <p>Inspire-se e personalize do seu jeito.</p>
                </div>
                <button
                  className="text-button"
                  onClick={() => setActive('Templates')}
                >
                  Ver todos →
                </button>
              </section>

              <div className="template-grid">
                {templates.map((item) => (
                  <button
                    className="template-card"
                    key={item.name}
                    onClick={() => createProject(item)}
                  >
                    <div className={`template-art ${item.color}`}>
                      <span className="art-symbol">{item.symbol}</span>
                      <div className="art-paper">
                        <span>VOCÊ É NOSSO CONVIDADO</span>
                        <strong>Uma celebração especial</strong>
                        <small>Esperamos por você!</small>
                      </div>
                    </div>

                    <div className="template-info">
                      <div>
                        <strong>{item.name}</strong>
                        <span>{item.category}</span>
                      </div>
                      <span className="template-arrow">↗</span>
                    </div>
                  </button>
                ))}
              </div>

              <footer>
                Meu Estúdio · Seu espaço para criar momentos especiais.
              </footer>
            </>

          ) : active === 'Meus convites' ? (
            <>
              <section className="welcome">
                <div>
                  <span className="eyebrow">SEUS PROJETOS</span>
                  <h1>Meus convites <span>✦</span></h1>
                  <p>Abra um convite para continuar editando.</p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => createProject()}
                >
                  ＋ Novo convite
                </button>
              </section>

              <div className="section-heading">
                <div>
                  <h2>Seus trabalhos</h2>
                  <p>{projects.length} convite(s) no painel.</p>
                </div>

                <input
                  className="search"
                  placeholder="Buscar convite..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="project-list">
                {filteredProjects.map((project) => (
                  <div className="project-row" key={project.id}>
                    <div className="project-symbol">{project.symbol}</div>

                    <div className="project-details">
                      <strong>{project.name}</strong>
                      <span>{project.category} · Rascunho</span>
                    </div>

                    <span className="draft-tag">Rascunho</span>

                    <button className="open-project" onClick={() => publishProject(project)}>{project.isPublished ? 'Copiar link' : 'Publicar'}</button>
<button
  className="open-project"
  onClick={() => openReport(project)}
>
  Relatório
</button>
                    <button
                      className="open-project"
                      onClick={() => openProject(project)}
                    >
                      Abrir →
                    </button>

                    <button
                      className="open-project"
                      onClick={() => deleteProject(project.id)}
                    >
                      Excluir
                    </button>
                  </div>
                ))}

                {filteredProjects.length === 0 && (
                  <p>Nenhum convite encontrado.</p>
                )}
              </div>
            </>

          ) : active === 'Templates' ? (
            <>
              <section className="welcome">
                <div>
                  <span className="eyebrow">GALERIA DE MODELOS</span>
                  <h1>Escolha seu modelo <span>✦</span></h1>
                  <p>Clique em um modelo para começar a personalizar.</p>
                </div>
              </section>

              <input
                className="search"
                placeholder="Buscar modelo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <div className="template-grid">
                {filteredTemplates.map((item) => (
                  <button
                    className="template-card"
                    key={item.name}
                    onClick={() => createProject(item)}
                  >
                    <div className={`template-art ${item.color}`}>
                      <span className="art-symbol">{item.symbol}</span>
                      <div className="art-paper">
                        <span>VOCÊ É NOSSO CONVIDADO</span>
                        <strong>Uma celebração especial</strong>
                        <small>Esperamos por você!</small>
                      </div>
                    </div>

                    <div className="template-info">
                      <div>
                        <strong>{item.name}</strong>
                        <span>{item.category}</span>
                      </div>
                      <span className="template-arrow">↗</span>
                    </div>
                  </button>
                ))}
              </div>
            </>

          ) : (
            <section className="welcome">
              <div>
                <span className="eyebrow">MEU ESTÚDIO</span>
                <h1>{active} <span>✦</span></h1>
                <p>Esta área será desenvolvida na próxima etapa.</p>
              </div>

              <button
                className="primary-button"
                onClick={() => setActive('Início')}
              >
                Voltar ao início
              </button>
            </section>
          )}

        </div>
      </section>
    </main>
  )
}
