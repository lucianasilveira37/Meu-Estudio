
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
import { title } from "process";



const features = [
  {
    icon: Heart,
    title: "Convites personalizados",
    description: "Crie modelos exclusivos com foto, e mapa de localização do evento.",
  },
  {
    icon: Wallet,
    title: "Mais liberdade para escolher, mais facilidade para presentear!",
    description: "Crie sua lista de presentes personalizada! Cadastre sua chave Pix para receber contribuições diretamente na sua conta, adicione presentes com links de lojas ou faça sugestões de presentes para seus convidados, de acordo com as opções e configurações disponíveis na plataforma.",
    
  },
  {
    icon: MessageCircle,
    title: "Confirmação pelo WhatsApp",
    description: "Seus convidados confirmam presença e informam acompanhantes com praticidade. Acompanhe as respostas em tempo real e ainda pode imprimir um relatorio com convidados.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#fffaf7] text-[#493b3b]">


      {/* MENU LATERAL */}
      <aside className="fixed left-5 top-1/2 z-50 hidden -translate-y-1/2 2xl:block">
        <nav className="flex flex-col gap-2 rounded-2xl border border-[#f1e6e5] bg-white p-3 shadow-lg">
          <Link
            href="#inicio"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#827373] transition hover:bg-[#f9eeee] hover:text-[#bd8290]"
          >
            <HomeIcon size={19} />
            Início
          </Link>

          <Link
            href="#recursos"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#827373] transition hover:bg-[#f9eeee] hover:text-[#bd8290]"
          >
            <LayoutGrid size={19} />
            Recursos
          </Link>

          <Link
            href="#planos"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#827373] transition hover:bg-[#f9eeee] hover:text-[#bd8290]"
          >
            <CreditCard size={19} />
            Planos
          </Link>

          <Link
            href="#faq"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#827373] transition hover:bg-[#f9eeee] hover:text-[#bd8290]"
          >
            <MessageCircle size={19} />
            Dúvidas
          </Link>

          <div className="my-1 border-t border-[#f1e6e5]" />

          <Link
            href="/login"
            className="rounded-xl bg-[#bd8290] px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#a96f7d]"
          >
            Entrar
          </Link>
        </nav>
      </aside>

      {/* MENU PARA CELULAR E TABLET */}
      <nav className="sticky top-0 z-40 flex justify-center gap-2 border-b border-[#f1e6e5] bg-[#fffaf7]/95 px-3 py-3 backdrop-blur 2xl:hidden">
        <Link href="#inicio" className="rounded-full px-3 py-2 text-sm text-[#827373] hover:bg-[#f5e9e9]">
          Início
        </Link>

        <Link href="#recursos" className="rounded-full px-3 py-2 text-sm text-[#827373] hover:bg-[#f5e9e9]">
          Recursos
        </Link>

        <Link href="#planos" className="rounded-full px-3 py-2 text-sm text-[#827373] hover:bg-[#f5e9e9]">
          Planos
        </Link>
        <Link href="#faq" className="rounded-full px-3 py-2 text-sm text-[#827373] hover:bg-[#f5e9e9]">
          Dúvidas
        </Link>
      </nav>

      <header className="flex items-center justify-between px-6 py-5 md:px-16">
        <Link href="/" className="flex items-center gap-2">
          <Sparkles className="h-7 w-7 text-[#bd8290]" />
          <span className="text-xl font-semibold tracking-tight">
            Meu Estúdio
          </span>
        </Link>

        <Link
          href="/login"
          className="rounded-full bg-[#bd8290] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#a96f7d]"
        >
          Entrar
        </Link>
      </header>

      <section id="inicio" className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:px-16 scroll-mt-24">
        <div>
          <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-[#f5e9e9] px-4 py-2 text-sm text-[#a66f7d]">
            <Sparkles size={16} />
            Convites digitais interativos com Pix e WhatsApp
          </span>

          <h1 className="max-w-xl text-5xl font-bold leading-tight md:text-6xl">
            Seu momento especial começa com um convite inesquecível.
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-8 text-[#827373]">
            Crie convites personalizados em minutos, receba confirmações de presença
            pelo WhatsApp e organize os presentes via Pix, tudo em um único link.
          </p>

         
<div className="mt-9 flex flex-wrap gap-4">
  <Link
    href="/login"
    className="flex items-center gap-2 rounded-full bg-[#bd8290] px-7 py-4 font-semibold text-white transition hover:bg-[#a96f7d]"
  >
    Testar grátis por 7 dias <ArrowRight size={18} />
  </Link>


</div>


          <div className="mt-4 text-sm text-[#827373]">
            Sem cartão de crédito • Cancele quando quiser
          </div>
          <div className="mt-8 flex items-center gap-2 text-sm text-[#827373]">
            <ShieldCheck size={18} className="text-[#bd8290]" />
            Área exclusiva e segura para clientes
          </div>
        </div>

      
<div className="relative">
  <div className="rounded-[32px] border border-[#ead3d5] bg-gradient-to-br from-[#f8eeee] to-[#f0dddd] p-6 shadow-lg md:p-12">
    <div className="rounded-[26px] border border-[#f1e3e3] bg-white p-8 text-center shadow-xl md:p-10">
      <Sparkles className="mx-auto h-9 w-9 text-[#bd8290]" />

      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.35em] text-[#bd8290]">
        Você está convidado
      </p>

      <h2 className="mt-5 font-serif text-4xl text-[#6c5054] md:text-5xl">
        Um dia especial
      </h2>

      <div className="mx-auto my-6 h-px w-20 bg-[#d9b6bc]" />

      <p className="mx-auto max-w-sm leading-relaxed text-[#927c7d]">
        Uma celebração cheia de amor e momentos inesquecíveis.
      </p>

      <div className="mt-8 font-serif text-lg italic text-[#bd8290]">
        Com carinho, esperamos você!
      </div>

      <div className="mt-9 flex justify-center">
        <Link
          href="/convite/-86539"
          target="_blank"
          className="group inline-flex items-center justify-center gap-3 rounded-full bg-[#bd8290] px-8 py-4 text-sm font-semibold text-white shadow-md shadow-[#bd8290]/20 transition-all duration-300 hover:-translate-y-1 hover:bg-[#a96f7d] hover:shadow-lg"
        >
          Ver convite de demonstração
          <ArrowRight
            size={18}
            className="transition-transform duration-300 group-hover:translate-x-1"
          />
        </Link>
      </div>

      <p className="mt-4 text-xs tracking-wide text-[#b49b9e]">
        Clique e inspire-se ✨
      </p>
    </div>
  </div>
</div>
</section>


    <section
  id="recursos"
  className="scroll-mt-24 bg-white px-6 py-20 md:px-16"
>
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-[#bd8290]">
              Tudo em um só lugar
            </p>
            <h2 className="mt-3 text-3xl font-bold">
              Organize sua celebração sem dor de cabeça
            </h2>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <article
                  key={feature.title}
                  className="rounded-3xl border border-[#f1e6e5] p-8 transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="mb-5 inline-flex rounded-2xl bg-[#f7eeee] p-4 text-[#bd8290]">
                    <Icon size={27} />
                  </div>
                  <h3 className="text-xl font-semibold">
                    {feature.title}
                  </h3>
                  <p className="mt-3 leading-7 text-[#827373]">
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>


      {/* PLANOS */}
      <section id="planos" className="bg-[#fffaf7] px-6 py-20 md:px-16">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-[#bd8290]">
              Planos e valores
            </p>

            <h2 className="mt-3 text-3xl font-bold">
              Comece grátis ou escolha o plano ideal
            </h2>

            <p className="mx-auto mt-4 max-w-2xl text-lg leading-7 text-[#827373]">
  Experimente todos os recursos por{" "}
  <span className="inline-block rounded-full bg-[#f5e4e8] px-3 py-1 font-bold text-[#a65f73]">
    7 DIAS GRÁTIS
  </span>{" "}
  sem pagar nada. Depois, escolha a opção que melhor combina com você.
</p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">

            {/* CONVITE ÚNICO */}
            <article className="flex flex-col rounded-3xl border border-[#f1e6e5] bg-white p-8 shadow-sm">
              <h3 className="text-xl font-semibold">Convite Único</h3>

              <p className="mt-2 text-sm text-[#827373]">
                Ideal para quem precisa de apenas um convite.
              </p>

              <div className="my-6">
                <span className="text-4xl font-bold text-[#493b3b]">
                  R$ 29,90
                </span>
                <p className="mt-1 text-sm text-[#927c7d]">
                  Pagamento único
                </p>
              </div>

              <ul className="flex-1 space-y-3 text-sm text-[#6f6060]">
                <li>✓ 1 convite digital</li>
                <li>✓ Sem mensalidade</li>
                <li>✓ Sem renovação</li>
                <li>✓ Sem prazo de vencimento do plano</li>
                <li>✓ Confirmação de presença e acompanhantes</li>
                <li>✓ Lista de presentes com recebimento via Pix</li>
              </ul>

              <Link
                href="/login"
                className="mt-8 rounded-full border border-[#bd8290] px-6 py-3 text-center font-semibold text-[#bd8290] transition hover:bg-[#f9eeee]"
              >
                Escolher Convite Único
              </Link>
            </article>

            {/* PLANO MENSAL */}
            <article className="flex flex-col rounded-3xl border border-[#e8cbd0] bg-white p-8 shadow-md">
              <h3 className="text-xl font-semibold">Plano Mensal</h3>

              <p className="mt-2 text-sm text-[#827373]">
                Para quem cria convites com frequência.
              </p>

              <div className="my-6">
                <span className="text-4xl font-bold text-[#493b3b]">
                  R$ 69,90
                </span>
                <p className="mt-1 text-sm text-[#927c7d]">
                  Por mês
                </p>
              </div>

              <ul className="flex-1 space-y-3 text-sm text-[#6f6060]">
                <li>✓ Convites ilimitados</li>
                <li>✓ Acesso durante 30 dias</li>
                <li>✓ Todos os recursos disponíveis no plano</li>
                <li>✓ Confirmação de presença e acompanhantes</li>
                <li>✓ Lista de presentes com recebimento via Pix</li>
              </ul>

              <Link
                href="/login"
                className="mt-8 rounded-full bg-[#bd8290] px-6 py-3 text-center font-semibold text-white transition hover:bg-[#a96f7d]"
              >
                Escolher Plano Mensal
              </Link>
            </article>

            {/* PLANO ANUAL */}
            <article className="flex flex-col rounded-3xl border border-[#f1e6e5] bg-white p-8 shadow-sm">
              <h3 className="text-xl font-semibold">Plano Anual</h3>

              <p className="mt-2 text-sm text-[#827373]">
                Para quem deseja aproveitar o ano inteiro.
              </p>

              <div className="my-6">
                <span className="text-4xl font-bold text-[#493b3b]">
                  R$ 499,90
                </span>
                <p className="mt-1 text-sm text-[#927c7d]">
                  Por ano
                </p>
              </div>

              <ul className="flex-1 space-y-3 text-sm text-[#6f6060]">
                <li>✓ Convites ilimitados</li>
                <li>✓ Acesso durante 365 dias</li>
                <li>✓ Todos os recursos disponíveis no plano</li>
                <li>✓ Confirmação de presença e acompanhantes</li>
                <li>✓ Lista de presentes com recebimento via Pix</li>
              </ul>

              <Link
                href="/login"
                className="mt-8 rounded-full border border-[#bd8290] px-6 py-3 text-center font-semibold text-[#bd8290] transition hover:bg-[#f9eeee]"
              >
                Escolher Plano Anual
              </Link>
            </article>

          </div>

          <p className="mt-10 text-center text-sm leading-6 text-[#927c7d]">
            Os planos Mensal e Anual possuem prazo de acesso de 30 e
            365 dias, respectivamente. O Convite Único é adquirido
            mediante pagamento único e não possui renovação.
          </p>
        </div>
      </section>


      {/* PERGUNTAS FREQUENTES */}
      <section id="faq" className="scroll-mt-24 bg-white px-6 py-20 md:px-16">
        <div className="mx-auto max-w-4xl">
          <div className="mb-12 text-center">
            <p className="text-sm font-semibold uppercase tracking-widest text-[#bd8290]">
              Estamos aqui para ajudar
            </p>
            <h2 className="mt-3 text-3xl font-bold">Dúvidas frequentes</h2>
            <p className="mx-auto mt-4 max-w-2xl leading-7 text-[#827373]">
              Encontre respostas para as principais dúvidas sobre seus convites.
            </p>
          </div>

          <div className="space-y-4">
            <details className="group rounded-2xl border border-[#f1e6e5] bg-[#fffaf7] p-6">
              <summary className="cursor-pointer list-none font-semibold text-[#493b3b]">
                Como envio o convite para os meus convidados?
                <span className="float-right text-[#bd8290] transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-4 leading-7 text-[#827373]">
                Depois de finalizar seu convite, você terá um link exclusivo.
                Basta copiar e compartilhar pelo WhatsApp, Instagram ou outra rede social.
                O convidado acessa pelo navegador, sem precisar baixar um aplicativo.
              </p>
            </details>

            <details className="group rounded-2xl border border-[#f1e6e5] bg-[#fffaf7] p-6">
              <summary className="cursor-pointer list-none font-semibold text-[#493b3b]">
                Como funciona o recebimento de presentes via Pix?
                <span className="float-right text-[#bd8290] transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-4 leading-7 text-[#827373]">
                Você informa sua chave Pix nas configurações do convite.
                Os convidados podem escolher um presente e realizar o pagamento
                conforme as instruções exibidas no convite.
              </p>
            </details>

            <details className="group rounded-2xl border border-[#f1e6e5] bg-[#fffaf7] p-6">
              <summary className="cursor-pointer list-none font-semibold text-[#493b3b]">
                Posso alterar informações depois que o convite já foi enviado?
                <span className="float-right text-[#bd8290] transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-4 leading-7 text-[#827373]">
                Sim. Você pode editar as informações do evento pelo painel.
                O link do convite permanece o mesmo e os convidados poderão
                consultar a versão atualizada.
              </p>
            </details>

            <details className="group rounded-2xl border border-[#f1e6e5] bg-[#fffaf7] p-6">
              <summary className="cursor-pointer list-none font-semibold text-[#493b3b]">
                Como funciona o teste grátis de 7 dias?
                <span className="float-right text-[#bd8290] transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-4 leading-7 text-[#827373]">
                Você cria sua conta, monta seu convite e experimenta os recursos
                disponíveis durante 7 dias. Depois, pode escolher o plano que
                melhor atende às necessidades do seu evento.
              </p>
            </details>

            <details className="group rounded-2xl border border-[#f1e6e5] bg-[#fffaf7] p-6">
              <summary className="cursor-pointer list-none font-semibold text-[#493b3b]">
                No Convite Único, por quanto tempo o link fica disponível?
                <span className="float-right text-[#bd8290] transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-4 leading-7 text-[#827373]">
                O Convite Único não tem mensalidade nem renovação automática.
                O pagamento é feito uma única vez e o convite fica disponível
                durante o planejamento do evento, conforme as condições do plano.
              </p>
            </details>
          </div>
        </div>
      </section>

      <footer className="px-6 py-8 text-center text-sm text-[#927c7d]">
       © 2026 Meu Estúdio. Todos os direitos reservados.
      </footer>
    </main>
  );
}
