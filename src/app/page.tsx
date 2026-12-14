
import Link from "next/link";

import {
  Sparkles,
  Heart,
  MessageCircle,
  Wallet,
  ArrowRight,
  ShieldCheck,
  Home as HomeIcon,
  LayoutGrid,
  CreditCard,
} from "lucide-react";

const features = [
  {
    icon: Heart,
    title: "Convites personalizados",
    description:
      "Crie modelos exclusivos com foto e mapa de localização do evento.",
  },
  {
    icon: Wallet,
    title: "Mais liberdade para escolher, mais facilidade para presentear!",
    description:
      "Crie sua lista de presentes personalizada! Cadastre sua chave Pix para receber contribuições diretamente na sua conta, adicione presentes com links de lojas ou faça sugestões de presentes para seus convidados, de acordo com as opções e configurações disponíveis na plataforma.",
  },
  {
    icon: MessageCircle,
    title: "Confirmação pelo WhatsApp",
    description:
      "Seus convidados confirmam presença e informam acompanhantes com praticidade. Acompanhe as respostas em tempo real e ainda pode imprimir um relatório com convidados.",
  },
];

const navItems = [
  { href: "#inicio", label: "Início", icon: HomeIcon },
  { href: "#recursos", label: "Recursos", icon: LayoutGrid },
  { href: "#planos", label: "Planos", icon: CreditCard },
  { href: "#faq", label: "Dúvidas", icon: MessageCircle },
];

const faqItems = [
  {
    question: "Como envio o convite para os meus convidados?",
    answer:
      "Depois de finalizar seu convite, você terá um link exclusivo. Basta copiar e compartilhar pelo WhatsApp, Instagram ou outra rede social. O convidado acessa pelo navegador, sem precisar baixar um aplicativo.",
  },
  {
    question: "Como funciona o recebimento de presentes via Pix?",
    answer:
      "Você informa sua chave Pix nas configurações do convite. Os convidados podem escolher um presente e realizar o pagamento conforme as instruções exibidas no convite.",
  },
  {
    question: "Posso alterar informações depois que o convite já foi enviado?",
    answer:
      "Sim. Você pode editar as informações do evento pelo painel. O link do convite permanece o mesmo e os convidados poderão consultar a versão atualizada.",
  },
  {
    question: "Como funciona o teste grátis de 7 dias?",
    answer:
      "Você cria sua conta, monta seu convite e experimenta os recursos disponíveis durante 7 dias. Depois, pode escolher o plano que melhor atende às necessidades do seu evento.",
  },
  {
    question: "No Convite Único, por quanto tempo o link fica disponível?",
    answer:
      "O Convite Único não tem mensalidade nem renovação automática. O pagamento é feito uma única vez e o convite fica disponível durante o planejamento do evento, conforme as condições do plano.",
  },
];

const plans = [
  {
    name: "Convite Único",
    description: "Ideal para quem precisa de apenas um convite.",
    price: "R$ 29,90",
    period: "Pagamento único",
    benefits: [
      "1 convite digital",
      "Sem mensalidade",
      "Sem renovação",
      "Sem prazo de vencimento do plano",
      "Confirmação de presença e acompanhantes",
      "Lista de presentes com recebimento via Pix",
    ],
    button: "Escolher Convite Único",
    featured: false,
  },
  {
    name: "Plano Mensal",
    description: "Para quem cria convites com frequência.",
    price: "R$ 69,90",
    period: "Por mês",
    benefits: [
      "Convites ilimitados",
      "Acesso durante 30 dias",
      "Todos os recursos disponíveis no plano",
      "Confirmação de presença e acompanhantes",
      "Lista de presentes com recebimento via Pix",
    ],
    button: "Escolher Plano Mensal",
    featured: true,
  },
  {
    name: "Plano Anual",
    description: "Para quem deseja aproveitar o ano inteiro.",
    price: "R$ 499,90",
    period: "Por ano",
    benefits: [
      "Convites ilimitados",
      "Acesso durante 365 dias",
      "Todos os recursos disponíveis no plano",
      "Confirmação de presença e acompanhantes",
      "Lista de presentes com recebimento via Pix",
    ],
    button: "Escolher Plano Anual",
    featured: false,
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#faf7fc] text-[#29252d]">

      {/* MENU LATERAL */}
      <aside className="fixed left-5 top-1/2 z-50 hidden -translate-y-1/2 2xl:block">
        <nav className="flex flex-col gap-2 rounded-2xl border border-[#e9e2ee] bg-white p-3 shadow-lg shadow-[#604181]/5">
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#716978] transition hover:bg-[#f0e9f8] hover:text-[#76569f]"
              >
                <Icon size={19} />
                {item.label}
              </Link>
            );
          })}

          <div className="my-1 border-t border-[#e9e2ee]" />

          <Link
            href="/login"
            className="rounded-xl bg-[#76569f] px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#604181]"
          >
            Entrar
          </Link>
        </nav>
      </aside>

      {/* MENU PARA CELULAR E TABLET */}
      <nav className="sticky top-0 z-40 flex justify-center gap-1 border-b border-[#e9e2ee] bg-[#faf7fc]/95 px-2 py-3 backdrop-blur 2xl:hidden">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-full px-3 py-2 text-xs font-medium text-[#716978] transition hover:bg-[#f0e9f8] hover:text-[#76569f] sm:px-4 sm:text-sm"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {/* CABEÇALHO */}
      <header className="flex items-center justify-between px-6 py-5 md:px-16">
        <Link href="/" className="flex items-center gap-2">
          <Sparkles className="h-7 w-7 text-[#76569f]" />
          <span className="text-xl font-semibold tracking-tight text-[#29252d]">
            Meu Estúdio
          </span>
        </Link>

        <Link
          href="/login"
          className="rounded-full bg-[#76569f] px-6 py-3 text-sm font-semibold text-white shadow-md shadow-[#76569f]/15 transition hover:bg-[#604181]"
        >
          Entrar
        </Link>
      </header>

      {/* INÍCIO */}
      <section
        id="inicio"
        className="mx-auto grid max-w-7xl scroll-mt-24 items-center gap-12 px-6 py-16 md:grid-cols-2 md:px-16 md:py-24"
      >
        <div>
          <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-[#f0e9f8] px-4 py-2 text-sm font-medium text-[#604181]">
            <Sparkles size={16} />
            Convites digitais interativos com Pix e WhatsApp
          </span>

          <h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight text-[#29252d] md:text-6xl">
            Seu momento especial começa com um convite inesquecível.
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-8 text-[#716978]">
            Crie convites personalizados em minutos, receba confirmações de
            presença pelo WhatsApp e organize os presentes via Pix, tudo em um
            único link.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href="/login"
              className="flex items-center gap-2 rounded-full bg-[#76569f] px-7 py-4 font-semibold text-white shadow-lg shadow-[#76569f]/20 transition hover:-translate-y-1 hover:bg-[#604181]"
            >
              Testar grátis por 7 dias
              <ArrowRight size={18} />
            </Link>
          </div>

          <div className="mt-4 text-sm text-[#716978]">
            Sem cartão de crédito • Cancele quando quiser
          </div>

          <div className="mt-8 flex items-center gap-2 text-sm text-[#716978]">
            <ShieldCheck size={18} className="text-[#76569f]" />
            Área exclusiva e segura para clientes
          </div>
        </div>

        {/* CONVITE DE DEMONSTRAÇÃO */}
        <div className="relative">
          <div className="rounded-[32px] border border-[#e9e2ee] bg-gradient-to-br from-[#f0e9f8] via-[#f8eaf1] to-[#e7dcf2] p-6 shadow-lg shadow-[#604181]/10 md:p-12">
            <div className="rounded-[26px] border border-[#e9e2ee] bg-white p-8 text-center shadow-xl shadow-[#604181]/5 md:p-10">
              <Sparkles className="mx-auto h-9 w-9 text-[#76569f]" />

              <p className="mt-5 text-xs font-semibold uppercase tracking-[0.35em] text-[#76569f]">
                Você está convidado
              </p>

              <h2 className="mt-5 font-serif text-4xl text-[#604181] md:text-5xl">
                Um dia especial
              </h2>

              <div className="mx-auto my-6 h-px w-20 bg-[#c17d9e]" />

              <p className="mx-auto max-w-sm leading-relaxed text-[#716978]">
                Uma celebração cheia de amor e momentos inesquecíveis.
              </p>

              <div className="mt-8 font-serif text-lg italic text-[#c17d9e]">
                Com carinho, esperamos você!
              </div>


              <div className="mt-9 flex justify-center">
                <Link
                  href="/convite/-86539"
                  target="_blank"
                  className="group inline-flex items-center justify-center gap-3 rounded-full bg-[#76569f] px-8 py-4 text-sm font-semibold text-white shadow-md shadow-[#76569f]/20 transition-all duration-300 hover:-translate-y-1 hover:bg-[#604181] hover:shadow-lg"
                >
                  Ver convite de demonstração
                  <ArrowRight
                    size={18}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                </Link>
              </div>


              <p className="mt-4 text-xs tracking-wide text-[#898191]">
                Clique e inspire-se ✨
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* RECURSOS */}
      <section
        id="recursos"
        className="scroll-mt-24 bg-white px-6 py-20 md:px-16"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-[#76569f]">
              Tudo em um só lugar
            </p>

            <h2 className="mt-3 text-3xl font-bold text-[#29252d]">
              Organize sua celebração sem dor de cabeça
            </h2>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <article
                  key={feature.title}
                  className="rounded-3xl border border-[#e9e2ee] bg-white p-8 transition duration-300 hover:-translate-y-1 hover:border-[#cbb9df] hover:shadow-xl hover:shadow-[#604181]/5"
                >
                  <div className="mb-5 inline-flex rounded-2xl bg-[#f0e9f8] p-4 text-[#76569f]">
                    <Icon size={27} />
                  </div>

                  <h3 className="text-xl font-semibold text-[#29252d]">
                    {feature.title}
                  </h3>

                  <p className="mt-3 leading-7 text-[#716978]">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* PLANOS */}
      <section
        id="planos"
        className="scroll-mt-24 bg-[#faf7fc] px-6 py-20 md:px-16"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-[#76569f]">
              Planos e valores
            </p>

            <h2 className="mt-3 text-3xl font-bold text-[#29252d]">
              Comece grátis ou escolha o plano ideal
            </h2>

            <p className="mx-auto mt-4 max-w-2xl text-lg leading-7 text-[#716978]">
              Experimente todos os recursos por{" "}
              <span className="inline-block rounded-full bg-[#f8eaf1] px-3 py-1 font-bold text-[#9b587a]">
                7 DIAS GRÁTIS
              </span>{" "}
              sem pagar nada. Depois, escolha a opção que melhor combina com
              você.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {plans.map((plan) => (
              <article
                key={plan.name}
                className={`relative flex flex-col rounded-3xl bg-white p-8 transition duration-300 hover:-translate-y-1 hover:shadow-xl ${
                  plan.featured
                    ? "border-2 border-[#76569f] shadow-lg shadow-[#76569f]/10"
                    : "border border-[#e9e2ee] shadow-sm"
                }`}
              >
                {plan.featured && (
                  <span className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#76569f] px-5 py-2 text-xs font-bold uppercase tracking-wide text-white shadow-md">
                    Mais escolhido
                  </span>
                )}

                <h3 className="text-xl font-semibold text-[#29252d]">
                  {plan.name}
                </h3>

                <p className="mt-2 text-sm text-[#716978]">
                  {plan.description}
                </p>

                <div className="my-6">
                  <span className="text-4xl font-bold text-[#29252d]">
                    {plan.price}
                  </span>

                  <p className="mt-1 text-sm text-[#898191]">
                    {plan.period}
                  </p>
                </div>

                <ul className="flex-1 space-y-3 text-sm text-[#716978]">
                  {plan.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2">
                      <span className="font-bold text-[#76569f]">✓</span>
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/login"
                  className={`mt-8 rounded-full px-6 py-3 text-center font-semibold transition ${
                    plan.featured
                      ? "bg-[#76569f] text-white hover:bg-[#604181]"
                      : "border border-[#76569f] text-[#76569f] hover:bg-[#f0e9f8]"
                  }`}
                >
                  {plan.button}
                </Link>
              </article>
            ))}
          </div>

          <p className="mt-10 text-center text-sm leading-6 text-[#716978]">
            Os planos Mensal e Anual possuem prazo de acesso de 30 e 365 dias,
            respectivamente. O Convite Único é adquirido mediante pagamento
            único e não possui renovação.
          </p>
        </div>
      </section>

      {/* PERGUNTAS FREQUENTES */}
      <section
        id="faq"
        className="scroll-mt-24 bg-white px-6 py-20 md:px-16"
      >
        <div className="mx-auto max-w-4xl">
          <div className="mb-12 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-[#76569f]">
              Estamos aqui para ajudar
            </p>

            <h2 className="mt-3 text-3xl font-bold text-[#29252d]">
              Dúvidas frequentes
            </h2>

            <p className="mx-auto mt-4 max-w-2xl leading-7 text-[#716978]">
              Encontre respostas para as principais dúvidas sobre seus
              convites.
            </p>
          </div>

          <div className="space-y-4">
            {faqItems.map((item) => (
              <details
                key={item.question}
                className="group rounded-2xl border border-[#e9e2ee] bg-[#faf7fc] p-6 transition hover:border-[#cbb9df]"
              >
                <summary className="cursor-pointer list-none font-semibold text-[#29252d]">
                  {item.question}
                  <span className="float-right text-xl text-[#76569f] transition group-open:rotate-45">
                    +
                  </span>
                </summary>

                <p className="mt-4 leading-7 text-[#716978]">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* RODAPÉ */}
      <footer className="border-t border-[#e9e2ee] bg-[#faf7fc] px-6 py-8 text-center text-sm text-[#716978]">
        © 2026 Meu Estúdio. Todos os direitos reservados.
      </footer>
    </main>
  );
}
