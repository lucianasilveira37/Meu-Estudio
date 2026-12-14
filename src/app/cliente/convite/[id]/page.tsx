'use client'

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'

type Position = { x: number; y: number }

type Decoration = Position & {
  id: string
  symbol: string
  size: number
}

type ExtraText = Position & {
  id: string
  text: string
  size: number
  color: string
}

type Gift = {
  id: string
  name: string
  image_url?: string | null
  store_name?: string | null
  store_url?: string | null
  display_order?: number
  is_active?: boolean
}

type PendingGift = {
  tempId: string
  name: string
  imageFile: File | null
  imagePreview: string
  store_name: string | null
  store_url: string | null
}

type RSVP = {
  id: string
  guest_name: string
  companions: number
  response: string
  gift_preference: string | null
  created_at: string
}

type GiftSuggestion = {
  id: string
  category: string
  detail: string
}

type Background = {
  id: string
  name: string
  image_url: string | null
  category?: string | null
}

type LibraryAsset = {
  id: string
  name: string
  category: string
  theme: string | null
  description: string | null
  storage_path: string
  image_url: string
}

type Content = {
  name: string
  date: string
  time: string
  location: string
  address: string
  mapsUrl: string
  message: string
  hostWhatsapp: string
  allowCompanions: boolean
  maxCompanions: number
  backgroundColor: string
  backgroundImage: string
  backgroundAssetPath: string
  frameImage: string
  frameAssetPath: string
  fontStyle: string
  textColor: string
  positions: Record<string, Position>
  layout: Record<string, Position>
  fontSizes: Record<string, number>
  textColors: Record<string, string>
  textAlignments: Record<string, string>
  decorations: Decoration[]
  extraTexts: ExtraText[]
  giftSuggestions: GiftSuggestion[]
  [key: string]: unknown
}

type InvitationTemplate = {
  id: string
  name: string
  category: string
  invitation_type: string
  visual_category: string
  description: string | null
  template_content: Partial<Content>
}

const initialContent: Content = {
  name: '',
  date: '',
  time: '',
  location: '',
  address: '',
  mapsUrl: '',
  message: '',
  hostWhatsapp: '',
  allowCompanions: false,
  maxCompanions: 1,
  backgroundColor: '#fff8f5',
  backgroundImage: '',
  backgroundAssetPath: '',
  frameImage: '',
  frameAssetPath: '',
  fontStyle: 'serif',
  textColor: '#49352f',
  positions: {},
  layout: {},
  fontSizes: {},
  textColors: {},
  textAlignments: {},
  decorations: [],
  extraTexts: [],
  giftSuggestions: [],
}

const fields = [
  ['symbol', 'Símbolo'],
  ['eyebrow', 'Frase superior'],
  ['title', 'Título'],
  ['message', 'Mensagem'],
  ['date', 'Data'],
  ['time', 'Horário'],
  ['location', 'Local'],
  ['address', 'Endereço'],
  ['maps', 'Link do mapa'],
] as const

const emojis = ['🎀', '🌸', '✨', '💖', '🎉', '🦋', '🌷', '⭐', '🎂', '💕']

const defaultPositions: Record<string, Position> = {
  symbol: { x: 50, y: 9 },
  eyebrow: { x: 50, y: 20 },
  title: { x: 50, y: 31 },
  message: { x: 50, y: 43 },
  date: { x: 50, y: 57 },
  time: { x: 50, y: 65 },
  location: { x: 50, y: 73 },
  address: { x: 50, y: 81 },
  maps: { x: 50, y: 90 },
}

function EditorConviteContent() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const canvasRef = useRef<HTMLDivElement>(null)

  const dragRef = useRef<{
    type: 'field' | 'decoration' | 'extra'
    id: string
  } | null>(null)

  const isNew = params.id === 'novo'

  const [isTemplateMode, setIsTemplateMode] = useState(false)
  const [isUsingTemplate, setIsUsingTemplate] = useState(false)
  const [isModeReady, setIsModeReady] = useState(false)
  const [isPreviewMode, setIsPreviewMode] = useState(false)

  const [userId, setUserId] = useState('')
  const [invitationId, setInvitationId] = useState('')
  const [slug, setSlug] = useState('')

  const [content, setContent] = useState<Content>(initialContent)
  const [gifts, setGifts] = useState<Gift[]>([])
  const [pendingGifts, setPendingGifts] = useState<PendingGift[]>([])
  const [pendingGiftImageFile, setPendingGiftImageFile] =
    useState<File | null>(null)

  const [backgrounds, setBackgrounds] = useState<Background[]>([])
  const [libraryAssets, setLibraryAssets] = useState<LibraryAsset[]>([])
  const [libraryLoading, setLibraryLoading] = useState(false)
  const [selectedLibraryCategory, setSelectedLibraryCategory] =
    useState('Todas')
  const [selectedLibraryTheme, setSelectedLibraryTheme] =
    useState('Todos')

  const [templates, setTemplates] = useState<InvitationTemplate[]>([])
  const [templatesLoading, setTemplatesLoading] = useState(false)
  const [selectedInvitationType, setSelectedInvitationType] =
    useState('Todos')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [activeTab, setActiveTab] = useState('dados')
  const [selected, setSelected] = useState('title')
  const [selectedDecoration, setSelectedDecoration] = useState('')
  const [selectedExtra, setSelectedExtra] = useState('')

  const [giftName, setGiftName] = useState('')
  const [giftImage, setGiftImage] = useState('')
  const [uploadingGiftImage, setUploadingGiftImage] = useState(false)
  const [giftStore, setGiftStore] = useState('')
  const [giftUrl, setGiftUrl] = useState('')

  const [suggestionName, setSuggestionName] = useState('')
  const [suggestionSize, setSuggestionSize] = useState('')
  const [extraText, setExtraText] = useState('')

  const [templateName, setTemplateName] = useState('')
  const [templateInvitationType, setTemplateInvitationType] =
    useState('Casamento')
  const [templateVisualCategory, setTemplateVisualCategory] =
    useState('Templates completos')
  const [templateDescription, setTemplateDescription] = useState('')
  const [templateId, setTemplateId] = useState('')

  const [uploadingBackground, setUploadingBackground] = useState(false)

  const loadTemplates = useCallback(async () => {
    setTemplatesLoading(true)

    try {
      const { data, error: templatesError } = await supabase
        .from('invitation_templates')
        .select(
          'id, name, category, invitation_type, visual_category, description, template_content'
        )
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (templatesError) {
        setError(
          `Não foi possível carregar os templates: ${templatesError.message}`
        )
        setTemplates([])
        return
      }

      setTemplates((data || []) as InvitationTemplate[])
    } finally {
      setTemplatesLoading(false)
    }
  }, [supabase])

  const loadLibraryAssets = useCallback(async () => {
    setLibraryLoading(true)

    try {
      const { data: assetsData, error: assetsError } = await supabase
        .from('library_assets')
        .select('id, name, category, theme, description, storage_path')
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (assetsError) {
        console.error(
          'Erro ao carregar materiais da Biblioteca:',
          assetsError
        )
        setLibraryAssets([])
        return
      }

      const assetsWithUrls = (assetsData || []).map(asset => {
        const { data } = supabase.storage
          .from('biblioteca')
          .getPublicUrl(asset.storage_path)

        return {
          ...asset,
          image_url: data.publicUrl || '',
        }
      })

      setLibraryAssets(assetsWithUrls)
    } finally {
      setLibraryLoading(false)
    }
  }, [supabase])

  const getLibraryImageUrl = useCallback(
    async (path: string): Promise<string> => {
      if (!path) return ''

      const { data } = supabase.storage
        .from('biblioteca')
        .getPublicUrl(path)

      return data.publicUrl || ''
    },
    [supabase]
  )

  function applyLibraryAsset(asset: LibraryAsset) {
    const category = asset.category.trim().toLowerCase()

    if (category === 'fundos' || category === 'fundo') {
      setContent(current => ({
        ...current,
        backgroundImage: asset.image_url,
        backgroundAssetPath: asset.storage_path,
      }))

      setSuccess(`Fundo "${asset.name}" aplicado ao convite!`)
      setError('')
      return
    }

    if (category === 'molduras' || category === 'moldura') {
      setContent(current => ({
        ...current,
        frameImage: asset.image_url,
        frameAssetPath: asset.storage_path,
      }))

      setSuccess(`Moldura "${asset.name}" aplicada ao convite!`)
      setError('')
      return
    }

    setError(
      `A categoria "${asset.category}" ainda não possui uma aplicação definida no editor.`
    )
  }

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError || !authData.user) {
        router.replace('/login')
        return
      }

      setUserId(authData.user.id)

      await Promise.all([loadTemplates(), loadLibraryAssets()])

      if (isTemplateMode) {
        const { data: isAdmin, error: adminError } =
          await supabase.rpc('is_admin')

        if (adminError || !isAdmin) {
          setError('Apenas administradores podem criar templates.')
          return
        }
      }

      const { data: backgroundData } = await supabase
        .from('background_library')
        .select('id, name, image_url, category')
        .eq('is_published', true)
        .order('created_at', { ascending: false })

      setBackgrounds(backgroundData || [])

      if (
        (isTemplateMode || isUsingTemplate || isPreviewMode) &&
        templateId
      ) {
        const { data: template, error: templateError } = await supabase
          .from('invitation_templates')
          .select(
            'id, name, category, invitation_type, visual_category, description, template_content'
          )
          .eq('id', templateId)
          .maybeSingle()

        if (templateError || !template) {
          setError(templateError?.message || 'Template não encontrado.')
          return
        }

        setTemplateName(template.name)
        setTemplateInvitationType(template.invitation_type ?? 'Casamento')
        setTemplateVisualCategory(
          template.visual_category ?? 'Templates completos'
        )
        setTemplateDescription(template.description ?? '')

        const savedContent =
          template.template_content as Partial<Content>

        const savedBackgroundImage = savedContent.backgroundAssetPath
          ? await getLibraryImageUrl(
              String(savedContent.backgroundAssetPath)
            )
          : savedContent.backgroundImage || ''

        const savedFrameImage = savedContent.frameAssetPath
          ? await getLibraryImageUrl(String(savedContent.frameAssetPath))
          : savedContent.frameImage || ''

        setContent({
          ...initialContent,
          ...savedContent,
          backgroundImage: savedBackgroundImage,
          backgroundAssetPath: savedContent.backgroundAssetPath || '',
          frameImage: savedFrameImage,
          frameAssetPath: savedContent.frameAssetPath || '',
          positions: savedContent.positions || {},
          layout: savedContent.layout || {},
          fontSizes: savedContent.fontSizes || {},
          textColors: savedContent.textColors || {},
          textAlignments: savedContent.textAlignments || {},
          decorations: savedContent.decorations || [],
          extraTexts: savedContent.extraTexts || [],
          giftSuggestions: savedContent.giftSuggestions || [],
        })

        setInvitationId('')
        setSlug('')
        setGifts([])
        setPendingGifts([])
        setPendingGiftImageFile(null)
        setGiftImage('')
        return
      }

      if (isNew) {
        setContent(initialContent)
        setInvitationId('')
        setSlug('')
        setGifts([])
        setPendingGifts([])
        setPendingGiftImageFile(null)
        setGiftImage('')
        return
      }

      const { data: invitation, error: invitationError } =
        await supabase
          .from('invitations')
          .select(
            'id, slug, title, public_content, owner_id, is_published'
          )
          .eq('id', params.id)
          .maybeSingle()

      if (invitationError || !invitation) {
        setError(
          invitationError?.message ||
            'Convite não encontrado ou sem acesso.'
        )
        return
      }

      if (invitation.owner_id !== authData.user.id) {
        setError('Você não tem permissão para editar este convite.')
        return
      }

      const savedContent = invitation.public_content || {}

      const savedBackgroundImage = savedContent.backgroundAssetPath
        ? await getLibraryImageUrl(
            String(savedContent.backgroundAssetPath)
          )
        : savedContent.backgroundImage || ''

      const savedFrameImage = savedContent.frameAssetPath
        ? await getLibraryImageUrl(String(savedContent.frameAssetPath))
        : savedContent.frameImage || ''

      setInvitationId(invitation.id)
      setSlug(invitation.slug || '')

      setContent({
        ...initialContent,
        ...savedContent,
        backgroundImage: savedBackgroundImage,
        backgroundAssetPath: savedContent.backgroundAssetPath || '',
        frameImage: savedFrameImage,
        frameAssetPath: savedContent.frameAssetPath || '',
        positions: savedContent.positions || {},
        layout: savedContent.layout || {},
        fontSizes: savedContent.fontSizes || {},
        textColors: savedContent.textColors || {},
        textAlignments: savedContent.textAlignments || {},
        decorations: savedContent.decorations || [],
        extraTexts: savedContent.extraTexts || [],
        giftSuggestions: savedContent.giftSuggestions || [],
      })

      const { data: giftData, error: giftLoadError } = await supabase
        .from('gift_registry_items')
        .select(
          'id, name, image_url, store_name, store_url, display_order, is_active'
        )
        .eq('invitation_id', invitation.id)
        .order('display_order', { ascending: true })

      if (giftLoadError) {
        setError(
          `Não foi possível carregar os presentes: ${giftLoadError.message}`
        )
      }

      setGifts(giftData || [])
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar o editor.'
      )
    } finally {
      setLoading(false)
    }
  }, [
    supabase,
    router,
    isNew,
    params.id,
    isTemplateMode,
    isUsingTemplate,
    isPreviewMode,
    templateId,
    loadTemplates,
    loadLibraryAssets,
    getLibraryImageUrl,
  ])

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search)
    const mode = searchParams.get('mode')
    const currentTemplateId = searchParams.get('templateId')

    setIsTemplateMode(params.id === 'novo' && mode === 'template')
    setIsUsingTemplate(params.id === 'novo' && mode === 'use-template')
    setIsPreviewMode(params.id === 'novo' && mode === 'preview')
    setTemplateId(currentTemplateId || '')
    setIsModeReady(true)
  }, [params.id])

  useEffect(() => {
    if (isModeReady) {
      loadData()
    }
  }, [loadData, isModeReady])

  function updateContent<K extends keyof Content>(
    key: K,
    value: Content[K]
  ) {
    setContent(current => ({
      ...current,
      [key]: value,
    }))
  }

  function applyTemplate(template: InvitationTemplate) {
    const saved = template.template_content || {}

    const backgroundAsset = libraryAssets.find(
      asset => asset.storage_path === saved.backgroundAssetPath
    )

    const frameAsset = libraryAssets.find(
      asset => asset.storage_path === saved.frameAssetPath
    )

    setContent(current => ({
      ...current,
      ...saved,
      backgroundImage:
        backgroundAsset?.image_url ||
        saved.backgroundImage ||
        current.backgroundImage,
      backgroundAssetPath:
        saved.backgroundAssetPath ?? current.backgroundAssetPath,
      frameImage:
        frameAsset?.image_url ||
        saved.frameImage ||
        current.frameImage,
      frameAssetPath:
        saved.frameAssetPath ?? current.frameAssetPath,
      positions: saved.positions ?? current.positions,
      layout: saved.layout ?? current.layout,
      fontSizes: saved.fontSizes ?? current.fontSizes,
      textColors: saved.textColors ?? current.textColors,
      textAlignments: saved.textAlignments ?? current.textAlignments,
      decorations: saved.decorations ?? current.decorations,
      extraTexts: saved.extraTexts ?? current.extraTexts,
      giftSuggestions: saved.giftSuggestions ?? current.giftSuggestions,
    }))

    setSuccess(`Template "${template.name}" aplicado com sucesso!`)
  }

  function updatePosition(id: string, position: Position) {
    setContent(current => ({
      ...current,
      positions: {
        ...current.positions,
        [id]: position,
      },
      layout: {
        ...current.layout,
        [id]: position,
      },
    }))
  }

  function getPosition(id: string): Position {
    return (
      content.layout[id] ||
      content.positions[id] ||
      defaultPositions[id] ||
      { x: 50, y: 50 }
    )
  }

 
function getFieldText(id: string): string {
  switch (id) {
    case 'symbol':
      return '🎀'
    case 'eyebrow':
      return ''
    case 'title':
      return content.name || ''
    case 'message':
      return content.message || ''
    case 'date':
      return content.date ? `📅 ${content.date}` : ''
    case 'time':
      return content.time ? `🕒 ${content.time}` : ''
    case 'location':
      return content.location ? `📍 ${content.location}` : ''
    case 'address':
      return content.address || ''
    case 'maps':
      return content.mapsUrl ? 'Ver localização' : ''
    default:
      return ''
  }
}


  function startDrag(
    event: PointerEvent<HTMLDivElement>,
    type: 'field' | 'decoration' | 'extra',
    id: string
  ) {
    event.preventDefault()
    event.stopPropagation()

    dragRef.current = { type, id }

    if (type === 'field') setSelected(id)
    if (type === 'decoration') setSelectedDecoration(id)
    if (type === 'extra') setSelectedExtra(id)
  }

  function moveCanvas(event: PointerEvent<HTMLDivElement>) {
    if (!dragRef.current || !canvasRef.current) return

    const rect = canvasRef.current.getBoundingClientRect()

    const x = Math.max(
      3,
      Math.min(97, ((event.clientX - rect.left) / rect.width) * 100)
    )

    const y = Math.max(
      3,
      Math.min(97, ((event.clientY - rect.top) / rect.height) * 100)
    )

    const { type, id } = dragRef.current

    if (type === 'field') {
      updatePosition(id, { x, y })
    }

    if (type === 'decoration') {
      setContent(current => ({
        ...current,
        decorations: current.decorations.map(item =>
          item.id === id ? { ...item, x, y } : item
        ),
      }))
    }

    if (type === 'extra') {
      setContent(current => ({
        ...current,
        extraTexts: current.extraTexts.map(item =>
          item.id === id ? { ...item, x, y } : item
        ),
      }))
    }
  }

  function stopDrag() {
    dragRef.current = null
  }

  function addDecoration(symbol: string) {
    const item: Decoration = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      symbol,
      x: 50,
      y: 50,
      size: 38,
    }

    setContent(current => ({
      ...current,
      decorations: [...current.decorations, item],
    }))

    setSelectedDecoration(item.id)
    setSelectedExtra('')
  }

  function removeDecoration(id: string) {
    setContent(current => ({
      ...current,
      decorations: current.decorations.filter(item => item.id !== id),
    }))

    setSelectedDecoration('')
  }

  function addExtraText() {
    if (!extraText.trim()) return

    const item: ExtraText = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: extraText.trim(),
      x: 50,
      y: 50,
      size: 20,
      color: content.textColor,
    }

    setContent(current => ({
      ...current,
      extraTexts: [...current.extraTexts, item],
    }))

    setExtraText('')
    setSelectedExtra(item.id)
    setSelectedDecoration('')
  }

  function removeExtraText(id: string) {
    setContent(current => ({
      ...current,
      extraTexts: current.extraTexts.filter(item => item.id !== id),
    }))

    setSelectedExtra('')
  }

 
 async function uploadBackgroundImage(file: File | undefined) {
  if (!file) return

  if (!file.type.startsWith('image/')) {
    setError('Selecione um arquivo de imagem.')
    return
  }

  if (file.size > 50 * 1024 * 1024) {
    setError('A imagem deve ter no máximo 50 MB.')
    return
  }

  if (!userId) {
    setError('Faça login novamente para enviar a imagem.')
    return
  }

  setUploadingBackground(true)
  setError('')
  setSuccess('')

  try {
    const safeName = file.name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]/g, '-')

    const filePath =
      `${userId}/backgrounds/${Date.now()}-${safeName}`

    const { error: uploadError } = await supabase.storage
      .from('gift-images')
      .upload(filePath, file, {
        contentType: file.type,
        upsert: false,
      })

    if (uploadError) throw uploadError

    const { data } = supabase.storage
      .from('gift-images')
      .getPublicUrl(filePath)

    if (!data.publicUrl) {
      throw new Error('Não foi possível obter o endereço da imagem.')
    }

    setContent(current => ({
      ...current,
      backgroundImage: data.publicUrl,
      backgroundAssetPath: '',
    }))

    setSuccess(
      'Imagem de fundo enviada! Clique em Salvar alterações para gravar o convite.'
    )
  } catch (err) {
    console.error('Erro ao enviar fundo:', err)

    setError(
      err instanceof Error
        ? err.message
        : 'Não foi possível enviar a imagem de fundo.'
    )
  } finally {
    setUploadingBackground(false)
  }
}
 
 
 
  async function saveInvitation(publish = false) {
    if (!userId) {
      setError('Faça login novamente para salvar.')
      return
    }

    if (!isTemplateMode && !content.name.trim()) {
      setError('Informe o nome do evento antes de salvar.')
      setActiveTab('dados')
      return
    }

    if (isTemplateMode && !templateName.trim()) {
      setError('Informe o nome do template.')
      setActiveTab('dados')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      if (isTemplateMode) {
        const { data: isAdmin, error: adminError } =
          await supabase.rpc('is_admin')

        if (adminError || !isAdmin) {
          throw new Error(
            'Apenas administradores podem salvar templates.'
          )
        }

        const nextContent = {
          ...content,
          name: content.name.trim(),
          title: content.name.trim(),
        }

        const templateData = {
          name: templateName.trim(),
          category: templateVisualCategory,
          invitation_type: templateInvitationType,
          visual_category: templateVisualCategory,
          description: templateDescription.trim() || null,
          template_content: nextContent,
        }

        if (templateId) {
          const { error: templateError } = await supabase
            .from('invitation_templates')
            .update(templateData)
            .eq('id', templateId)

          if (templateError) throw templateError

          setSuccess('Template atualizado com sucesso!')
        } else {
          const { data, error: templateError } = await supabase
            .from('invitation_templates')
            .insert({
              ...templateData,
              is_active: true,
            })
            .select('id')
            .single()

          if (templateError || !data) {
            throw new Error(
              templateError?.message ||
                'Não foi possível salvar o template.'
            )
          }

          setTemplateId(data.id)
          setSuccess('Template salvo com sucesso!')
        }

        setContent(nextContent)
        return
      }

      const title = content.name.trim()

      const nextContent = {
        ...content,
        name: title,
        title,
      }

      const safeSlug =
        slug ||
        `${title
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')}-${Date.now().toString().slice(-5)}`

      let targetInvitationId = invitationId
      let createdInvitation = false

      if (targetInvitationId) {
        const updateData: Record<string, unknown> = {
          title,
          public_content: nextContent,
        }

        if (publish) updateData.is_published = true

        const { error: updateError } = await supabase
          .from('invitations')
          .update(updateData)
          .eq('id', targetInvitationId)
          .eq('owner_id', userId)

        if (updateError) throw updateError
      } else {
        const { data, error: insertError } = await supabase
          .from('invitations')
          .insert({
            owner_id: userId,
            title,
            slug: safeSlug,
            public_content: nextContent,
            is_published: publish,
          })
          .select('id, slug')
          .single()

        if (insertError || !data) {
          const errorMessage = insertError?.message || ''

          if (
            errorMessage.includes('limite do plano Convite Único')
          ) {
            throw new Error(
              'Você já utilizou seu convite do plano Convite Único. Para criar outro, será necessário contratar outro plano.'
            )
          }

          throw new Error(
            errorMessage || 'Não foi possível criar o convite.'
          )
        }

        targetInvitationId = data.id
        createdInvitation = true

        setInvitationId(data.id)
        setSlug(data.slug)
      }

      // Salva os presentes adicionados antes da criação do convite.
      let nextOrder = gifts.length

      for (const pendingGift of pendingGifts) {
        let imageUrl: string | null = null

        if (pendingGift.imageFile) {
          const file = pendingGift.imageFile

          const safeName = file.name
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-zA-Z0-9._-]/g, '-')

          const filePath =
            `${userId}/${targetInvitationId}/${Date.now()}-${safeName}`

          const { error: uploadError } = await supabase.storage
            .from('gift-images')
            .upload(filePath, file, {
              contentType: file.type,
              upsert: false,
            })

          if (uploadError) {
            throw new Error(
              `Erro ao enviar a foto de "${pendingGift.name}": ${uploadError.message}`
            )
          }

          const { data: publicData } = supabase.storage
            .from('gift-images')
            .getPublicUrl(filePath)

          imageUrl = publicData.publicUrl
        }

        const { data: savedGift, error: giftError } =
          await supabase
            .from('gift_registry_items')
            .insert({
              invitation_id: targetInvitationId,
              name: pendingGift.name,
              image_url: imageUrl,
              store_name: pendingGift.store_name,
              store_url: pendingGift.store_url,
              display_order: nextOrder,
              is_active: true,
            })
            .select(
              'id, name, image_url, store_name, store_url, display_order, is_active'
            )
            .single()

        if (giftError || !savedGift) {
          throw new Error(
            `O convite foi salvo, mas o presente "${pendingGift.name}" não foi salvo: ${
              giftError?.message || 'Erro desconhecido.'
            }`
          )
        }

        setGifts(current => [...current, savedGift])

        setPendingGifts(current =>
          current.filter(item => item.tempId !== pendingGift.tempId)
        )

        if (pendingGift.imagePreview.startsWith('blob:')) {
          URL.revokeObjectURL(pendingGift.imagePreview)
        }

        nextOrder++
      }

      setContent(nextContent)

      setSuccess(
        publish
          ? 'Convite publicado com sucesso!'
          : 'Convite salvo com sucesso!'
      )

      // Só muda de página depois que todos os presentes forem salvos.
      if (createdInvitation) {
        router.replace(`/cliente/convite/${targetInvitationId}`)
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Ocorreu um erro ao salvar.'
      )
    } finally {
      setSaving(false)
    }
  }

 async function uploadGiftImage(file: File | undefined) {
  if (!file) return

  if (!file.type.startsWith('image/')) {
    setError('Selecione um arquivo de imagem.')
    return
  }

  if (file.size > 50 * 1024 * 1024) {
    setError('A imagem deve ter no máximo 50 MB.')
    return
  }

  setError('')
  setSuccess('')

  // Convite ainda não salvo
  if (!invitationId) {
    try {
      const previewUrl = URL.createObjectURL(file)

      setPendingGiftImageFile(file)
      setGiftImage(previewUrl)

      setSuccess('Foto selecionada! Ela será enviada quando você salvar o convite.')
    } catch (err) {
      console.error('Erro ao criar pré-visualização:', err)
      setError('Não foi possível exibir a imagem selecionada.')
    }

    return
  }

  if (!userId) {
    setError('Faça login novamente para enviar a foto.')
    return
  }

  setUploadingGiftImage(true)

  try {
    const safeName = file.name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]/g, '-')

    const filePath =
      `${userId}/${invitationId}/${Date.now()}-${safeName}`

    const { error: uploadError } = await supabase.storage
      .from('gift-images')
      .upload(filePath, file, {
        contentType: file.type,
        upsert: false,
      })

    if (uploadError) throw uploadError

    const { data } = supabase.storage
      .from('gift-images')
      .getPublicUrl(filePath)

    setGiftImage(data.publicUrl)
    setPendingGiftImageFile(null)

    setSuccess('Foto enviada! Agora você pode adicionar o presente.')
  } catch (err) {
    console.error('Erro ao enviar imagem:', err)

    setError(
      err instanceof Error
        ? err.message
        : 'Não foi possível enviar a imagem.'
    )
  } finally {
    setUploadingGiftImage(false)
  }
}

  async function addGift() {
    if (!giftName.trim()) {
      setError('Informe o nome do presente.')
      return
    }

    if (uploadingGiftImage) {
      setError('Aguarde o envio da imagem terminar.')
      return
    }

    // Convite novo: guarda o presente temporariamente.
    if (!invitationId) {
      const newGift: PendingGift = {
        tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: giftName.trim(),
        imageFile: pendingGiftImageFile,
        imagePreview: giftImage,
        store_name: giftStore.trim() || null,
        store_url: giftUrl.trim() || null,
      }

      setPendingGifts(current => [...current, newGift])

      setGiftName('')
      setGiftImage('')
      setPendingGiftImageFile(null)
      setGiftStore('')
      setGiftUrl('')

      setSuccess(
        'Presente adicionado! Ele será salvo junto com o convite.'
      )
      setError('')
      return
    }

    const { data, error: giftError } = await supabase
      .from('gift_registry_items')
      .insert({
        invitation_id: invitationId,
        name: giftName.trim(),
        image_url: giftImage.trim() || null,
        store_name: giftStore.trim() || null,
        store_url: giftUrl.trim() || null,
        display_order: gifts.length,
        is_active: true,
      })
      .select(
        'id, name, image_url, store_name, store_url, display_order, is_active'
      )
      .single()

    if (giftError || !data) {
      setError(
        giftError?.message || 'Não foi possível adicionar o presente.'
      )
      return
    }

    if (giftImage.startsWith('blob:')) {
      URL.revokeObjectURL(giftImage)
    }

    setGifts(current => [...current, data])
    setGiftName('')
    setGiftImage('')
    setPendingGiftImageFile(null)
    setGiftStore('')
    setGiftUrl('')
    setSuccess('Presente adicionado.')
    setError('')
  }

  async function deleteGift(id: string) {
    const { error: deleteError } = await supabase
      .from('gift_registry_items')
      .delete()
      .eq('id', id)
      .eq('invitation_id', invitationId)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    setGifts(current => current.filter(gift => gift.id !== id))
  }

  function deletePendingGift(tempId: string) {
    const gift = pendingGifts.find(item => item.tempId === tempId)

    if (gift?.imagePreview.startsWith('blob:')) {
      URL.revokeObjectURL(gift.imagePreview)
    }

    setPendingGifts(current =>
      current.filter(item => item.tempId !== tempId)
    )
  }

  function addGiftSuggestion() {
    const name = suggestionName.trim()
    const size = suggestionSize.trim()

    if (!name) {
      setError('Informe o nome da sugestão.')
      return
    }

    if (!size) {
      setError('Informe o tamanho ou detalhe.')
      return
    }

    const newSuggestion: GiftSuggestion = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      category: name,
      detail: `Tamanho: ${size}`,
    }

    setContent(current => ({
      ...current,
      giftSuggestions: [
        ...(current.giftSuggestions || []),
        newSuggestion,
      ],
    }))

    setSuggestionName('')
    setSuggestionSize('')
    setError('')
    setSuccess(
      'Sugestão adicionada. Clique em Salvar alterações para gravar.'
    )
  }

  function deleteGiftSuggestion(id: string) {
    setContent(current => ({
      ...current,
      giftSuggestions: (current.giftSuggestions || []).filter(
        item => item.id !== id
      ),
    }))
  }

  function changeSelectedPosition(
    axis: 'x' | 'y',
    value: number
  ) {
    if (selectedDecoration) {
      setContent(current => ({
        ...current,
        decorations: current.decorations.map(item =>
          item.id === selectedDecoration
            ? { ...item, [axis]: value }
            : item
        ),
      }))
      return
    }

    if (selectedExtra) {
      setContent(current => ({
        ...current,
        extraTexts: current.extraTexts.map(item =>
          item.id === selectedExtra
            ? { ...item, [axis]: value }
            : item
        ),
      }))
      return
    }

    const position = getPosition(selected)

    updatePosition(selected, {
      ...position,
      [axis]: value,
    })
  }

  function changeSelectedSize(value: number) {
    if (selectedDecoration) {
      setContent(current => ({
        ...current,
        decorations: current.decorations.map(item =>
          item.id === selectedDecoration
            ? { ...item, size: value }
            : item
        ),
      }))
    } else if (selectedExtra) {
      setContent(current => ({
        ...current,
        extraTexts: current.extraTexts.map(item =>
          item.id === selectedExtra
            ? { ...item, size: value }
            : item
        ),
      }))
    } else {
      updateContent('fontSizes', {
        ...content.fontSizes,
        [selected]: value,
      })
    }
  }

  const selectedDecorationItem = content.decorations.find(
    item => item.id === selectedDecoration
  )

  const selectedExtraItem = content.extraTexts.find(
    item => item.id === selectedExtra
  )

  const selectedPosition = selectedDecorationItem
    ? selectedDecorationItem
    : selectedExtraItem
      ? selectedExtraItem
      : getPosition(selected)

  const selectedSize =
    selectedDecorationItem?.size ??
    selectedExtraItem?.size ??
    content.fontSizes[selected] ??
    22

  const selectedColor =
    selectedExtraItem?.color ??
    content.textColors[selected] ??
    content.textColor

  const availableInvitationTypes = Array.from(
    new Set(
      templates
        .map(template => template.invitation_type)
        .filter(Boolean)
    )
  )

  const filteredTemplates = templates.filter(
    template =>
      selectedInvitationType === 'Todos' ||
      template.invitation_type === selectedInvitationType
  )

  const filteredLibraryAssets = libraryAssets.filter(asset => {
    const matchesCategory =
      selectedLibraryCategory === 'Todas' ||
      asset.category === selectedLibraryCategory

    const matchesTheme =
      selectedLibraryTheme === 'Todos' ||
      asset.theme === selectedLibraryTheme

    return matchesCategory && matchesTheme
  })

  const libraryCategories = Array.from(
    new Set(
      libraryAssets
        .map(asset => asset.category)
        .filter(Boolean)
    )
  )

  const libraryThemes = [
    'Casamento',
    'Festa de 15 anos',
    'Chá de bebê',
    'Aniversário infantil',
    'Aniversário adulto',
    'Formatura',
    'Batizado',
    'Chá revelação',
    'Eventos especiais',
    'Outros',
  ]

  const styles: Record<string, CSSProperties> = {
    page: {
      minHeight: '100vh',
      background: '#faf7fc',
      color: '#29252d',
      padding: 20,
      fontFamily: 'Arial, sans-serif',
    },
    header: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 12,
      flexWrap: 'wrap',
      marginBottom: 20,
    },
    button: {
      border: 'none',
      borderRadius: 9,
      padding: '11px 16px',
      background: '#76569f',
      color: 'white',
      cursor: 'pointer',
      fontWeight: 600,
    },
    secondaryButton: {
      border: '1px solid #e9e2ee',
      borderRadius: 9,
      padding: '10px 14px',
      background: 'white',
      color: '#29252d',
      cursor: 'pointer',
    },
    layout: {
      display: 'grid',
      gridTemplateColumns:
        'minmax(280px, 360px) minmax(280px, 1fr)',
      gap: 20,
      alignItems: 'start',
    },
    panel: {
      background: 'white',
      padding: 18,
      borderRadius: 14,
      boxShadow: '0 2px 12px #0000000c',
      marginBottom: 15,
    },
    input: {
      width: '100%',
      padding: 11,
      border: '1px solid #e9e2ee',
      borderRadius: 8,
      marginTop: 6,
      marginBottom: 12,
      boxSizing: 'border-box',
      fontSize: 14,
    },
    label: {
      display: 'block',
      fontSize: 13,
      fontWeight: 600,
    },
    subheading: {
      fontSize: 16,
      marginTop: 0,
      marginBottom: 12,
    },
    canvasWrap: {
      display: 'flex',
      justifyContent: 'center',
      background: '#f0e9f8',
      borderRadius: 14,
      padding: 16,
      overflow: 'hidden',
    },
    canvas: {
      width: '100%',
      maxWidth: 440,
      aspectRatio: '9 / 16',
      position: 'relative',
      overflow: 'hidden',
      borderRadius: 12,
      backgroundColor: content.backgroundColor,
      backgroundImage: content.backgroundImage
        ? `url("${content.backgroundImage}")`
        : undefined,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      boxShadow: '0 5px 20px #00000020',
      touchAction: 'none',
    },
    tab: {
      border: '1px solid #e9e2ee',
      borderRadius: 8,
      padding: '9px 11px',
      background: 'white',
      cursor: 'pointer',
    },
    selectedTab: {
      border: '1px solid #76569f',
      borderRadius: 8,
      padding: '9px 11px',
      background: '#f0e9f8',
      cursor: 'pointer',
    },
  }

  if (loading) {
    return <main style={styles.page}>Carregando editor...</main>
  }

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1 style={{ margin: 0, fontSize: 25 }}>
            Editor de convite
          </h1>

          <p
            style={{
              margin: '5px 0 0',
              color: '#716978',
              fontSize: 13,
            }}
          >
            Monte seu convite e arraste os elementos para posicioná-los.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            style={styles.secondaryButton}
            onClick={() =>
              router.push(isTemplateMode ? '/admin' : '/cliente')
            }
          >
            Voltar ao painel
          </button>

          {!isPreviewMode && (
            <button
              type="button"
              style={styles.button}
              disabled={saving}
              onClick={() => saveInvitation(false)}
            >
              {saving
                ? 'Salvando...'
                : isTemplateMode
                  ? 'Salvar template'
                  : 'Salvar alterações'}
            </button>
          )}

          {!isTemplateMode && (
            <button
              type="button"
              style={{ ...styles.button, background: '#604181' }}
              disabled={saving}
              onClick={() => saveInvitation(true)}
            >
              Publicar convite
            </button>
          )}
        </div>
      </header>

      {error && (
        <div
          style={{
            background: '#f8eaf1',
            color: '#604181',
            padding: 12,
            borderRadius: 8,
            marginBottom: 14,
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          style={{
            background: '#f0e9f8',
            color: '#604181',
            padding: 12,
            borderRadius: 8,
            marginBottom: 14,
          }}
        >
          {success}
        </div>
      )}

      <div style={styles.layout}>
        <section>
          <div style={styles.panel}>
            <div
              style={{
                display: 'flex',
                gap: 6,
                flexWrap: 'wrap',
                marginBottom: 18,
              }}
            >
              {[
                ['dados', 'Dados'],
                ['aparencia', 'Aparência'],
                ['elementos', 'Elementos'],
                ['presentes', 'Presentes'],
                ['pix', 'PIX'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  style={
                    activeTab === id ? styles.selectedTab : styles.tab
                  }
                  onClick={() => setActiveTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            {activeTab === 'dados' && (
              <>
                {isTemplateMode && (
                  <>
                    <h3 style={styles.subheading}>
                      Informações do template
                    </h3>

                    <label style={styles.label}>Nome do template</label>
                    <input
                      style={styles.input}
                      value={templateName}
                      onChange={e => setTemplateName(e.target.value)}
                      placeholder="Ex.: Casamento elegante"
                    />

                    <label style={styles.label}>Tipo de convite</label>
                    <select
                      style={styles.input}
                      value={templateInvitationType}
                      onChange={e =>
                        setTemplateInvitationType(e.target.value)
                      }
                    >
                      <option value="Casamento">Casamento</option>
                      <option value="Aniversário">Aniversário</option>
                      <option value="Chá de bebê">Chá de bebê</option>
                      <option value="Infantil">Infantil</option>
                      <option value="Formatura">Formatura</option>
                      <option value="15 anos">15 anos</option>
                      <option value="Outros">Outros</option>
                    </select>

                    <label style={styles.label}>Categoria visual</label>
                    <select
                      style={styles.input}
                      value={templateVisualCategory}
                      onChange={e =>
                        setTemplateVisualCategory(e.target.value)
                      }
                    >
                      <option value="Templates completos">
                        Templates completos
                      </option>
                      <option value="Molduras">Molduras</option>
                      <option value="Fundos">Fundos</option>
                      <option value="Elementos">Elementos</option>
                    </select>

                    <label style={styles.label}>Descrição</label>
                    <textarea
                      style={{
                        ...styles.input,
                        minHeight: 80,
                        resize: 'vertical',
                      }}
                      value={templateDescription}
                      onChange={e =>
                        setTemplateDescription(e.target.value)
                      }
                      placeholder="Descreva este modelo de convite..."
                    />

                    <div style={{ marginBottom: 20 }} />
                  </>
                )}

                <h3 style={styles.subheading}>
                  Informações do evento
                </h3>

                <label style={styles.label}>Nome do evento</label>
                <input
                  style={styles.input}
                  value={content.name}
                  onChange={e => updateContent('name', e.target.value)}
                  placeholder="Ex.: Aniversário da Maria"
                />

                <label style={styles.label}>Data</label>
                <input
                  style={styles.input}
                  value={content.date}
                  onChange={e => updateContent('date', e.target.value)}
                  placeholder="Ex.: 20 de dezembro"
                />

                <label style={styles.label}>Horário</label>
                <input
                  style={styles.input}
                  value={content.time}
                  onChange={e => updateContent('time', e.target.value)}
                  placeholder="Ex.: 16 horas"
                />

                <label style={styles.label}>Local</label>
                <input
                  style={styles.input}
                  value={content.location}
                  onChange={e => updateContent('location', e.target.value)}
                  placeholder="Nome do local"
                />

                <label style={styles.label}>Endereço</label>
                <input
                  style={styles.input}
                  value={content.address}
                  onChange={e => updateContent('address', e.target.value)}
                  placeholder="Endereço completo"
                />

                <label style={styles.label}>Link do mapa</label>
                <input
                  style={styles.input}
                  value={content.mapsUrl}
                  onChange={e => updateContent('mapsUrl', e.target.value)}
                  placeholder="https://maps.google.com/..."
                />

                <label style={styles.label}>Mensagem do convite</label>
                <textarea
                  style={{
                    ...styles.input,
                    minHeight: 90,
                    resize: 'vertical',
                  }}
                  value={content.message}
                  onChange={e => updateContent('message', e.target.value)}
                  placeholder="Escreva uma mensagem especial..."
                />

                <label style={styles.label}>WhatsApp para contato</label>
                <input
                  style={styles.input}
                  value={content.hostWhatsapp}
                  onChange={e =>
                    updateContent('hostWhatsapp', e.target.value)
                  }
                  placeholder="Número com DDD"
                />

                <label
                  style={{
                    ...styles.label,
                    marginBottom: 10,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={content.allowCompanions}
                    onChange={e =>
                      updateContent(
                        'allowCompanions',
                        e.target.checked
                      )
                    }
                  />{' '}
                  Permitir acompanhantes
                </label>

                {content.allowCompanions && (
                  <>
                    <label style={styles.label}>
                      Máximo de acompanhantes
                    </label>
                    <input
                      style={styles.input}
                      type="number"
                      min={0}
                      max={20}
                      value={content.maxCompanions}
                      onChange={e =>
                        updateContent(
                          'maxCompanions',
                          Math.max(0, Number(e.target.value))
                        )
                      }
                    />
                  </>
                )}
              </>
            )}

            {activeTab === 'aparencia' && (
              <>
                <h3 style={styles.subheading}>
                  Aparência do convite
                </h3>

                <label style={styles.label}>Cor de fundo</label>
                <input
                  style={{ ...styles.input, height: 45 }}
                  type="color"
                  value={content.backgroundColor}
                  onChange={e =>
                    updateContent('backgroundColor', e.target.value)
                  }
                />

                <label style={styles.label}>Cor dos textos</label>
                <input
                  style={{ ...styles.input, height: 45 }}
                  type="color"
                  value={content.textColor}
                  onChange={e =>
                    updateContent('textColor', e.target.value)
                  }
                />


                <h3 style={{ ...styles.subheading, marginTop: 22 }}>
  Enviar imagem do computador
</h3>

<label style={styles.label}>
  Escolha uma imagem para usar como fundo
</label>

<input
  type="file"
  accept="image/*"
  style={styles.input}
  disabled={uploadingBackground}
  onChange={e => {
    const file = e.target.files?.[0]
    uploadBackgroundImage(file)
    e.target.value = ''
  }}
/>

{uploadingBackground && (
  <p style={{ fontSize: 13, color: '#76569f' }}>
    Enviando imagem de fundo...
  </p>
)}

{content.backgroundImage && (
  <div style={{ marginBottom: 15 }}>
    <img
      src={content.backgroundImage}
      alt="Prévia do fundo"
      style={{
        width: '100%',
        maxHeight: 180,
        objectFit: 'cover',
        borderRadius: 8,
        border: '1px solid #e9e2ee',
      }}
    />

    <button
      type="button"
      style={{
        ...styles.secondaryButton,
        marginTop: 8,
      }}
      onClick={() => {
        setContent(current => ({
          ...current,
          backgroundImage: '',
          backgroundAssetPath: '',
        }))
      }}
    >
      Remover imagem de fundo
    </button>
  </div>
)}

                <label style={styles.label}>Estilo da fonte</label>
                <select
                  style={styles.input}
                  value={content.fontStyle}
                  onChange={e =>
                    updateContent('fontStyle', e.target.value)
                  }
                >
                  <option value="serif">Elegante</option>
                  <option value="sans-serif">Moderna</option>
                  <option value="cursive">Decorativa</option>
                </select>

                <button
                  type="button"
                  style={styles.secondaryButton}
                  onClick={() =>
                    updateContent('backgroundImage', '')
                  }
                >
                  Usar apenas cor
                </button>

                <h3
                  style={{
                    ...styles.subheading,
                    marginTop: 22,
                  }}
                >
                  Fundos disponíveis
                </h3>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 9,
                    marginTop: 12,
                  }}
                >
                  {backgrounds.map(background => (
                    <button
                      key={background.id}
                      type="button"
                      onClick={() => {
                        setContent(current => ({
                          ...current,
                          backgroundImage: background.image_url || '',
                          backgroundAssetPath: '',
                        }))
                      }}
                      style={{
                        padding: 5,
                        borderRadius: 8,
                        border:
                          content.backgroundImage === background.image_url
                            ? '3px solid #76569f'
                            : '1px solid #e9e2ee',
                        background: 'white',
                        cursor: 'pointer',
                      }}
                    >
                      {background.image_url ? (
                        <img
                          src={background.image_url}
                          alt={background.name}
                          style={{
                            width: '100%',
                            height: 90,
                            objectFit: 'cover',
                            borderRadius: 5,
                          }}
                        />
                      ) : (
                        <div style={{ height: 90 }}>Sem imagem</div>
                      )}

                      <small>{background.name}</small>
                    </button>
                  ))}
                </div>
              </>
            )}

            {activeTab === 'elementos' && (
              <>
                <h3 style={styles.subheading}>Adicionar enfeites</h3>

                <p style={{ fontSize: 13, color: '#716978' }}>
                  Escolha um símbolo e depois arraste no convite.
                </p>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  {emojis.map(emoji => (
                    <button
                      key={emoji}
                      type="button"
                      style={{
                        ...styles.secondaryButton,
                        fontSize: 25,
                        padding: 8,
                      }}
                      onClick={() => addDecoration(emoji)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                <hr
                  style={{
                    border: 0,
                    borderTop: '1px solid #e9e2ee',
                    margin: '18px 0',
                  }}
                />

                <h3 style={styles.subheading}>
                  Materiais da Biblioteca
                </h3>

                <p style={{ fontSize: 13, color: '#716978' }}>
                  Escolha um fundo ou uma moldura para aplicar
                  diretamente ao convite.
                </p>

                <label style={styles.label}>Categoria</label>
                <select
                  style={styles.input}
                  value={selectedLibraryCategory}
                  onChange={e =>
                    setSelectedLibraryCategory(e.target.value)
                  }
                >
                  <option value="Todas">Todas as categorias</option>
                  {libraryCategories.map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>

                <label style={styles.label}>Tema do material</label>
                <select
                  style={styles.input}
                  value={selectedLibraryTheme}
                  onChange={e => setSelectedLibraryTheme(e.target.value)}
                >
                  <option value="Todos">Todos os temas</option>
                  {libraryThemes.map(theme => (
                    <option key={theme} value={theme}>
                      {theme}
                    </option>
                  ))}
                </select>

                {libraryLoading ? (
                  <p style={{ fontSize: 13 }}>
                    Carregando materiais...
                  </p>
                ) : filteredLibraryAssets.length === 0 ? (
                  <p
                    style={{
                      fontSize: 13,
                      color: '#716978',
                    }}
                  >
                    Nenhum material encontrado nesta categoria.
                  </p>
                ) : (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 10,
                      marginBottom: 12,
                    }}
                  >
                    {filteredLibraryAssets.map(asset => (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => applyLibraryAsset(asset)}
                        style={{
                          padding: 8,
                          borderRadius: 9,
                          border: '1px solid #e9e2ee',
                          background: 'white',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        {asset.image_url ? (
                          <img
                            src={asset.image_url}
                            alt={asset.name}
                            style={{
                              width: '100%',
                              height: 110,
                              objectFit: 'cover',
                              borderRadius: 6,
                            }}
                          />
                        ) : (
                          <div style={{ height: 110 }}>
                            Imagem indisponível
                          </div>
                        )}

                        <span
                          style={{
                            display: 'block',
                            marginTop: 7,
                            color: '#76569f',
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          Aplicar ao convite
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    flexWrap: 'wrap',
                    marginBottom: 18,
                  }}
                >
                  <button
                    type="button"
                    style={styles.secondaryButton}
                    onClick={() =>
                      setContent(current => ({
                        ...current,
                        backgroundImage: '',
                        backgroundAssetPath: '',
                      }))
                    }
                  >
                    Remover fundo da Biblioteca
                  </button>

                  <button
                    type="button"
                    style={styles.secondaryButton}
                    onClick={() => {
                      setContent(current => ({
                        ...current,
                        frameImage: '',
                        frameAssetPath: '',
                      }))
                      setSuccess('Moldura removida.')
                    }}
                  >
                    Remover moldura
                  </button>
                </div>

                <hr
                  style={{
                    border: 0,
                    borderTop: '1px solid #e9e2ee',
                    margin: '18px 0',
                  }}
                />

                <h3 style={styles.subheading}>Adicionar texto livre</h3>

                <textarea
                  style={{
                    ...styles.input,
                    minHeight: 65,
                  }}
                  value={extraText}
                  onChange={e => setExtraText(e.target.value)}
                  placeholder="Digite um texto para colocar no convite"
                />

                <button
                  type="button"
                  style={styles.button}
                  onClick={addExtraText}
                >
                  Adicionar texto
                </button>

                <hr
                  style={{
                    border: 0,
                    borderTop: '1px solid #e9e2ee',
                    margin: '18px 0',
                  }}
                />

                <h3 style={styles.subheading}>
                  Elemento selecionado
                </h3>

                <label style={styles.label}>Posição horizontal</label>
                <input
                  style={styles.input}
                  type="range"
                  min={3}
                  max={97}
                  value={selectedPosition.x}
                  onChange={e =>
                    changeSelectedPosition('x', Number(e.target.value))
                  }
                />

                <label style={styles.label}>Posição vertical</label>
                <input
                  style={styles.input}
                  type="range"
                  min={3}
                  max={97}
                  value={selectedPosition.y}
                  onChange={e =>
                    changeSelectedPosition('y', Number(e.target.value))
                  }
                />

                <label style={styles.label}>Tamanho</label>
                <input
                  style={styles.input}
                  type="range"
                  min={12}
                  max={80}
                  value={selectedSize}
                  onChange={e =>
                    changeSelectedSize(Number(e.target.value))
                  }
                />

                {!selectedDecoration && !selectedExtra && (
                  <>
                    <label style={styles.label}>
                      Cor do texto selecionado
                    </label>
                    <input
                      style={{
                        ...styles.input,
                        height: 42,
                      }}
                      type="color"
                      value={selectedColor}
                      onChange={e =>
                        updateContent('textColors', {
                          ...content.textColors,
                          [selected]: e.target.value,
                        })
                      }
                    />

                    <label style={styles.label}>Alinhamento</label>
                    <select
                      style={styles.input}
                      value={content.textAlignments[selected] || 'center'}
                      onChange={e =>
                        updateContent('textAlignments', {
                          ...content.textAlignments,
                          [selected]: e.target.value,
                        })
                      }
                    >
                      <option value="left">Esquerda</option>
                      <option value="center">Centro</option>
                      <option value="right">Direita</option>
                    </select>
                  </>
                )}

                {selectedDecorationItem && (
                  <button
                    type="button"
                    style={{
                      ...styles.button,
                      background: '#c17d9e',
                    }}
                    onClick={() =>
                      removeDecoration(selectedDecoration)
                    }
                  >
                    Excluir enfeite selecionado
                  </button>
                )}

                {selectedExtraItem && (
                  <button
                    type="button"
                    style={{
                      ...styles.button,
                      background: '#c17d9e',
                    }}
                    onClick={() => removeExtraText(selectedExtra)}
                  >
                    Excluir texto selecionado
                  </button>
                )}
              </>
            )}

            {activeTab === 'presentes' && (
              <>
                <h3 style={styles.subheading}>Lista de presentes</h3>

                {!invitationId && (
                  <p
                    style={{
                      fontSize: 13,
                      color: '#c17d9e',
                    }}
                  >
                    Você pode adicionar presentes agora. Eles serão salvos
                    junto com o convite quando clicar em Salvar alterações.
                  </p>
                )}

                <label style={styles.label}>Nome do presente</label>
                <input
                  style={styles.input}
                  value={giftName}
                  onChange={e => setGiftName(e.target.value)}
                  placeholder="Ex.: Jogo de copos"
                />

                <label style={styles.label}>Foto do presente</label>
                <input
                  type="file"
                  accept="image/*"
                  style={styles.input}
                  disabled={uploadingGiftImage}
                  onChange={e => {
                    const file = e.target.files?.[0]
                    uploadGiftImage(file)
                    e.target.value = ''
                  }}
                />

                {uploadingGiftImage && (
                  <p
                    style={{
                      fontSize: 13,
                      color: '#76569f',
                    }}
                  >
                    Enviando imagem...
                  </p>
                )}

                <div style={{ fontSize: 12, marginBottom: 8 }}>
  Estado da imagem: {giftImage ? 'Imagem selecionada' : 'Nenhuma imagem'}
</div>

               {giftImage && (
  <div style={{ marginBottom: 12 }}>
    <img
      src={giftImage}
      alt="Prévia do presente"
      width={200}
      height={200}
      style={{
        display: 'block',
        width: 200,
        height: 200,
        objectFit: 'contain',
        border: '2px solid #e9e2ee',
        borderRadius: 8,
        backgroundColor: '#e9e2ee',
                      }}
                        onLoad={() => console.log('Imagem carregada com sucesso!')}
      onError={() => console.error('Erro ao carregar a imagem:', giftImage)}
                    />

                    <p
                      style={{
                        fontSize: 12,
                        color: '#604181',
                      }}
                    >
                      Foto selecionada com sucesso.
                    </p>

                    <button
                      type="button"
                      style={styles.secondaryButton}
                      onClick={() => {
                        if (giftImage.startsWith('blob:')) {
                          URL.revokeObjectURL(giftImage)
                        }

                        setGiftImage('')
                        setPendingGiftImageFile(null)
                      }}
                    >
                      Remover foto
                    </button>
                  </div>
                )}

                <label style={styles.label}>Loja</label>
                <input
                  style={styles.input}
                  value={giftStore}
                  onChange={e => setGiftStore(e.target.value)}
                  placeholder="Nome da loja"
                />

                <label style={styles.label}>Link da loja</label>
                <input
                  style={styles.input}
                  value={giftUrl}
                  onChange={e => setGiftUrl(e.target.value)}
                  placeholder="https://..."
                />

                <button
                  type="button"
                  style={{
                    ...styles.button,
                    width: '100%',
                    marginTop: 8,
                    opacity: uploadingGiftImage ? 0.5 : 1,
                  }}
                  disabled={uploadingGiftImage}
                  onClick={addGift}
                >
                  Adicionar presente
                </button>

                <hr
                  style={{
                    border: 0,
                    borderTop: '1px solid #e9e2ee',
                    margin: '18px 0',
                  }}
                />

                {gifts.map(gift => (
                  <div
                    key={gift.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      padding: '10px 0',
                      borderBottom: '1px solid #e9e2ee',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      {gift.image_url && (
                        <img
                          src={gift.image_url}
                          alt={gift.name}
                          style={{
                            width: 48,
                            height: 48,
                            objectFit: 'cover',
                            borderRadius: 6,
                          }}
                        />
                      )}

                      <div>
                        <strong>{gift.name}</strong>
                        {gift.store_name && (
                          <div>
                            <small>{gift.store_name}</small>
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      style={{
                        ...styles.secondaryButton,
                        color: '#c17d9e',
                      }}
                      onClick={() => deleteGift(gift.id)}
                    >
                      Excluir
                    </button>
                  </div>
                ))}

                {pendingGifts.map(gift => (
                  <div
                    key={gift.tempId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      padding: '10px 0',
                      borderBottom: '1px solid #e9e2ee',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      {gift.imagePreview && (
                        <img
                          src={gift.imagePreview}
                          alt={gift.name}
                          style={{
                            width: 48,
                            height: 48,
                            objectFit: 'cover',
                            borderRadius: 6,
                          }}
                        />
                      )}

                      <div>
                        <strong>{gift.name}</strong>

                        {gift.store_name && (
                          <div>
                            <small>{gift.store_name}</small>
                          </div>
                        )}

                        <small style={{ color: '#c17d9e' }}>
                          Aguardando salvar o convite
                        </small>
                      </div>
                    </div>

                    <button
                      type="button"
                      style={{
                        ...styles.secondaryButton,
                        color: '#c17d9e',
                      }}
                      onClick={() => deletePendingGift(gift.tempId)}
                    >
                      Excluir
                    </button>
                  </div>
                ))}

                {gifts.length === 0 && pendingGifts.length === 0 && (
                  <p
                    style={{
                      color: '#716978',
                      fontSize: 13,
                    }}
                  >
                    Nenhum presente cadastrado.
                  </p>
                )}

                <hr
                  style={{
                    border: 0,
                    borderTop: '1px solid #e9e2ee',
                    margin: '24px 0',
                  }}
                />

                <h3 style={styles.subheading}>
                  Sugestões de presentes
                </h3>

                <p
                  style={{
                    fontSize: 13,
                    color: '#716978',
                  }}
                >
                  Cadastre sugestões com nome e tamanho.
                </p>

                <label style={styles.label}>Nome da sugestão</label>
                <input
                  style={styles.input}
                  value={suggestionName}
                  onChange={e => setSuggestionName(e.target.value)}
                  placeholder="Ex.: Sapato"
                />

                <label style={styles.label}>Tamanho ou detalhe</label>
                <input
                  style={styles.input}
                  value={suggestionSize}
                  onChange={e => setSuggestionSize(e.target.value)}
                  placeholder="Ex.: 35"
                />

                <button
                  type="button"
                  style={{
                    ...styles.button,
                    width: '100%',
                    marginTop: 8,
                  }}
                  onClick={addGiftSuggestion}
                >
                  Adicionar sugestão
                </button>

                <div style={{ marginTop: 15 }}>
                  {(content.giftSuggestions || []).map(item => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 0',
                        borderBottom: '1px solid #e9e2ee',
                      }}
                    >
                      <div>
                        <strong>{item.category}</strong>
                        <div>
                          <small style={{ color: '#716978' }}>
                            {item.detail}
                          </small>
                        </div>
                      </div>

                      <button
                        type="button"
                        style={{
                          ...styles.secondaryButton,
                          color: '#c17d9e',
                        }}
                        onClick={() => deleteGiftSuggestion(item.id)}
                      >
                        Excluir
                      </button>
                    </div>
                  ))}

                  {(content.giftSuggestions || []).length === 0 && (
                    <p
                      style={{
                        color: '#716978',
                        fontSize: 13,
                      }}
                    >
                      Nenhuma sugestão cadastrada.
                    </p>
                  )}
                </div>
              </>
            )}

            {activeTab === 'pix' && (
              <>
                <h3 style={styles.subheading}>Dados para PIX</h3>

                <label style={styles.label}>Tipo da chave PIX</label>
                <select
                  style={styles.input}
                  value={String(content.pixKeyType || 'aleatoria')}
                  onChange={e =>
                    updateContent('pixKeyType', e.target.value)
                  }
                >
                  <option value="aleatoria">Chave aleatória</option>
                  <option value="cpf">CPF</option>
                  <option value="cnpj">CNPJ</option>
                  <option value="email">E-mail</option>
                  <option value="telefone">Telefone</option>
                </select>

                <label style={styles.label}>Chave PIX</label>
                <input
                  style={styles.input}
                  value={String(content.pixKey || '')}
                  onChange={e => updateContent('pixKey', e.target.value)}
                  placeholder="Digite sua chave PIX"
                />

                <label style={styles.label}>
                  Nome do beneficiário
                </label>
                <input
                  style={styles.input}
                  value={String(content.pixBeneficiary || '')}
                  onChange={e =>
                    updateContent('pixBeneficiary', e.target.value)
                  }
                  placeholder="Nome de quem receberá"
                />

                <label style={styles.label}>
                  Cidade do beneficiário
                </label>
                <input
                  style={styles.input}
                  value={String(content.pixCity || '')}
                  onChange={e => updateContent('pixCity', e.target.value)}
                  placeholder="Cidade"
                />

                <p
                  style={{
                    fontSize: 12,
                    color: '#716978',
                  }}
                >
                  Confira os dados antes de publicar. O editor salva
                  as informações, mas não realiza transferências.
                </p>
              </>
            )}
          </div>
        </section>

        <section>
          <div style={styles.panel}>
            <h3 style={styles.subheading}>Prévia do convite</h3>

            <p
              style={{
                fontSize: 13,
                color: '#716978',
              }}
            >
              Arraste os textos e enfeites para mudar suas posições.
            </p>

            <div style={styles.canvasWrap}>
              <div
                ref={canvasRef}
                style={{
                  ...styles.canvas,
                  fontFamily: content.fontStyle,
                  color: content.textColor,
                }}
                onPointerMove={moveCanvas}
                onPointerUp={stopDrag}
                onPointerCancel={stopDrag}
                onPointerLeave={stopDrag}
              >
                {fields.map(([id]) => {
                  const position = getPosition(id)

                  const fieldText = getFieldText(id)

if (!fieldText.trim()) return null

                  const isSelected =
                    selected === id &&
                    !selectedDecoration &&
                    !selectedExtra

                  return (
                    <div
                      key={id}
                      onPointerDown={event =>
                        startDrag(event, 'field', id)
                      }
                      onClick={() => {
                        setSelected(id)
                        setSelectedDecoration('')
                        setSelectedExtra('')
                      }}
                      style={{
                        position: 'absolute',
                        zIndex: 2,
                        left: `${position.x}%`,
                        top: `${position.y}%`,
                        transform: 'translate(-50%, -50%)',
                        width: '88%',
                        textAlign: (
                          content.textAlignments[id] || 'center'
                        ) as CSSProperties['textAlign'],
                        fontSize:
                          content.fontSizes[id] ||
                          (id === 'title'
                            ? 29
                            : id === 'symbol'
                              ? 32
                              : 16),
                        color:
                          content.textColors[id] || content.textColor,
                        fontWeight: id === 'title' ? 700 : 400,
                        cursor: 'grab',
                        padding: 4,
                        border: isSelected
                          ? '1px dashed #c17d9e'
                          : '1px solid transparent',
                        borderRadius: 5,
                        touchAction: 'none',
                        userSelect: 'none',
                        whiteSpace: 'pre-wrap',
                        overflowWrap: 'anywhere',
                      }}
                    >
                     {fieldText}
                    </div>
                  )
                })}

                {content.extraTexts.map(item => (
                  <div
                    key={item.id}
                    onPointerDown={event =>
                      startDrag(event, 'extra', item.id)
                    }
                    onClick={() => {
                      setSelectedExtra(item.id)
                      setSelectedDecoration('')
                    }}
                    style={{
                      position: 'absolute',
                      zIndex: 2,
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                      transform: 'translate(-50%, -50%)',
                      fontSize: item.size,
                      color: item.color,
                      border:
                        selectedExtra === item.id
                          ? '1px dashed #c17d9e'
                          : '1px solid transparent',
                      padding: 4,
                      cursor: 'grab',
                      touchAction: 'none',
                      userSelect: 'none',
                      maxWidth: '90%',
                      textAlign: 'center',
                    }}
                  >
                    {item.text}
                  </div>
                ))}

                {content.decorations.map(item => (
                  <div
                    key={item.id}
                    onPointerDown={event =>
                      startDrag(event, 'decoration', item.id)
                    }
                    onClick={() => {
                      setSelectedDecoration(item.id)
                      setSelectedExtra('')
                    }}
                    style={{
                      position: 'absolute',
                      zIndex: 2,
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                      transform: 'translate(-50%, -50%)',
                      fontSize: item.size,
                      cursor: 'grab',
                      border:
                        selectedDecoration === item.id
                          ? '1px dashed #c17d9e'
                          : '1px solid transparent',
                      padding: 3,
                      touchAction: 'none',
                      userSelect: 'none',
                    }}
                  >
                    {item.symbol}
                  </div>
                ))}

                {content.frameImage && (
                  <img
                    src={content.frameImage}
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
              </div>
            </div>
          </div>
        </section>
      </div>

      <style jsx>{`
        @media (max-width: 850px) {
          main > div:last-of-type {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </main>
  )
}

export default function EditorConvitePage() {
  return (
    <Suspense fallback={<div>Carregando editor...</div>}>
      <EditorConviteContent />
    </Suspense>
  )
}