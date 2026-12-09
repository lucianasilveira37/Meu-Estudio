
"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { gerarPayloadPix, type PixKeyType } from "@/lib/pix";
import QRCode from "qrcode";
import Link from "next/link";
import {
  Wallet,
  Clock,
  CreditCard,
  Copy,
  CheckCircle2,
  Upload,
  Loader2,
  FileText,
  AlertCircle,
} from "lucide-react";

type Plan = {
  id: string;
  name: string;
  price: number;
  duration_days: number | null;
  max_invitations: number | null;
};

type Payment = {
  id: string;
  plan_id: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
  proof_path: string | null;
  created_at: string;
};

type Subscription = {
  id: string;
  plan_id: string;
  status: "inactive" | "trial" | "active" | "expired";
  starts_at: string | null;
  expires_at: string | null;
};

const PIX_KEY_TYPE = (
  process.env.NEXT_PUBLIC_PIX_KEY_TYPE || "random"
) as PixKeyType;

const PIX_KEY = process.env.NEXT_PUBLIC_PIX_KEY || "";
const PIX_BENEFICIARY =
  process.env.NEXT_PUBLIC_PIX_BENEFICIARY || "";
const PIX_CITY = process.env.NEXT_PUBLIC_PIX_CITY || "";

function formatMoney(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

function formatDate(value: string | null) {
  if (!value) return "Não informado";

  return new Date(value).toLocaleDateString("pt-BR");
}

function getPaymentLabel(status: Payment["status"]) {
  if (status === "approved") return "Aprovado";
  if (status === "rejected") return "Recusado";
  return "Aguardando análise";
}

function getSubscriptionLabel(status: Subscription["status"]) {
  if (status === "active") return "Assinatura ativa";
  if (status === "trial") return "Período gratuito";
  if (status === "expired") return "Assinatura expirada";
  return "Sem assinatura ativa";
}





export default function FinanceiroClientePage() {
  const supabase = createClient();

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [subscription, setSubscription] =
    useState<Subscription | null>(null);

  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [pixPayload, setPixPayload] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Faça login para acessar o financeiro.");
         }
         console.log("USUÁRIO LOGADO NO FINANCEIRO:", user.id);

      const [plansResult, paymentsResult, subscriptionResult] =
        await Promise.all([
          supabase
            .from("subscription_plans")
            .select("id, name, price, duration_days, max_invitations")
            .eq("is_active", true)
            .order("price", { ascending: true }),

          supabase
            .from("payment_requests")
            .select("id, plan_id, amount, status, proof_path, created_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false }),

          supabase
            .from("user_subscriptions")
            .select("id, plan_id, status, starts_at, expires_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle(),
        ]);

      if (plansResult.error) throw plansResult.error;
      if (paymentsResult.error) throw paymentsResult.error;

      console.log("PAGAMENTOS ENCONTRADOS:", paymentsResult.data);
console.log("ERRO NA CONSULTA:", paymentsResult.error);
      if (subscriptionResult.error) throw subscriptionResult.error;

      const loadedPlans = (plansResult.data || []) as Plan[];

      setPlans(loadedPlans);
      setPayments((paymentsResult.data || []) as Payment[]);
      setSubscription(
        subscriptionResult.data as Subscription | null
      );

      setSelectedPlan((current) => {
        if (current) {
          return loadedPlans.find((p) => p.id === current.id) || null;
        }

        return loadedPlans[0] || null;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os dados financeiros."
      );
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectPlan = async (plan: Plan) => {
    setSelectedPlan(plan);
    setPixPayload("");
    setQrCode("");
    setError("");
    setMessage("");

    if (!PIX_KEY || !PIX_BENEFICIARY || !PIX_CITY) {
      setError(
        "Os dados do PIX ainda não foram configurados."
      );
      return;
    }

    try {
      const payload = gerarPayloadPix({
        tipo: PIX_KEY_TYPE,
        chave: PIX_KEY,
        beneficiario: PIX_BENEFICIARY,
        cidade: PIX_CITY,
        valor: Number(plan.price),
      });

      const image = await QRCode.toDataURL(payload, {
        width: 280,
        margin: 2,
        errorCorrectionLevel: "M",
      });

      setPixPayload(payload);
      setQrCode(image);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível gerar o PIX."
      );
    }
  };


  

  useEffect(() => {
    if (selectedPlan && plans.length > 0 && !pixPayload && !qrCode) {
      selectPlan(selectedPlan);
    }
    // A geração inicial acontece quando os planos são carregados.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plans]);

  const handleCopyPix = async () => {
    if (!pixPayload) return;

    try {
      await navigator.clipboard.writeText(pixPayload);
      setMessage("Código PIX copiado!");
    } catch {
      setError("Não foi possível copiar o código PIX.");
    }
  };

  const handleSubmitProof = async () => {
    setError("");
    setMessage("");

    if (!selectedPlan) {
      setError("Selecione um plano.");
      return;
    }

    if (!proofFile) {
      setError("Selecione o comprovante do pagamento.");
      return;
    }

    const isImage = proofFile.type.startsWith("image/");
    const isPdf = proofFile.type === "application/pdf";

    if (!isImage && !isPdf) {
      setError("Envie uma imagem ou arquivo PDF.");
      return;
    }

    if (proofFile.size > 5 * 1024 * 1024) {
      setError("O comprovante deve ter no máximo 5 MB.");
      return;
    }

    setSending(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("Sua sessão expirou. Entre novamente.");
      }

      const safeName = proofFile.name.replace(
        /[^a-zA-Z0-9._-]/g,
        "_"
      );

      const filePath =
        `${user.id}/${crypto.randomUUID()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from("comprovantes-pix")
        .upload(filePath, proofFile, {
          upsert: false,
          contentType: proofFile.type,
        });

      if (uploadError) throw uploadError;

      const { error: insertError } = await supabase
        .from("payment_requests")
        .insert({
          user_id: user.id,
          plan_id: selectedPlan.id,
          amount: selectedPlan.price,
          status: "pending",
          proof_path: filePath,
        });

      if (insertError) throw insertError;

      setProofFile(null);
      setMessage(
        "Comprovante enviado! Seu pagamento está aguardando análise."
      );

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível enviar o comprovante."
      );
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fffaf7]">
        <div className="text-center">
          <Loader2
            size={34}
            className="mx-auto animate-spin text-[#bd8290]"
          />
          <p className="mt-3 text-sm text-[#927c7d]">
            Carregando financeiro...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fffaf7] px-4 py-8 text-[#493d3e] sm:px-6">
      <div className="mx-auto max-w-6xl space-y-8">
       
<header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
  <div className="flex items-center gap-3">
    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5e9e9] text-[#bd8290]">
      <Wallet size={25} />
    </div>

    <div>
      <h1 className="text-2xl font-bold">
        Financeiro
      </h1>
      <p className="text-sm text-[#927c7d]">
        Planos, pagamentos e sua assinatura.
      </p>
    </div>
  </div>

  <Link
    href="/cliente"
    className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-[#d9b9bd] bg-white px-5 py-3 text-sm font-semibold text-[#98636b] transition hover:bg-[#fff0f2]"
  >
    ← Voltar para o painel
  </Link>
</header>


        {error && (
          <div
            role="alert"
            className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={19} className="shrink-0" />
            {error}
          </div>
        )}

        {message && (
          <div
            role="status"
            className="flex gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
          >
            <CheckCircle2 size={19} className="shrink-0" />
            {message}
          </div>
        )}

        <section className="rounded-2xl border border-[#f0e7e7] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <Clock size={23} className="text-[#bd8290]" />
            <h2 className="text-lg font-bold">
              Situação da sua assinatura
            </h2>
          </div>

          {subscription ? (
            <div className="mt-4 space-y-2">
              <p className="font-semibold text-[#a96f7d]">
                {getSubscriptionLabel(subscription.status)}
              </p>
              <p className="text-sm text-[#927c7d]">
                Início: {formatDate(subscription.starts_at)}
              </p>
              <p className="text-sm text-[#927c7d]">
                Vencimento: {formatDate(subscription.expires_at)}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-[#927c7d]">
              Nenhuma assinatura registrada até o momento.
            </p>
          )}

          <p className="mt-4 rounded-xl bg-[#fffaf7] p-4 text-sm text-[#806f70]">
            O período gratuito de 7 dias depende da configuração
            da assinatura no banco de dados. Esta página não inicia
            nem renova o período automaticamente.
          </p>
        </section>

        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold">Escolha seu plano</h2>
            <p className="mt-1 text-sm text-[#927c7d]">
              Selecione uma opção para visualizar os dados do PIX.
            </p>
          </div>

          {plans.length === 0 ? (
            <div className="rounded-2xl border border-[#f0e7e7] bg-white p-8 text-center text-sm text-[#927c7d]">
              Nenhum plano ativo foi encontrado.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {plans.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => selectPlan(plan)}
                  className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition ${
                    selectedPlan?.id === plan.id
                      ? "border-[#bd8290] ring-2 ring-[#bd8290]/20"
                      : "border-[#f0e7e7] hover:border-[#d8b5bc]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <CreditCard
                      size={23}
                      className="text-[#bd8290]"
                    />
                    {selectedPlan?.id === plan.id && (
                      <CheckCircle2
                        size={20}
                        className="text-[#bd8290]"
                      />
                    )}
                  </div>

                  <h3 className="mt-4 text-lg font-bold">
                    {plan.name}
                  </h3>

                  <p className="mt-2 text-2xl font-bold text-[#a96f7d]">
                    {formatMoney(Number(plan.price))}
                  </p>

                  <p className="mt-2 text-xs text-[#927c7d]">
                    {plan.duration_days
                      ? `${plan.duration_days} dias`
                      : "Pagamento único"}
                  </p>

                  {plan.max_invitations !== null && (
                    <p className="mt-1 text-xs text-[#927c7d]">
                      Até {plan.max_invitations} convite(s)
                    </p>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>

        {selectedPlan && (
          <section className="rounded-2xl border border-[#f0e7e7] bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">
              Pagamento por PIX
            </h2>

            <p className="mt-1 text-sm text-[#927c7d]">
              Plano selecionado: {selectedPlan.name}
            </p>

            <p className="mt-2 text-2xl font-bold text-[#a96f7d]">
              {formatMoney(Number(selectedPlan.price))}
            </p>

            {qrCode ? (
              <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div className="flex flex-col items-center rounded-2xl bg-[#fffaf7] p-5">
                  <img
                    src={qrCode}
                    alt="QR Code para pagamento PIX"
                    className="h-64 w-64 max-w-full object-contain"
                  />
                  <p className="mt-3 text-center text-xs text-[#927c7d]">
                    Abra o aplicativo do banco e escaneie o QR Code.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Código PIX copia e cola
                    </label>
                    <textarea
                      readOnly
                      value={pixPayload}
                      rows={5}
                      className="w-full break-all rounded-xl border border-[#eadfdf] bg-[#fffaf7] p-3 text-xs text-[#806f70]"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyPix}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#eadfdf] px-4 py-3 text-sm font-semibold text-[#806f70] hover:bg-[#fff7f5]"
                  >
                    <Copy size={17} />
                    Copiar código PIX
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-5 rounded-xl bg-[#fffaf7] p-4 text-sm text-[#927c7d]">
                Configure os dados do PIX para exibir o QR Code.
              </p>
            )}

            <div className="mt-8 border-t border-[#f0e7e7] pt-6">
              <h3 className="font-bold">
                Enviar comprovante
              </h3>

              <p className="mt-1 text-sm text-[#927c7d]">
                Depois de realizar o pagamento, envie o comprovante
                para análise administrativa.
              </p>

              <div className="mt-4">
                <label
                  htmlFor="payment-proof"
                  className="mb-2 block text-sm font-semibold"
                >
                  Arquivo do comprovante
                </label>

                <input
                  id="payment-proof"
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(event) =>
                    setProofFile(event.target.files?.[0] || null)
                  }
                  className="w-full rounded-xl border border-[#eadfdf] bg-[#fffaf7] p-3 text-sm"
                />

                {proofFile && (
                  <p className="mt-2 flex items-center gap-2 text-xs text-[#927c7d]">
                    <FileText size={15} />
                    {proofFile.name}
                  </p>
                )}

                <p className="mt-2 text-xs text-[#927c7d]">
                  Formatos aceitos: imagem ou PDF. Limite: 5 MB.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSubmitProof}
                disabled={sending || !proofFile}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#bd8290] px-5 py-3 text-sm font-semibold text-white hover:bg-[#a96f7d] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {sending ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Upload size={17} />
                )}
                {sending
                  ? "Enviando comprovante..."
                  : "Enviar comprovante"}
              </button>
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-[#f0e7e7] bg-white shadow-sm">
          <div className="border-b border-[#f0e7e7] p-5">
            <h2 className="text-lg font-bold">
              Histórico de pagamentos
            </h2>
            <p className="mt-1 text-sm text-[#927c7d]">
              Acompanhe suas solicitações de pagamento.
            </p>
          </div>

          {payments.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#927c7d]">
              Você ainda não possui pagamentos registrados.
            </p>
          ) : (
            <div className="divide-y divide-[#f0e7e7]">
              {payments.map((payment) => {
                const plan = plans.find(
                  (item) => item.id === payment.plan_id
                );

                return (
                  <div
                    key={payment.id}
                    className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-semibold">
                        {plan?.name || "Plano"}
                      </p>
                      <p className="mt-1 text-xs text-[#927c7d]">
                        {formatDate(payment.created_at)}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#a96f7d]">
                        {formatMoney(Number(payment.amount))}
                      </p>
                    </div>

                    <span
                      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                        payment.status === "approved"
                          ? "bg-green-50 text-green-700"
                          : payment.status === "rejected"
                          ? "bg-red-50 text-red-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {getPaymentLabel(payment.status)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <p className="text-center text-xs leading-relaxed text-[#927c7d]">
          O envio do comprovante não representa confirmação do pagamento.
          A assinatura será liberada somente após a conferência e aprovação
          pelo responsável administrativo.
        </p>
      </div>
    </main>
  );
}
