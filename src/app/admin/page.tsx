"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ElementType,
} from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Mail,
  Library,
  ShieldCheck,
  Settings,
  LogOut,
  Menu,
  X,
  Loader2,
  Sparkles,
  RefreshCw,
  Wallet,
  CreditCard,
  Clock,
  CircleDollarSign,
  CalendarDays,
  LockKeyhole,
  FileBarChart,
  Search,
  Eye,
  UserRound,
  Printer,
  FileSpreadsheet,
  Upload,
  Image as ImageIcon,
  Pencil,
  Trash2,
  PanelsTopLeft,
} from "lucide-react";

import { createClient } from "@/lib/supabase";

type Stats = {
  clients: number;
  invitations: number;
  published: number;
  admins: number;
};

type ClientProfile = {
  id: string;
  name: string | null;
  email: string | null;
  trial_started_at: string | null;
  subscription_status: string | null;
  created_at: string;
  updated_at: string | null;
};

type ReportPeriod = "all" | "7" | "30" | "90";

type ReportInvitation = {
  id: string;
  created_at: string;
  is_published: boolean;
};

type ReportData = {
  clients: ClientProfile[];
  invitations: ReportInvitation[];
};

type LibraryAsset = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  storage_path: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  imageUrl: string;
  theme: string | null;
};

type InvitationTemplate = {
  id: string;
  name: string;
  category: string;
  invitation_type: string;
  visual_category: string;
  description: string | null;
  theme: string | null;
  preview_url: string | null;
  template_content: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

const libraryCategories = [
  "Moldura",
  "Fundo",
  "Elemento decorativo",
  "Imagem",
];

const libraryThemes = [
  "Casamento",
  "Festa de 15 anos",
  "Chá de bebê",
  "Aniversário infantil",
  "Aniversário adulto",
  "Formatura",
  "Batizado",
  "Chá revelação",
  "Eventos especiais",
  "Outros",
];

const DEFAULT_LIBRARY_CATEGORY = "Fundo";
const DEFAULT_LIBRARY_THEME = "Casamento";

type MenuItem = {
  label: string;
  icon: ElementType;
  description: string;
};

const menuItems: MenuItem[] = [
  {
    label: "Visão geral",
    icon: LayoutDashboard,
    description: "Resumo da plataforma",
  },
  {
    label: "Clientes",
    icon: Users,
    description: "Gerenciar clientes",
  },
  {
    label: "Convites",
    icon: Mail,
    description: "Todos os convites",
  },
  {
    label: "Financeiro e assinaturas",
    icon: Wallet,
    description: "Pagamentos e planos",
  },
  {
    label: "Relatórios",
    icon: FileBarChart,
    description: "Relatórios gerais da plataforma",
  },
  {
    label: "Biblioteca",
    icon: Library,
    description: "Fundos e elementos",
  },
  {
    label: "Templates",
    icon: PanelsTopLeft,
    description: "Modelos editáveis de convites",
  },
  {
    label: "Administradores",
    icon: ShieldCheck,
    description: "Acessos administrativos",
  },
  {
    label: "Configurações",
    icon: Settings,
    description: "Configurações da plataforma",
  },
];

function formatDate(value: string | null) {
  if (!value) return "Não informado";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Data inválida";

  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getSubscriptionLabel(status: string | null) {
  if (!status) return "Não definida";

  const normalized = status.toLowerCase().trim();

  const labels: Record<string, string> = {
    trial: "Período gratuito",
    trialing: "Período gratuito",
    free: "Gratuito",
    active: "Ativa",
    paid: "Paga",
    pending: "Pendente",
    expired: "Vencida",
    canceled: "Cancelada",
    cancelled: "Cancelada",
    inactive: "Inativa",
    overdue: "Em atraso",
  };

  return labels[normalized] ?? status;
}

function getSubscriptionColor(status: string | null) {
  const normalized = (status ?? "").toLowerCase().trim();

  if (["active", "paid"].includes(normalized)) {
    return "bg-green-50 text-green-700";
  }

  if (["trial", "trialing", "free"].includes(normalized)) {
    return "bg-blue-50 text-blue-700";
  }

  if (normalized === "pending") {
    return "bg-amber-50 text-amber-700";
  }

  if (
    ["expired", "canceled", "cancelled", "inactive", "overdue"].includes(
      normalized
    )
  ) {
    return "bg-red-50 text-red-600";
  }

  return "bg-gray-100 text-gray-600";
}

function escapeCsv(value: string | number | null | undefined) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export default function AdminPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [activePage, setActivePage] = useState("Visão geral");
  const [adminEmail, setAdminEmail] = useState("");

  const [stats, setStats] = useState<Stats>({
    clients: 0,
    invitations: 0,
    published: 0,
    admins: 0,
  });

  const [clients, setClients] = useState<ClientProfile[]>([]);
  const [clientsLoading, setClientsLoading] = useState(false);
  const [clientsError, setClientsError] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClient, setSelectedClient] =
    useState<ClientProfile | null>(null);

  const [reportData, setReportData] = useState<ReportData>({
    clients: [],
    invitations: [],
  });
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>("all");

  // BIBLIOTECA
  const [libraryAssets, setLibraryAssets] = useState<LibraryAsset[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const [libraryUploading, setLibraryUploading] = useState(false);
  const [libraryError, setLibraryError] = useState("");
  const [libraryMessage, setLibraryMessage] = useState("");

  const [libraryName, setLibraryName] = useState("");
  const [libraryCategory, setLibraryCategory] = useState(
    DEFAULT_LIBRARY_CATEGORY
  );
  const [libraryTheme, setLibraryTheme] = useState(DEFAULT_LIBRARY_THEME);
  const [libraryDescription, setLibraryDescription] = useState("");
  const [libraryFile, setLibraryFile] = useState<File | null>(null);

  const [librarySearch, setLibrarySearch] = useState("");
  const [libraryFilter, setLibraryFilter] = useState("Todas");
  const [libraryThemeFilter, setLibraryThemeFilter] = useState("Todos");

  const [editingAsset, setEditingAsset] = useState<LibraryAsset | null>(
    null
  );
  const [editLibraryName, setEditLibraryName] = useState("");
  const [editLibraryCategory, setEditLibraryCategory] = useState(
    DEFAULT_LIBRARY_CATEGORY
  );
  const [editLibraryTheme, setEditLibraryTheme] = useState(
    DEFAULT_LIBRARY_THEME
  );
  const [editLibraryDescription, setEditLibraryDescription] = useState("");
  const [librarySaving, setLibrarySaving] = useState(false);

  // TEMPLATES
  const [templates, setTemplates] = useState<InvitationTemplate[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [templatesError, setTemplatesError] = useState("");
  const [templatesMessage, setTemplatesMessage] = useState("");

  const [error, setError] = useState("");

  // Calcula a data inicial do período selecionado.
  const reportCutoff = useMemo(() => {
    if (reportPeriod === "all") return null;

    const date = new Date();
    date.setDate(date.getDate() - Number(reportPeriod));

    return date;
  }, [reportPeriod]);

  const filteredReportClients = useMemo(() => {
    if (!reportCutoff) return reportData.clients;

    return reportData.clients.filter((client) => {
      return new Date(client.created_at) >= reportCutoff;
    });
  }, [reportData.clients, reportCutoff]);

  const filteredReportInvitations = useMemo(() => {
    if (!reportCutoff) return reportData.invitations;

    return reportData.invitations.filter((invitation) => {
      return new Date(invitation.created_at) >= reportCutoff;
    });
  }, [reportData.invitations, reportCutoff]);

  const reportStats = useMemo(() => {
    const clientsInPeriod = filteredReportClients;
    const invitationsInPeriod = filteredReportInvitations;

    const statusIs = (client: ClientProfile, statuses: string[]) => {
      return statuses.includes(
        (client.subscription_status ?? "").toLowerCase().trim()
      );
    };

    return {
      clients: clientsInPeriod.length,

      trial: clientsInPeriod.filter((client) =>
        statusIs(client, ["trial", "trialing"])
      ).length,

      active: clientsInPeriod.filter((client) =>
        statusIs(client, ["active", "paid"])
      ).length,

      expired: clientsInPeriod.filter((client) =>
        statusIs(client, ["expired", "overdue"])
      ).length,

      pending: clientsInPeriod.filter((client) =>
        statusIs(client, ["pending"])
      ).length,

      invitations: invitationsInPeriod.length,

      published: invitationsInPeriod.filter(
        (invitation) => invitation.is_published
      ).length,
    };
  }, [filteredReportClients, filteredReportInvitations]);

  // Carrega clientes e remove da lista os IDs de administradores
  // que a sessão atual tem permissão para consultar.
  const loadClients = useCallback(async () => {
    const supabase = createClient();

    try {
      setClientsLoading(true);
      setClientsError("");

      const { data: admins, error: adminsError } = await supabase
        .from("admin_users")
        .select("user_id");

      if (adminsError) throw adminsError;

      const adminIds = (admins ?? []).map((admin) => admin.user_id);

      let query = supabase
        .from("client_profiles")
        .select(
          "id, name, email, trial_started_at, subscription_status, created_at, updated_at"
        )
        .order("created_at", { ascending: false });

      if (adminIds.length > 0) {
        query = query.not("id", "in", `(${adminIds.join(",")})`);
      }

      const { data, error: clientsQueryError } = await query;

      if (clientsQueryError) throw clientsQueryError;

      setClients(data ?? []);
    } catch (err) {
      setClientsError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os clientes."
      );
    } finally {
      setClientsLoading(false);
    }
  }, []);

  // Carrega os dados usados na área de relatórios.
  const loadReports = useCallback(async () => {
    const supabase = createClient();

    try {
      setReportLoading(true);
      setReportError("");

      const { data: admins, error: adminsError } = await supabase
        .from("admin_users")
        .select("user_id");

      if (adminsError) throw adminsError;

      const adminIds = (admins ?? []).map((admin) => admin.user_id);

      let clientsQuery = supabase
        .from("client_profiles")
        .select(
          "id, name, email, trial_started_at, subscription_status, created_at, updated_at"
        )
        .order("created_at", { ascending: false });

      if (adminIds.length > 0) {
        clientsQuery = clientsQuery.not(
          "id",
          "in",
          `(${adminIds.join(",")})`
        );
      }

      const [clientsResult, invitationsResult] = await Promise.all([
        clientsQuery,

        supabase
          .from("invitations")
          .select("id, created_at, is_published")
          .order("created_at", { ascending: false }),
      ]);

      if (clientsResult.error) throw clientsResult.error;
      if (invitationsResult.error) throw invitationsResult.error;

      setReportData({
        clients: clientsResult.data ?? [],
        invitations: invitationsResult.data ?? [],
      });
    } catch (err) {
      setReportError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os relatórios."
      );
    } finally {
      setReportLoading(false);
    }
  }, []);

  // Carrega a biblioteca e monta a URL pública de cada imagem.
  const loadLibrary = useCallback(async () => {
    const supabase = createClient();

    try {
      setLibraryLoading(true);
      setLibraryError("");
      setLibraryMessage("");

      const { data, error: queryError } = await supabase
        .from("library_assets")
        .select(
          "id, name, category, description, theme, storage_path, is_active, created_at, updated_at"
        )
        .order("created_at", { ascending: false });

      if (queryError) throw queryError;

      const assetsWithUrls: LibraryAsset[] = (data ?? []).map((asset) => {
        const { data: publicData } = supabase.storage
          .from("biblioteca")
          .getPublicUrl(asset.storage_path);

        return {
          ...asset,
          theme: asset.theme ?? null,
          imageUrl: publicData.publicUrl,
        };
      });

      setLibraryAssets(assetsWithUrls);
    } catch (err) {
      console.error("Erro ao carregar biblioteca:", err);

      setLibraryError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar a biblioteca."
      );
    } finally {
      setLibraryLoading(false);
    }
  }, []);

  const loadTemplates = useCallback(async () => {
    const supabase = createClient();

    try {
      setTemplatesLoading(true);
      setTemplatesError("");
      setTemplatesMessage("");

      const { data, error: queryError } = await supabase
        .from("invitation_templates")
        .select(
          "id, name, category, invitation_type, visual_category, description, theme, preview_url, template_content, is_active, created_at, updated_at"
        )
        .order("created_at", { ascending: false });

      if (queryError) throw queryError;

      setTemplates((data ?? []) as InvitationTemplate[]);
    } catch (err) {
      console.error("Erro ao carregar templates:", err);

      setTemplatesError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os templates."
      );
    } finally {
      setTemplatesLoading(false);
    }
  }, []);

  // Verifica o acesso administrativo e carrega os indicadores.
  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      const supabase = createClient();

      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data: admin, error: adminError } = await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (adminError) throw adminError;

        if (!admin) {
          await supabase.auth.signOut();
          router.replace("/login");
          return;
        }

        setAdminEmail(user.email ?? "");

        const [
          clientsResult,
          invitationsResult,
          publishedResult,
          adminsResult,
        ] = await Promise.all([
          supabase
            .from("client_profiles")
            .select("id", { count: "exact", head: true }),

          supabase
            .from("invitations")
            .select("id", { count: "exact", head: true }),

          supabase
            .from("invitations")
            .select("id", { count: "exact", head: true })
            .eq("is_published", true),

          supabase
            .from("admin_users")
            .select("user_id", { count: "exact", head: true }),
        ]);

        if (clientsResult.error) throw clientsResult.error;
        if (invitationsResult.error) throw invitationsResult.error;
        if (publishedResult.error) throw publishedResult.error;
        if (adminsResult.error) throw adminsResult.error;

        setStats({
          clients: clientsResult.count ?? 0,
          invitations: invitationsResult.count ?? 0,
          published: publishedResult.count ?? 0,
          admins: adminsResult.count ?? 0,
        });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar o painel administrativo."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  function handleMenuClick(label: string) {
    setMobileMenu(false);

    if (label === "Financeiro e assinaturas") {
      router.push("/admin/financeiro");
      return;
    }

    setActivePage(label);
    setSelectedClient(null);

    if (label === "Clientes") loadClients();
    if (label === "Relatórios") loadReports();
    if (label === "Biblioteca") loadLibrary();
    if (label === "Templates") loadTemplates();
  }

  async function handleRefresh() {
    await loadDashboard(true);

    if (activePage === "Clientes") await loadClients();
    if (activePage === "Relatórios") await loadReports();
    if (activePage === "Biblioteca") await loadLibrary();
    if (activePage === "Templates") await loadTemplates();
  }

  async function handleLibraryUpload() {
    if (!libraryName.trim()) {
      setLibraryError("Informe o nome do material.");
      return;
    }

    if (!libraryFile) {
      setLibraryError("Selecione uma imagem para enviar.");
      return;
    }

    if (!libraryFile.type.startsWith("image/")) {
      setLibraryError("Selecione um arquivo de imagem válido.");
      return;
    }

    const supabase = createClient();
    const fileExtension = libraryFile.name.split(".").pop() || "jpg";
    const storagePath = `${crypto.randomUUID()}.${fileExtension}`;

    try {
      setLibraryUploading(true);
      setLibraryError("");
      setLibraryMessage("");

      const { error: uploadError } = await supabase.storage
        .from("biblioteca")
        .upload(storagePath, libraryFile, {
          contentType: libraryFile.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { error: insertError } = await supabase
        .from("library_assets")
        .insert({
          name: libraryName.trim(),
          category: libraryCategory,
          theme: libraryTheme,
          description: libraryDescription.trim() || null,
          storage_path: storagePath,
          is_active: true,
        });

      if (insertError) {
        await supabase.storage.from("biblioteca").remove([storagePath]);
        throw insertError;
      }

      setLibraryName("");
      setLibraryCategory(DEFAULT_LIBRARY_CATEGORY);
      setLibraryTheme(DEFAULT_LIBRARY_THEME);
      setLibraryDescription("");
      setLibraryFile(null);

      const fileInput = document.getElementById(
        "library-file"
      ) as HTMLInputElement | null;

      if (fileInput) fileInput.value = "";

      setLibraryMessage("Imagem adicionada à biblioteca com sucesso!");

      await loadLibrary();
    } catch (err) {
      setLibraryError(
        err instanceof Error
          ? err.message
          : "Não foi possível enviar a imagem."
      );
    } finally {
      setLibraryUploading(false);
    }
  }

  function openLibraryEditor(asset: LibraryAsset) {
    setEditingAsset(asset);
    setEditLibraryName(asset.name);
    setEditLibraryCategory(asset.category);
    setEditLibraryTheme(asset.theme || DEFAULT_LIBRARY_THEME);
    setEditLibraryDescription(asset.description ?? "");
    setLibraryError("");
    setLibraryMessage("");
  }

  async function handleSaveLibraryEdit() {
    if (!editingAsset) return;

    if (!editLibraryName.trim()) {
      setLibraryError("Informe o nome do material.");
      return;
    }

    const supabase = createClient();

    try {
      setLibrarySaving(true);
      setLibraryError("");
      setLibraryMessage("");

      const { error: updateError } = await supabase
        .from("library_assets")
        .update({
          name: editLibraryName.trim(),
          category: editLibraryCategory,
          theme: editLibraryTheme,
          description: editLibraryDescription.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", editingAsset.id);

      if (updateError) throw updateError;

      setEditingAsset(null);
      setLibraryMessage("Material atualizado com sucesso!");

      await loadLibrary();
    } catch (err) {
      setLibraryError(
        err instanceof Error
          ? err.message
          : "Não foi possível atualizar o material."
      );
    } finally {
      setLibrarySaving(false);
    }
  }

  async function handleToggleLibraryAsset(asset: LibraryAsset) {
    const supabase = createClient();

    try {
      setLibraryError("");
      setLibraryMessage("");

      const { error: updateError } = await supabase
        .from("library_assets")
        .update({
          is_active: !asset.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq("id", asset.id);

      if (updateError) throw updateError;

      setLibraryMessage(
        asset.is_active ? "Material desativado." : "Material ativado."
      );

      await loadLibrary();
    } catch (err) {
      setLibraryError(
        err instanceof Error
          ? err.message
          : "Não foi possível alterar o status do material."
      );
    }
  }

  async function handleDeleteLibraryAsset(asset: LibraryAsset) {
    const confirmed = window.confirm(
      `Deseja realmente excluir "${asset.name}"? Essa ação não poderá ser desfeita.`
    );

    if (!confirmed) return;

    const supabase = createClient();

    try {
      setLibraryError("");
      setLibraryMessage("");

      const { error: storageError } = await supabase.storage
        .from("biblioteca")
        .remove([asset.storage_path]);

      if (storageError) throw storageError;

      const { error: deleteError } = await supabase
        .from("library_assets")
        .delete()
        .eq("id", asset.id);

      if (deleteError) {
        throw new Error(
          `A imagem foi removida do armazenamento, mas o registro não pôde ser excluído: ${deleteError.message}`
        );
      }

      setLibraryMessage("Material excluído com sucesso!");

      await loadLibrary();
    } catch (err) {
      setLibraryError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir o material."
      );
    }
  }

  // Filtros da biblioteca: texto (nome, descrição, tema), categoria e tema.
  const filteredLibraryAssets = useMemo(() => {
    const search = librarySearch.toLowerCase().trim();

    return libraryAssets.filter((asset) => {
      const matchesSearch =
        !search ||
        asset.name.toLowerCase().includes(search) ||
        (asset.description ?? "").toLowerCase().includes(search) ||
        (asset.theme ?? "").toLowerCase().includes(search);

      const matchesCategory =
        libraryFilter === "Todas" || asset.category === libraryFilter;

      const matchesTheme =
        libraryThemeFilter === "Todos" ||
        (asset.theme ?? "Outros") === libraryThemeFilter;

      return matchesSearch && matchesCategory && matchesTheme;
    });
  }, [libraryAssets, librarySearch, libraryFilter, libraryThemeFilter]);

  const filteredClients = useMemo(() => {
    const search = clientSearch.toLowerCase().trim();

    if (!search) return clients;

    return clients.filter((client) => {
      return (
        (client.name ?? "").toLowerCase().includes(search) ||
        (client.email ?? "").toLowerCase().includes(search)
      );
    });
  }, [clients, clientSearch]);

  function handlePrintReport() {
    window.print();
  }

  function handleExportExcel() {
    const rows = [
      [
        "Tipo",
        "Nome ou identificação",
        "E-mail",
        "Data",
        "Situação",
        "Publicado",
      ],
    ];

    filteredReportClients.forEach((client) => {
      rows.push([
        "Cliente",
        client.name ?? "",
        client.email ?? "",
        formatDate(client.created_at),
        getSubscriptionLabel(client.subscription_status),
        "",
      ]);
    });

    filteredReportInvitations.forEach((invitation) => {
      rows.push([
        "Convite",
        invitation.id,
        "",
        formatDate(invitation.created_at),
        "",
        invitation.is_published ? "Sim" : "Não",
      ]);
    });

    const csv =
      "\uFEFF" +
      rows.map((row) => row.map(escapeCsv).join(";")).join("\r\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "relatorio-menuflow.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  const cards = [
    {
      label: "Clientes cadastrados",
      value: stats.clients,
      icon: Users,
      color: "bg-blue-50 text-blue-600",
    },
    {
      label: "Total de convites",
      value: stats.invitations,
      icon: Mail,
      color: "bg-purple-50 text-purple-600",
    },
    {
      label: "Convites publicados",
      value: stats.published,
      icon: Sparkles,
      color: "bg-green-50 text-green-600",
    },
    {
      label: "Administradores",
      value: stats.admins,
      icon: ShieldCheck,
      color: "bg-amber-50 text-amber-600",
    },
  ];

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fffaf7]">
        <div className="text-center">
          <Loader2
            className="mx-auto animate-spin text-[#bd8290]"
            size={36}
          />
          <p className="mt-4 text-sm text-[#927c7d]">
            Verificando acesso administrativo...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fffaf7] text-[#493b3b]">
      <div className="flex min-h-screen">
        {mobileMenu && (
          <button
            aria-label="Fechar menu"
            className="fixed inset-0 z-40 bg-black/30 md:hidden"
            onClick={() => setMobileMenu(false)}
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[#f0e7e7] bg-white transition-transform md:static md:translate-x-0 ${
            mobileMenu ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#f0e7e7] p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f5e9e9] text-[#bd8290]">
                <Sparkles size={24} />
              </div>

              <div>
                <h1 className="text-lg font-bold">MenuFlow</h1>
                <p className="text-xs text-[#bd8290]">
                  Painel administrativo
                </p>
              </div>
            </div>

            <button
              className="md:hidden"
              onClick={() => setMobileMenu(false)}
              aria-label="Fechar menu"
            >
              <X size={22} />
            </button>
          </div>

          <nav className="flex-1 space-y-2 overflow-y-auto p-4">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.label;

              return (
                <button
                  key={item.label}
                  onClick={() => handleMenuClick(item.label)}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition ${
                    active
                      ? "bg-[#f7eded] text-[#a96f7d]"
                      : "text-[#806f70] hover:bg-[#fff7f5]"
                  }`}
                >
                  <Icon size={19} />
                  <span className="text-sm font-medium">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="border-t border-[#f0e7e7] p-4">
            <div className="mb-4 rounded-xl bg-[#fffaf7] p-3">
              <p className="text-xs text-[#927c7d]">Administrador</p>
              <p className="mt-1 truncate text-sm font-semibold">
                {adminEmail}
              </p>
            </div>

            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-500 hover:bg-red-50"
            >
              <LogOut size={18} />
              Sair da administração
            </button>
          </div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="flex min-h-20 items-center justify-between border-b border-[#f0e7e7] bg-white px-5 py-4 md:px-8">
            <div className="flex items-center gap-3">
              <button
                className="md:hidden"
                onClick={() => setMobileMenu(true)}
                aria-label="Abrir menu"
              >
                <Menu size={24} />
              </button>

              <div>
                <h2 className="text-xl font-bold">{activePage}</h2>
                <p className="hidden text-xs text-[#927c7d] sm:block">
                  Gerencie sua plataforma MenuFlow
                </p>
              </div>
            </div>

            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 rounded-xl border border-[#eadfdf] px-4 py-2 text-sm font-medium text-[#927c7d] hover:bg-[#fff7f5] disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">Atualizar</span>
            </button>
          </header>

          <div className="p-5 md:p-8">
            {error && (
              <div
                role="alert"
                className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
              >
                {error}
              </div>
            )}

            {/* VISÃO GERAL */}
            {activePage === "Visão geral" && (
              <>
                <div className="mb-8">
                  <h3 className="text-2xl font-bold">
                    Bem-vindo à administração!
                  </h3>

                  <p className="mt-2 text-sm text-[#927c7d]">
                    Aqui você acompanha os principais números da plataforma.
                  </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  {cards.map((card) => {
                    const Icon = card.icon;

                    return (
                      <div
                        key={card.label}
                        className="rounded-2xl border border-[#f0e7e7] bg-white p-6 shadow-sm"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-[#927c7d]">
                              {card.label}
                            </p>

                            <p className="mt-3 text-3xl font-bold">
                              {card.value}
                            </p>
                          </div>

                          <div
                            className={`flex h-12 w-12 items-center justify-center rounded-2xl ${card.color}`}
                          >
                            <Icon size={23} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-8 rounded-2xl border border-[#f0e7e7] bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f5e9e9] text-[#bd8290]">
                      <ShieldCheck size={23} />
                    </div>

                    <div>
                      <h3 className="font-bold">Área administrativa</h3>
                      <p className="text-sm text-[#927c7d]">
                        Seu acesso foi validado pelo Supabase.
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* CLIENTES */}
            {activePage === "Clientes" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-2xl font-bold">
                    Clientes cadastrados
                  </h3>

                  <p className="mt-2 text-sm text-[#927c7d]">
                    Consulte os clientes registrados na plataforma MenuFlow.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#f0e7e7] bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Users size={22} />
                      </div>

                      <div>
                        <p className="text-sm text-[#927c7d]">
                          Total de clientes
                        </p>
                        <p className="text-2xl font-bold">{clients.length}</p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#f0e7e7] bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                        <UserRound size={22} />
                      </div>

                      <div>
                        <p className="text-sm text-[#927c7d]">
                          Clientes encontrados
                        </p>
                        <p className="text-2xl font-bold">
                          {filteredClients.length}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#f0e7e7] bg-white p-5 shadow-sm">
                  <div className="relative">
                    <Search
                      size={19}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-[#b49d9e]"
                    />

                    <input
                      type="text"
                      value={clientSearch}
                      onChange={(event) =>
                        setClientSearch(event.target.value)
                      }
                      placeholder="Pesquisar por nome ou e-mail..."
                      className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#bd8290]"
                    />
                  </div>
                </div>

                {clientsError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                  >
                    <p className="font-semibold">
                      Não foi possível carregar a lista de clientes.
                    </p>
                    <p className="mt-1">{clientsError}</p>
                  </div>
                )}

                <div className="overflow-hidden rounded-2xl border border-[#f0e7e7] bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-[#f0e7e7] p-5">
                    <div>
                      <h4 className="font-bold">Lista de clientes</h4>
                      <p className="mt-1 text-xs text-[#927c7d]">
                        Dados cadastrados no Supabase
                      </p>
                    </div>

                    <button
                      onClick={loadClients}
                      disabled={clientsLoading}
                      className="flex items-center gap-2 rounded-xl border border-[#eadfdf] px-3 py-2 text-xs font-medium text-[#927c7d] hover:bg-[#fff7f5] disabled:opacity-50"
                    >
                      <RefreshCw
                        size={14}
                        className={clientsLoading ? "animate-spin" : ""}
                      />
                      Atualizar lista
                    </button>
                  </div>

                  {clientsLoading ? (
                    <div className="p-12 text-center">
                      <Loader2
                        className="mx-auto animate-spin text-[#bd8290]"
                        size={30}
                      />
                      <p className="mt-3 text-sm text-[#927c7d]">
                        Carregando clientes...
                      </p>
                    </div>
                  ) : filteredClients.length === 0 ? (
                    <div className="p-12 text-center">
                      <Users
                        size={34}
                        className="mx-auto text-[#c8b5b5]"
                      />
                      <p className="mt-3 font-semibold">
                        Nenhum cliente encontrado
                      </p>
                      <p className="mt-1 text-sm text-[#927c7d]">
                        {clientSearch
                          ? "Tente pesquisar com outro nome ou e-mail."
                          : "Ainda não há clientes cadastrados."}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="hidden overflow-x-auto md:block">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-[#fffaf7] text-xs text-[#927c7d]">
                            <tr>
                              <th className="px-5 py-4 font-semibold">
                                Cliente
                              </th>
                              <th className="px-5 py-4 font-semibold">
                                Cadastro
                              </th>
                              <th className="px-5 py-4 font-semibold">
                                Início do gratuito
                              </th>
                              <th className="px-5 py-4 font-semibold">
                                Assinatura
                              </th>
                              <th className="px-5 py-4 text-right font-semibold">
                                Detalhes
                              </th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-[#f0e7e7]">
                            {filteredClients.map((client) => (
                              <tr
                                key={client.id}
                                className="transition hover:bg-[#fffaf7]"
                              >
                                <td className="px-5 py-4">
                                  <p className="font-semibold">
                                    {client.name || "Nome não informado"}
                                  </p>
                                  <p className="mt-1 text-xs text-[#927c7d]">
                                    {client.email || "E-mail não informado"}
                                  </p>
                                </td>

                                <td className="px-5 py-4 text-[#806f70]">
                                  {formatDate(client.created_at)}
                                </td>

                                <td className="px-5 py-4 text-[#806f70]">
                                  {formatDate(client.trial_started_at)}
                                </td>

                                <td className="px-5 py-4">
                                  <span
                                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getSubscriptionColor(
                                      client.subscription_status
                                    )}`}
                                  >
                                    {getSubscriptionLabel(
                                      client.subscription_status
                                    )}
                                  </span>
                                </td>

                                <td className="px-5 py-4 text-right">
                                  <button
                                    onClick={() => setSelectedClient(client)}
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#f7eded] px-3 py-2 text-xs font-semibold text-[#a96f7d] hover:bg-[#f1e1e3]"
                                  >
                                    <Eye size={15} />
                                    Ver
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="divide-y divide-[#f0e7e7] md:hidden">
                        {filteredClients.map((client) => (
                          <div key={client.id} className="space-y-3 p-5">
                            <div>
                              <p className="font-semibold">
                                {client.name || "Nome não informado"}
                              </p>
                              <p className="mt-1 text-xs text-[#927c7d]">
                                {client.email || "E-mail não informado"}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getSubscriptionColor(
                                  client.subscription_status
                                )}`}
                              >
                                {getSubscriptionLabel(
                                  client.subscription_status
                                )}
                              </span>

                              <button
                                onClick={() => setSelectedClient(client)}
                                className="inline-flex items-center gap-2 rounded-lg bg-[#f7eded] px-3 py-2 text-xs font-semibold text-[#a96f7d]"
                              >
                                <Eye size={15} />
                                Ver detalhes
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {selectedClient && (
                  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-xl font-bold">
                            Detalhes do cliente
                          </h3>
                          <p className="mt-1 text-xs text-[#927c7d]">
                            Informações cadastradas na plataforma
                          </p>
                        </div>

                        <button
                          onClick={() => setSelectedClient(null)}
                          aria-label="Fechar detalhes"
                          className="rounded-lg p-2 text-[#927c7d] hover:bg-[#fff7f5]"
                        >
                          <X size={21} />
                        </button>
                      </div>

                      <div className="mt-6 space-y-4">
                        <div className="rounded-xl bg-[#fffaf7] p-4">
                          <p className="text-xs text-[#927c7d]">Nome</p>
                          <p className="mt-1 font-semibold">
                            {selectedClient.name || "Não informado"}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#fffaf7] p-4">
                          <p className="text-xs text-[#927c7d]">E-mail</p>
                          <p className="mt-1 break-all font-semibold">
                            {selectedClient.email || "Não informado"}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#fffaf7] p-4">
                          <p className="text-xs text-[#927c7d]">
                            Data de cadastro
                          </p>
                          <p className="mt-1 font-semibold">
                            {formatDate(selectedClient.created_at)}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#fffaf7] p-4">
                          <p className="text-xs text-[#927c7d]">
                            Início do período gratuito
                          </p>
                          <p className="mt-1 font-semibold">
                            {formatDate(selectedClient.trial_started_at)}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#fffaf7] p-4">
                          <p className="text-xs text-[#927c7d]">
                            Situação da assinatura
                          </p>
                          <span
                            className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getSubscriptionColor(
                              selectedClient.subscription_status
                            )}`}
                          >
                            {getSubscriptionLabel(
                              selectedClient.subscription_status
                            )}
                          </span>
                        </div>

                        <div className="rounded-xl bg-[#fffaf7] p-4">
                          <p className="text-xs text-[#927c7d]">
                            Última atualização
                          </p>
                          <p className="mt-1 font-semibold">
                            {formatDate(selectedClient.updated_at)}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#fffaf7] p-4">
                          <p className="text-xs text-[#927c7d]">
                            Identificação do cliente
                          </p>
                          <p className="mt-1 break-all text-xs font-medium">
                            {selectedClient.id}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => setSelectedClient(null)}
                        className="mt-6 w-full rounded-xl bg-[#bd8290] px-4 py-3 text-sm font-semibold text-white hover:bg-[#a96f7d]"
                      >
                        Fechar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* FINANCEIRO */}
            {activePage === "Financeiro e assinaturas" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-2xl font-bold">
                    Financeiro e assinaturas
                  </h3>

                  <p className="mt-2 text-sm text-[#927c7d]">
                    Controle os períodos gratuitos, assinaturas e pagamentos
                    dos clientes.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#eadfdf] bg-white p-6 shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#f5e9e9] text-[#bd8290]">
                      <Clock size={25} />
                    </div>

                    <div>
                      <h4 className="font-bold">
                        Período gratuito de avaliação
                      </h4>

                      <p className="mt-2 text-sm text-[#927c7d]">
                        Todo cliente terá direito a 7 dias gratuitos,
                        contados a partir da confirmação do cadastro.
                      </p>

                      <div className="mt-4 inline-flex rounded-full bg-[#f7eded] px-4 py-2 text-sm font-semibold text-[#a96f7d]">
                        7 dias gratuitos
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      title: "Em período gratuito",
                      description:
                        "Clientes dentro dos 7 dias de avaliação",
                      icon: Clock,
                    },
                    {
                      title: "Assinaturas ativas",
                      description: "Clientes com pagamento válido",
                      icon: CreditCard,
                    },
                    {
                      title: "Pagamentos pendentes",
                      description: "Pagamentos aguardando confirmação",
                      icon: CalendarDays,
                    },
                    {
                      title: "Receita mensal",
                      description: "Total recebido com assinaturas",
                      icon: CircleDollarSign,
                    },
                  ].map((item) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.title}
                        className="rounded-2xl border border-[#f0e7e7] bg-white p-5 shadow-sm"
                      >
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f5e9e9] text-[#bd8290]">
                          <Icon size={22} />
                        </div>

                        <h4 className="mt-4 font-bold">{item.title}</h4>

                        <p className="mt-2 text-xs leading-relaxed text-[#927c7d]">
                          {item.description}
                        </p>

                        <p className="mt-4 text-sm font-medium text-[#bd8290]">
                          Aguardando configuração
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-2xl border border-[#f0e7e7] bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f5e9e9] text-[#bd8290]">
                      <Wallet size={23} />
                    </div>

                    <div>
                      <h4 className="font-bold">Planos e valores</h4>
                      <p className="text-sm text-[#927c7d]">
                        Os preços das assinaturas ainda serão definidos.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 rounded-xl bg-[#fffaf7] p-4">
                    <p className="text-sm text-[#806f70]">
                      Nesta área futuramente poderemos cadastrar os planos,
                      definir preços, periodicidade e condições de pagamento.
                    </p>

                    <p className="mt-3 text-xs font-medium text-[#bd8290]">
                      Valores ainda não configurados.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#f0e7e7] bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <LockKeyhole size={22} className="text-[#bd8290]" />
                    <h4 className="font-bold">Controle de acesso</h4>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#927c7d]">
                    O acesso dos clientes será liberado durante os 7 dias
                    gratuitos e continuará disponível quando houver uma
                    assinatura válida. O controle deverá ser realizado pelo
                    banco de dados, sem depender do relógio do navegador.
                  </p>

                  <p className="mt-3 text-xs text-[#bd8290]">
                    Sistema financeiro em fase de estruturação.
                  </p>
                </div>
              </div>
            )}

            {/* RELATÓRIOS */}
            {activePage === "Relatórios" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-2xl font-bold">
                    Relatórios da plataforma
                  </h3>

                  <p className="mt-2 text-sm text-[#927c7d]">
                    Acompanhe os cadastros de clientes e os convites criados
                    no MenuFlow.
                  </p>
                </div>

                <div className="flex flex-col gap-4 rounded-2xl border border-[#f0e7e7] bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between">
                  <div className="w-full sm:max-w-xs">
                    <label
                      htmlFor="report-period"
                      className="mb-2 block text-sm font-semibold"
                    >
                      Período do relatório
                    </label>

                    <select
                      id="report-period"
                      value={reportPeriod}
                      onChange={(event) =>
                        setReportPeriod(event.target.value as ReportPeriod)
                      }
                      className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] px-4 py-3 text-sm outline-none focus:border-[#bd8290]"
                    >
                      <option value="all">Todo o período</option>
                      <option value="7">Últimos 7 dias</option>
                      <option value="30">Últimos 30 dias</option>
                      <option value="90">Últimos 90 dias</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={handlePrintReport}
                      disabled={reportLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#eadfdf] px-4 py-3 text-sm font-semibold text-[#806f70] hover:bg-[#fff7f5] disabled:opacity-50"
                    >
                      <Printer size={17} />
                      Imprimir / PDF
                    </button>

                    <button
                      onClick={handleExportExcel}
                      disabled={reportLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#bd8290] px-4 py-3 text-sm font-semibold text-white hover:bg-[#a96f7d] disabled:opacity-50"
                    >
                      <FileSpreadsheet size={17} />
                      Exportar Excel
                    </button>
                  </div>
                </div>

                {reportError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                  >
                    <p className="font-semibold">
                      Não foi possível carregar os relatórios.
                    </p>
                    <p className="mt-1">{reportError}</p>
                  </div>
                )}

                {reportLoading ? (
                  <div className="rounded-2xl border border-[#f0e7e7] bg-white p-12 text-center">
                    <Loader2
                      size={32}
                      className="mx-auto animate-spin text-[#bd8290]"
                    />
                    <p className="mt-3 text-sm text-[#927c7d]">
                      Carregando dados dos relatórios...
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      {[
                        {
                          label: "Clientes cadastrados",
                          value: reportStats.clients,
                          icon: Users,
                          color: "bg-blue-50 text-blue-600",
                        },
                        {
                          label: "Em período gratuito",
                          value: reportStats.trial,
                          icon: Clock,
                          color: "bg-purple-50 text-purple-600",
                        },
                        {
                          label: "Assinaturas ativas",
                          value: reportStats.active,
                          icon: CreditCard,
                          color: "bg-green-50 text-green-600",
                        },
                        {
                          label: "Assinaturas vencidas",
                          value: reportStats.expired,
                          icon: LockKeyhole,
                          color: "bg-red-50 text-red-600",
                        },
                        {
                          label: "Pagamentos pendentes",
                          value: reportStats.pending,
                          icon: CalendarDays,
                          color: "bg-amber-50 text-amber-600",
                        },
                        {
                          label: "Convites criados",
                          value: reportStats.invitations,
                          icon: Mail,
                          color: "bg-indigo-50 text-indigo-600",
                        },
                        {
                          label: "Convites publicados",
                          value: reportStats.published,
                          icon: Sparkles,
                          color: "bg-pink-50 text-pink-600",
                        },
                      ].map((item) => {
                        const Icon = item.icon;

                        return (
                          <div
                            key={item.label}
                            className="rounded-2xl border border-[#f0e7e7] bg-white p-5 shadow-sm"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <p className="text-sm text-[#927c7d]">
                                  {item.label}
                                </p>
                                <p className="mt-2 text-3xl font-bold">
                                  {item.value}
                                </p>
                              </div>

                              <div
                                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.color}`}
                              >
                                <Icon size={21} />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-2xl border border-[#f0e7e7] bg-white shadow-sm">
                      <div className="border-b border-[#f0e7e7] p-5">
                        <h4 className="font-bold">Relatório de clientes</h4>
                        <p className="mt-1 text-xs text-[#927c7d]">
                          Clientes cadastrados no período selecionado.
                        </p>
                      </div>

                      {filteredReportClients.length === 0 ? (
                        <p className="p-8 text-center text-sm text-[#927c7d]">
                          Nenhum cliente encontrado nesse período.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-[#fffaf7] text-xs text-[#927c7d]">
                              <tr>
                                <th className="px-5 py-4 font-semibold">
                                  Cliente
                                </th>
                                <th className="px-5 py-4 font-semibold">
                                  Cadastro
                                </th>
                                <th className="px-5 py-4 font-semibold">
                                  Período gratuito
                                </th>
                                <th className="px-5 py-4 font-semibold">
                                  Situação
                                </th>
                              </tr>
                            </thead>

                            <tbody className="divide-y divide-[#f0e7e7]">
                              {filteredReportClients.map((client) => (
                                <tr key={client.id}>
                                  <td className="px-5 py-4">
                                    <p className="font-semibold">
                                      {client.name || "Nome não informado"}
                                    </p>
                                    <p className="mt-1 text-xs text-[#927c7d]">
                                      {client.email || "E-mail não informado"}
                                    </p>
                                  </td>

                                  <td className="px-5 py-4 text-[#806f70]">
                                    {formatDate(client.created_at)}
                                  </td>

                                  <td className="px-5 py-4 text-[#806f70]">
                                    {formatDate(client.trial_started_at)}
                                  </td>

                                  <td className="px-5 py-4">
                                    <span
                                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getSubscriptionColor(
                                        client.subscription_status
                                      )}`}
                                    >
                                      {getSubscriptionLabel(
                                        client.subscription_status
                                      )}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl border border-[#f0e7e7] bg-white shadow-sm">
                      <div className="border-b border-[#f0e7e7] p-5">
                        <h4 className="font-bold">Relatório de convites</h4>
                        <p className="mt-1 text-xs text-[#927c7d]">
                          Convites criados e publicados no período selecionado.
                        </p>
                      </div>

                      {filteredReportInvitations.length === 0 ? (
                        <p className="p-8 text-center text-sm text-[#927c7d]">
                          Nenhum convite encontrado nesse período.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-[#fffaf7] text-xs text-[#927c7d]">
                              <tr>
                                <th className="px-5 py-4 font-semibold">
                                  Identificação
                                </th>
                                <th className="px-5 py-4 font-semibold">
                                  Data de criação
                                </th>
                                <th className="px-5 py-4 font-semibold">
                                  Publicação
                                </th>
                              </tr>
                            </thead>

                            <tbody className="divide-y divide-[#f0e7e7]">
                              {filteredReportInvitations.map((invitation) => (
                                <tr key={invitation.id}>
                                  <td className="px-5 py-4">
                                    <span className="break-all text-xs font-medium">
                                      {invitation.id}
                                    </span>
                                  </td>

                                  <td className="px-5 py-4 text-[#806f70]">
                                    {formatDate(invitation.created_at)}
                                  </td>

                                  <td className="px-5 py-4">
                                    <span
                                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                        invitation.is_published
                                          ? "bg-green-50 text-green-700"
                                          : "bg-gray-100 text-gray-600"
                                      }`}
                                    >
                                      {invitation.is_published
                                        ? "Publicado"
                                        : "Não publicado"}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-[#927c7d]">
                      Os indicadores de pagamentos e receita ainda não são
                      valores financeiros reais. Eles dependem da criação e
                      integração de uma tabela de pagamentos.
                    </p>
                  </>
                )}
              </div>
            )}

            {/* BIBLIOTECA */}
            {activePage === "Biblioteca" && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-2xl font-bold">
                    Biblioteca de materiais
                  </h3>
                  <p className="mt-2 text-sm text-[#927c7d]">
                    Cadastre e organize fundos, molduras, elementos e imagens
                    disponíveis na plataforma.
                  </p>
                </div>

                {libraryError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
                  >
                    {libraryError}
                  </div>
                )}

                {libraryMessage && (
                  <div
                    role="status"
                    className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
                  >
                    {libraryMessage}
                  </div>
                )}

                {/* FORMULÁRIO DE CADASTRO */}
                <div className="rounded-2xl border border-[#f0e7e7] bg-white p-6 shadow-sm">
                  <h4 className="font-bold">Adicionar novo material</h4>

                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Nome do material
                      </label>
                      <input
                        value={libraryName}
                        onChange={(event) =>
                          setLibraryName(event.target.value)
                        }
                        placeholder="Ex.: Fundo floral rosa"
                        className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] px-4 py-3 text-sm outline-none focus:border-[#bd8290]"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Categoria
                      </label>
                      <select
                        value={libraryCategory}
                        onChange={(event) =>
                          setLibraryCategory(event.target.value)
                        }
                        className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] px-4 py-3 text-sm outline-none focus:border-[#bd8290]"
                      >
                        {libraryCategories.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Tema do material
                      </label>
                      <select
                        value={libraryTheme}
                        onChange={(event) =>
                          setLibraryTheme(event.target.value)
                        }
                        className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] px-4 py-3 text-sm outline-none focus:border-[#bd8290]"
                      >
                        {libraryThemes.map((theme) => (
                          <option key={theme} value={theme}>
                            {theme}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-2 block text-sm font-semibold">
                        Descrição
                      </label>
                      <textarea
                        value={libraryDescription}
                        onChange={(event) =>
                          setLibraryDescription(event.target.value)
                        }
                        placeholder="Descreva o material..."
                        rows={3}
                        className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] px-4 py-3 text-sm outline-none focus:border-[#bd8290]"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="mb-2 block text-sm font-semibold">
                        Arquivo de imagem
                      </label>
                      <input
                        id="library-file"
                        type="file"
                        accept="image/*"
                        onChange={(event) =>
                          setLibraryFile(event.target.files?.[0] ?? null)
                        }
                        className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] p-3 text-sm"
                      />

                      {libraryFile && (
                        <p className="mt-2 text-xs text-[#927c7d]">
                          Arquivo selecionado: {libraryFile.name}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleLibraryUpload}
                    disabled={libraryUploading}
                    className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#bd8290] px-5 py-3 text-sm font-semibold text-white hover:bg-[#a96f7d] disabled:opacity-50"
                  >
                    {libraryUploading ? (
                      <Loader2 size={17} className="animate-spin" />
                    ) : (
                      <Upload size={17} />
                    )}
                    {libraryUploading
                      ? "Enviando..."
                      : "Adicionar à biblioteca"}
                  </button>
                </div>

                {/* PESQUISA E FILTROS */}
                <div className="rounded-2xl border border-[#f0e7e7] bg-white p-5 shadow-sm">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="relative">
                      <Search
                        size={18}
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-[#b49d9e]"
                      />
                      <input
                        value={librarySearch}
                        onChange={(event) =>
                          setLibrarySearch(event.target.value)
                        }
                        placeholder="Pesquisar material..."
                        className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#bd8290]"
                      />
                    </div>

                    <select
                      value={libraryFilter}
                      onChange={(event) =>
                        setLibraryFilter(event.target.value)
                      }
                      aria-label="Filtrar por categoria"
                      className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] px-4 py-3 text-sm outline-none focus:border-[#bd8290]"
                    >
                      <option value="Todas">Todas as categorias</option>
                      {libraryCategories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>

                    <select
                      value={libraryThemeFilter}
                      onChange={(event) =>
                        setLibraryThemeFilter(event.target.value)
                      }
                      aria-label="Filtrar por tema"
                      className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] px-4 py-3 text-sm outline-none focus:border-[#bd8290]"
                    >
                      <option value="Todos">Todos os temas</option>
                      {libraryThemes.map((theme) => (
                        <option key={theme} value={theme}>
                          {theme}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#927c7d]">
                    <span>
                      {filteredLibraryAssets.length} de{" "}
                      {libraryAssets.length} materiais
                    </span>

                    {(librarySearch ||
                      libraryFilter !== "Todas" ||
                      libraryThemeFilter !== "Todos") && (
                      <button
                        type="button"
                        onClick={() => {
                          setLibrarySearch("");
                          setLibraryFilter("Todas");
                          setLibraryThemeFilter("Todos");
                        }}
                        className="font-semibold text-[#a96f7d] hover:underline"
                      >
                        Limpar filtros
                      </button>
                    )}
                  </div>
                </div>

                {/* LISTAGEM DA BIBLIOTECA */}
                {libraryLoading ? (
                  <div className="rounded-2xl border border-[#f0e7e7] bg-white p-12 text-center">
                    <Loader2
                      size={32}
                      className="mx-auto animate-spin text-[#bd8290]"
                    />
                    <p className="mt-3 text-sm text-[#927c7d]">
                      Carregando biblioteca...
                    </p>
                  </div>
                ) : filteredLibraryAssets.length === 0 ? (
                  <div className="rounded-2xl border border-[#f0e7e7] bg-white p-12 text-center">
                    <ImageIcon
                      size={36}
                      className="mx-auto text-[#c8b5b5]"
                    />
                    <p className="mt-3 font-semibold">
                      Nenhum material encontrado
                    </p>
                    <p className="mt-1 text-sm text-[#927c7d]">
                      {libraryAssets.length > 0
                        ? "Tente alterar a pesquisa ou os filtros."
                        : "Adicione uma imagem para começar sua biblioteca."}
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredLibraryAssets.map((asset) => (
                      <div
                        key={asset.id}
                        className="overflow-hidden rounded-2xl border border-[#f0e7e7] bg-white shadow-sm"
                      >
                        <div className="aspect-square bg-[#fffaf7]">
                          {asset.imageUrl ? (
                            <img
                              src={asset.imageUrl}
                              alt={asset.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-sm text-[#927c7d]">
                              Imagem indisponível
                            </div>
                          )}
                        </div>

                        <div className="space-y-3 p-4">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-bold">{asset.name}</h4>

                              <span
                                className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-semibold ${
                                  asset.is_active
                                    ? "bg-green-50 text-green-700"
                                    : "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {asset.is_active ? "Ativo" : "Inativo"}
                              </span>
                            </div>

                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <span className="rounded-full bg-[#f7eded] px-2 py-1 text-[10px] font-semibold text-[#a96f7d]">
                                {asset.category}
                              </span>

                              <span className="rounded-full bg-[#f3eefb] px-2 py-1 text-[10px] font-semibold text-[#7b5ea7]">
                                {asset.theme || "Sem tema"}
                              </span>
                            </div>

                            {asset.description && (
                              <p className="mt-2 text-xs leading-relaxed text-[#927c7d]">
                                {asset.description}
                              </p>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => openLibraryEditor(asset)}
                              className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#f7eded] px-2 py-2 text-xs font-semibold text-[#a96f7d] hover:bg-[#f1e1e3]"
                            >
                              <Pencil size={14} />
                              Editar
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleLibraryAsset(asset)}
                              className="rounded-lg border border-[#eadfdf] px-2 py-2 text-xs font-semibold text-[#806f70] hover:bg-[#fff7f5]"
                            >
                              {asset.is_active ? "Desativar" : "Ativar"}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteLibraryAsset(asset)}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-500 hover:bg-red-50"
                          >
                            <Trash2 size={14} />
                            Excluir material
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* MODAL DE EDIÇÃO */}
                {editingAsset && (
                  <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xl font-bold">Editar material</h3>

                        <button
                          type="button"
                          onClick={() => setEditingAsset(null)}
                          aria-label="Fechar edição"
                          className="rounded-lg p-2 text-[#927c7d] hover:bg-[#fff7f5]"
                        >
                          <X size={21} />
                        </button>
                      </div>

                      <div className="mt-5 space-y-4">
                        <div>
                          <label className="mb-2 block text-sm font-semibold">
                            Nome
                          </label>
                          <input
                            value={editLibraryName}
                            onChange={(event) =>
                              setEditLibraryName(event.target.value)
                            }
                            className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] px-4 py-3 text-sm outline-none focus:border-[#bd8290]"
                          />
                        </div>

                        <div>
                          <label className="mb-2 block text-sm font-semibold">
                            Categoria
                          </label>
                          <select
                            value={editLibraryCategory}
                            onChange={(event) =>
                              setEditLibraryCategory(event.target.value)
                            }
                            className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] px-4 py-3 text-sm outline-none focus:border-[#bd8290]"
                          >
                            {libraryCategories.map((category) => (
                              <option key={category} value={category}>
                                {category}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-2 block text-sm font-semibold">
                            Tema do material
                          </label>
                          <select
                            value={editLibraryTheme}
                            onChange={(event) =>
                              setEditLibraryTheme(event.target.value)
                            }
                            className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] px-4 py-3 text-sm outline-none focus:border-[#bd8290]"
                          >
                            {libraryThemes.map((theme) => (
                              <option key={theme} value={theme}>
                                {theme}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="mb-2 block text-sm font-semibold">
                            Descrição
                          </label>
                          <textarea
                            value={editLibraryDescription}
                            onChange={(event) =>
                              setEditLibraryDescription(event.target.value)
                            }
                            rows={3}
                            className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] px-4 py-3 text-sm outline-none focus:border-[#bd8290]"
                          />
                        </div>
                      </div>

                      <div className="mt-6 flex gap-3">
                        <button
                          type="button"
                          onClick={() => setEditingAsset(null)}
                          disabled={librarySaving}
                          className="flex-1 rounded-xl border border-[#eadfdf] px-4 py-3 text-sm font-semibold text-[#806f70]"
                        >
                          Cancelar
                        </button>

                        <button
                          type="button"
                          onClick={handleSaveLibraryEdit}
                          disabled={librarySaving}
                          className="flex-1 rounded-xl bg-[#bd8290] px-4 py-3 text-sm font-semibold text-white hover:bg-[#a96f7d] disabled:opacity-50"
                        >
                          {librarySaving
                            ? "Salvando..."
                            : "Salvar alterações"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TEMPLATES */}
            {activePage === "Templates" && (
              <div className="space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      Templates
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Gerencie os modelos editáveis de convites do MenuFlow.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      router.push("/cliente/convite/novo?mode=template")
                    }
                    className="rounded-xl bg-gray-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-gray-700"
                  >
                    + Criar novo template
                  </button>
                </div>

                {templatesError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {templatesError}
                  </div>
                )}

                {templatesMessage && (
                  <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    {templatesMessage}
                  </div>
                )}

                {templatesLoading ? (
                  <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-8 text-gray-500">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Carregando templates...
                  </div>
                ) : templates.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
                    <PanelsTopLeft className="mx-auto h-10 w-10 text-gray-400" />

                    <h3 className="mt-4 text-lg font-semibold text-gray-900">
                      Crie seus templates de convite
                    </h3>

                    <p className="mt-2 text-sm text-gray-500">
                      Monte modelos personalizados usando fundos, molduras e
                      elementos da Biblioteca.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {templates.map((template) => (
                      <div
                        key={template.id}
                        className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
                      >
                        {template.preview_url ? (
                          <img
                            src={template.preview_url}
                            alt={template.name}
                            className="h-44 w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-44 items-center justify-center bg-gray-100">
                            <PanelsTopLeft className="h-12 w-12 text-gray-400" />
                          </div>
                        )}

                        <div className="space-y-3 p-5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="mt-2 space-y-1">
                              <p className="text-xs text-gray-500">
                                <strong>Tipo de convite:</strong>{" "}
                                {template.invitation_type}
                              </p>

                              <p className="text-xs text-gray-500">
                                <strong>Categoria visual:</strong>{" "}
                                {template.visual_category}
                              </p>
                            </div>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${
                                template.is_active
                                  ? "bg-green-100 text-green-700"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {template.is_active ? "Ativo" : "Inativo"}
                            </span>
                          </div>

                          <p className="text-sm text-gray-600">
                            {template.description || "Sem descrição."}
                          </p>

                          <div className="flex gap-2">
                            <a
                              href={`/cliente/convite/novo?mode=preview&templateId=${template.id}`}
                              className="inline-flex flex-1 items-center justify-center rounded-xl border border-gray-300 px-3 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              Visualizar
                            </a>

                            <a
                              href={`/cliente/convite/novo?mode=template&templateId=${template.id}`}
                              className="inline-flex flex-1 items-center justify-center rounded-xl bg-gray-900 px-3 py-3 text-sm font-medium text-white transition hover:bg-gray-700"
                            >
                              <Pencil className="mr-2 h-4 w-4" />
                              Editar
                            </a>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}