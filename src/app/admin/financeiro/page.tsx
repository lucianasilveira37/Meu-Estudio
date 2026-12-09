
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import {
  Wallet,
  LayoutDashboard,
  Users,
  Image as ImageIcon,
  Clock,
  CheckCircle2,
  XCircle,
  ExternalLink,
  RefreshCw,
  Loader2,
  AlertCircle,
  LogOut,
  FileText,
} from "lucide-react";

type Payment = {
  id: string;
  user_id: string;
  plan_id: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
  proof_path: string | null;
  created_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  plan?: {
    name: string;
    duration_days: number | null;
  } | null;
  client?: {
    name: string | null;
    email: string | null;
  } | null;
};

type PaymentFilter = "all" | "pending" | "approved" | "rejected";

const supabase = createClient();

function money(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value || 0));
}

function date(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default function AdminFinanceiroPage() {
  const router = useRouter();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [filter, setFilter] = useState<PaymentFilter>("pending");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [adminName, setAdminName] = useState("Administrador");

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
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

      setAdminName(
        user.user_metadata?.name ||
        user.email ||
        "Administrador"
      );

      const { data, error: paymentError } = await supabase
        .from("payment_requests")
        .select(`
          id,
          user_id,
          plan_id,
          amount,
          status,
          proof_path,
          created_at,
          reviewed_at,
          reviewed_by
        `)
        .order("created_at", { ascending: false });

      if (paymentError) throw paymentError;

      const paymentRows = data || [];

      const userIds = [
        ...new Set(paymentRows.map((payment) => payment.user_id)),
      ];

      const planIds = [
        ...new Set(paymentRows.map((payment) => payment.plan_id)),
      ];

      const [{ data: clients, error: clientsError }, { data: plans, error: plansError }] =
        await Promise.all([
          userIds.length
            ? supabase
                .from("client_profiles")
                .select("id, name, email")
                .in("id", userIds)
            : Promise.resolve({ data: [], error: null }),

          planIds.length
            ? supabase
                .from("subscription_plans")
                .select("id, name, duration_days")
                .in("id", planIds)
            : Promise.resolve({ data: [], error: null }),
        ]);

      if (clientsError) throw clientsError;
      if (plansError) throw plansError;

      const enriched: Payment[] = paymentRows.map((payment) => ({
        ...payment,
        client:
          clients?.find((client) => client.id === payment.user_id) || null,
        plan:
          plans?.find((plan) => plan.id === payment.plan_id) || null,
      }));

      setPayments(enriched);
    } catch (err) {
      console.error(err);
      setError("Não foi possível carregar os pagamentos.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  async function reviewPayment(
    payment: Payment,
    decision: "approved" | "rejected"
  ) {
    const action = decision === "approved" ? "aprovar" : "rejeitar";

    if (
      !window.confirm(
        `Tem certeza de que deseja ${action} o pagamento de ${money(payment.amount)}?`
      )
    ) {
      return;
    }

    setProcessing(payment.id);
    setMessage("");
    setError("");

    try {
      const { error: reviewError } = await supabase.rpc(
        "review_payment_request",
        {
          p_request_id: payment.id,
          p_decision: decision,
        }
      );

      if (reviewError) throw reviewError;

      setMessage(
        decision === "approved"
          ? "Pagamento aprovado e assinatura ativada com sucesso!"
          : "Pagamento rejeitado com sucesso."
      );

      await loadPayments();
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível processar o pagamento."
      );
    } finally {
      setProcessing(null);
    }
  }

  async function viewProof(payment: Payment) {
    if (!payment.proof_path) {
      setError("Este pagamento não possui comprovante anexado.");
      return;
    }

    setError("");

    const { data, error: fileError } = await supabase.storage
      .from("comprovantes-pix")
      .createSignedUrl(payment.proof_path, 60);

    if (fileError || !data?.signedUrl) {
      setError("Não foi possível abrir o comprovante.");
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  const pendingCount = payments.filter(
    (payment) => payment.status === "pending"
  ).length;

  const approvedCount = payments.filter(
    (payment) => payment.status === "approved"
  ).length;

  const rejectedCount = payments.filter(
    (payment) => payment.status === "rejected"
  ).length;

  const totalApproved = payments
    .filter((payment) => payment.status === "approved")
    .reduce((total, payment) => total + Number(payment.amount), 0);

  const visiblePayments = payments.filter((payment) =>
    filter === "all" ? true : payment.status === filter
  );

  const statusLabel = {
    pending: "Pendente",
    approved: "Aprovado",
    rejected: "Rejeitado",
  };

  const statusStyle = {
    pending: "bg-amber-50 text-amber-700",
    approved: "bg-green-50 text-green-700",
    rejected: "bg-red-50 text-red-700",
  };

  return (
    <div className="min-h-screen bg-[#faf7f7] md:flex">
      {/* MENU LATERAL */}
      <aside className="flex w-full flex-col border-r border-[#f0e3e4] bg-white md:min-h-screen md:w-64">
        <div className="border-b border-[#f0e3e4] p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f5e9e9] text-[#bd8290]">
              <Wallet size={23} />
            </div>
            <div>
              <h2 className="font-bold text-[#493b3b]">
                Painel Admin
              </h2>
              <p className="text-xs text-[#a38e90]">
                Gestão da plataforma
              </p>
            </div>
          </div>
        </div>

        <nav className="flex flex-1 flex-row flex-wrap gap-2 p-4 md:flex-col">
          <Link
            href="/admin"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-600 transition hover:bg-[#fff5f6] hover:text-[#98636b]"
          >
            <LayoutDashboard size={19} />
            Dashboard
          </Link>

          <Link
            href="/admin"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-600 transition hover:bg-[#fff5f6] hover:text-[#98636b]"
          >
            <Users size={19} />
            Clientes
          </Link>

          <Link
            href="/admin"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-600 transition hover:bg-[#fff5f6] hover:text-[#98636b]"
          >
            <ImageIcon size={19} />
            Biblioteca
          </Link>

          <Link
            href="/admin/financeiro"
            className="flex items-center gap-3 rounded-xl bg-[#f8eeee] px-4 py-3 text-sm font-semibold text-[#98636b]"
          >
            <Wallet size={19} />
            Financeiro
          </Link>
        </nav>

        <div className="border-t border-[#f0e3e4] p-4">
          <p className="mb-3 truncate px-3 text-xs text-gray-500">
            {adminName}
          </p>

          <button
            onClick={signOut}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-gray-600 transition hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={19} />
            Sair
          </button>
        </div>
      </aside>

      {/* CONTEÚDO */}
      <main className="min-w-0 flex-1 p-5 sm:p-8">
        <div className="mx-auto max-w-7xl">
          <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold text-[#493b3b]">
                Financeiro e assinaturas
              </h1>
              <p className="mt-1 text-sm text-[#927c7d]">
                Gerencie pagamentos e assinaturas dos clientes.
              </p>
            </div>

            <button
              onClick={loadPayments}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e8d5d7] bg-white px-4 py-3 text-sm font-semibold text-[#98636b] transition hover:bg-[#fff5f6] disabled:opacity-50"
            >
              <RefreshCw size={17} />
              Atualizar
            </button>
          </header>

          {/* MENSAGENS */}
          {message && (
            <div className="mb-6 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              <CheckCircle2 size={19} />
              {message}
            </div>
          )}

          {error && (
            <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={19} />
              {error}
            </div>
          )}

          {/* RESUMO */}
          <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-[#f0e3e4] bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm text-gray-500">Pendentes</p>
                <Clock className="text-amber-500" size={21} />
              </div>
              <p className="text-3xl font-bold text-[#493b3b]">
                {pendingCount}
              </p>
            </div>

            <div className="rounded-2xl border border-[#f0e3e4] bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm text-gray-500">Aprovados</p>
                <CheckCircle2 className="text-green-600" size={21} />
              </div>
              <p className="text-3xl font-bold text-[#493b3b]">
                {approvedCount}
              </p>
            </div>

            <div className="rounded-2xl border border-[#f0e3e4] bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm text-gray-500">Rejeitados</p>
                <XCircle className="text-red-500" size={21} />
              </div>
              <p className="text-3xl font-bold text-[#493b3b]">
                {rejectedCount}
              </p>
            </div>

            <div className="rounded-2xl border border-[#f0e3e4] bg-white p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm text-gray-500">Total aprovado</p>
                <Wallet className="text-[#bd8290]" size={21} />
              </div>
              <p className="text-2xl font-bold text-[#493b3b]">
                {money(totalApproved)}
              </p>
            </div>
          </section>

          {/* LISTA */}
          <section className="overflow-hidden rounded-2xl border border-[#f0e3e4] bg-white">
            <div className="flex flex-col gap-4 border-b border-[#f0e3e4] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-bold text-[#493b3b]">
                  Solicitações de pagamento
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Confira os comprovantes antes de aprovar.
                </p>
              </div>

              <select
                value={filter}
                onChange={(event) =>
                  setFilter(event.target.value as PaymentFilter)
                }
                className="rounded-xl border border-[#eadadc] bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-[#bd8290]"
              >
                <option value="pending">Pendentes</option>
                <option value="approved">Aprovados</option>
                <option value="rejected">Rejeitados</option>
                <option value="all">Todos</option>
              </select>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
                <Loader2 className="animate-spin" size={22} />
                Carregando pagamentos...
              </div>
            ) : visiblePayments.length === 0 ? (
              <div className="p-12 text-center">
                <FileText
                  className="mx-auto mb-3 text-[#c9a6ab]"
                  size={36}
                />
                <p className="font-semibold text-[#493b3b]">
                  Nenhuma solicitação encontrada.
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Os pagamentos aparecerão aqui quando os clientes enviarem seus comprovantes.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#f0e8e8]">
                {visiblePayments.map((payment) => (
                  <article
                    key={payment.id}
                    className="p-5 transition hover:bg-[#fffafa]"
                  >
                    <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-[#493b3b]">
                            {payment.client?.name || "Cliente"}
                          </h3>

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle[payment.status]}`}
                          >
                            {statusLabel[payment.status]}
                          </span>
                        </div>

                        <p className="break-all text-sm text-gray-500">
                          {payment.client?.email || payment.user_id}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-600">
                          <span>
                            <strong>Plano:</strong>{" "}
                            {payment.plan?.name || "Plano não encontrado"}
                          </span>

                          <span>
                            <strong>Valor:</strong>{" "}
                            {money(payment.amount)}
                          </span>

                          <span>
                            <strong>Enviado:</strong>{" "}
                            {date(payment.created_at)}
                          </span>

                          {payment.reviewed_at && (
                            <span>
                              <strong>Analisado:</strong>{" "}
                              {date(payment.reviewed_at)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => viewProof(payment)}
                          disabled={!payment.proof_path}
                          className="inline-flex items-center gap-2 rounded-xl border border-[#e6d1d4] bg-white px-4 py-2.5 text-sm font-semibold text-[#98636b] transition hover:bg-[#fff3f4] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ExternalLink size={16} />
                          Comprovante
                        </button>

                        {payment.status === "pending" && (
                          <>
                            <button
                              onClick={() =>
                                reviewPayment(payment, "approved")
                              }
                              disabled={processing === payment.id}
                              className="inline-flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-50"
                            >
                              {processing === payment.id ? (
                                <Loader2 className="animate-spin" size={16} />
                              ) : (
                                <CheckCircle2 size={16} />
                              )}
                              Aprovar
                            </button>

                            <button
                              onClick={() =>
                                reviewPayment(payment, "rejected")
                              }
                              disabled={processing === payment.id}
                              className="inline-flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                            >
                              <XCircle size={16} />
                              Rejeitar
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <p className="mt-5 text-xs leading-relaxed text-gray-400">
            Confira o comprovante e a confirmação do recebimento antes de aprovar.
            A aprovação ativa a assinatura cadastrada para o cliente.
          </p>
        </div>
      </main>
    </div>
  );
}
