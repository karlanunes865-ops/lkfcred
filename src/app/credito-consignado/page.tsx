"use client";

import Image from "next/image";
import { FormEvent, useMemo, useState } from "react";

type Step = "inicio" | "simulador" | "dados" | "sucesso";

const produtos = ["Emprestimo", "Saque cartao", "Cartao consignado", "Portabilidade", "FGTS antecipado"];
const vinculos = ["INSS", "Marinha", "Exercito", "Aeronautica", "SIAPE Federal", "Governos e Prefeituras"];
const whatsappUrl =
  "https://wa.me/5516991354918?text=Ola%2C%20vim%20pela%20pagina%20LKFConsig%20e%20quero%20simular%20meu%20consignado.";
const metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID || "744923694567951";
const validBrazilianDdds = new Set([
  "11", "12", "13", "14", "15", "16", "17", "18", "19",
  "21", "22", "24", "27", "28",
  "31", "32", "33", "34", "35", "37", "38",
  "41", "42", "43", "44", "45", "46", "47", "48", "49",
  "51", "53", "54", "55",
  "61", "62", "63", "64", "65", "66", "67", "68", "69",
  "71", "73", "74", "75", "77", "79",
  "81", "82", "83", "84", "85", "86", "87", "88", "89",
  "91", "92", "93", "94", "95", "96", "97", "98", "99",
]);
const empregadores = [
  "GOV. ESPIRITO SANTO",
  "GOV. SAO PAULO",
  "GOV. SAO PAULO - PM",
  "GOV. SAO PAULO - SEC DA EDUCACAO",
  "GOV. SAO PAULO - SPPREV",
  "GOV. PARANÁ",
  "IPREM SP",
  "PREF. SAO PAULO",
  "PREF. RIO DE JANEIRO",
  "PREF. BELO HORIZONTE",
  "PREF. CAMPINAS",
  "GOV. MINAS GERAIS",
  "GOV. RIO DE JANEIRO",
];

type MetaFbq = ((...args: unknown[]) => void) & {
  loaded?: boolean;
  queue?: unknown[];
  version?: string;
};

declare global {
  interface Window {
    fbq?: MetaFbq;
    _fbq?: MetaFbq;
  }
}

function maskCpf(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  return digits
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

function maskPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 10) {
    return digits.replace(/^(\d{2})(\d)/, "($1) $2").replace(/(\d{4})(\d)/, "$1-$2");
  }
  return digits.replace(/^(\d{2})(\d)/, "($1) $2").replace(/(\d{5})(\d)/, "$1-$2");
}

function validateBrazilianWhatsApp(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return { ok: false, error: "" };
  if (digits.length !== 11) {
    return { ok: false, error: "Digite DDD + celular com 9 digitos. Exemplo: (16) 99999-9999." };
  }

  const ddd = digits.slice(0, 2);
  const local = digits.slice(2);
  if (!validBrazilianDdds.has(ddd)) {
    return { ok: false, error: "Confira o DDD informado." };
  }
  if (!local.startsWith("9")) {
    return { ok: false, error: "Use um celular/WhatsApp com o 9 na frente." };
  }
  if (/^(\d)\1+$/.test(local)) {
    return { ok: false, error: "Confira o WhatsApp. O numero parece incompleto." };
  }

  return { ok: true, error: "" };
}

export default function CreditoConsignadoPage() {
  const [step, setStep] = useState<Step>("simulador");
  const [produto, setProduto] = useState("Emprestimo");
  const [vinculo, setVinculo] = useState("Governos e Prefeituras");
  const [empregador, setEmpregador] = useState("");
  const [showEmpregador, setShowEmpregador] = useState(false);
  const [buscaEmpregador, setBuscaEmpregador] = useState("");
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [telefone, setTelefone] = useState("");
  const [aceite, setAceite] = useState(true);
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);

  const empregadoresFiltrados = useMemo(() => {
    const q = buscaEmpregador.trim().toLowerCase();
    if (!q) return empregadores;
    return empregadores.filter((item) => item.toLowerCase().includes(q));
  }, [buscaEmpregador]);
  const telefoneValidation = useMemo(() => validateBrazilianWhatsApp(telefone), [telefone]);
  const showTelefoneError = telefone.replace(/\D/g, "").length > 0 && !telefoneValidation.ok;

  function escolherVinculo(value: string) {
    setVinculo(value);
    if (value === "Governos e Prefeituras") {
      setShowEmpregador(true);
      return;
    }
    setEmpregador("");
    setStep("dados");
  }

  function escolherEmpregador(value: string) {
    setEmpregador(value);
    setShowEmpregador(false);
    setStep("dados");
  }

  function rolarParaDados() {
    const scroll = () => document.getElementById("dados-lead")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(scroll, 30);
    window.setTimeout(scroll, 180);
  }

  function abrirSimulador() {
    setProduto("Emprestimo");
    setVinculo("Governos e Prefeituras");
    setStep("simulador");
    const scroll = () => document.getElementById("simulador")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(scroll, 30);
    window.setTimeout(scroll, 180);
  }

  async function enviarLead(e: FormEvent) {
    e.preventDefault();
    if (!aceite) {
      setStatus("Para continuar, autorize nosso contato pelo WhatsApp.");
      return;
    }
    if (!telefoneValidation.ok) {
      setStatus(telefoneValidation.error || "Informe seu WhatsApp com DDD.");
      return;
    }

    setSending(true);
    setStatus("Enviando sua simulacao...");
    const params = new URLSearchParams(window.location.search);
    const response = await fetch("/api/landing/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome,
        cpf,
        telefone,
        produto,
        vinculo,
        empregador,
        origem: "Facebook Ads",
        landingFlow: "governo",
        sourcePath: "/credito-consignado",
        utmSource: params.get("utm_source") || params.get("fbclid") || "",
        utmMedium: params.get("utm_medium") || "",
        utmCampaign: params.get("utm_campaign") || "",
        utmContent: params.get("utm_content") || "",
        utmTerm: params.get("utm_term") || "",
      }),
    });
    const data = await response.json().catch(() => ({}));
    setSending(false);

    if (!response.ok || !data.ok) {
      setStatus(data.error || "Nao consegui enviar seus dados agora.");
      return;
    }

    setStep("sucesso");
    setStatus("Pedido enviado. Um consultor vai chamar voce no WhatsApp.");
    window.fbq?.("track", "Lead", {
      content_name: "LKFConsig",
      content_category: produto,
      vinculo,
      empregador,
    });
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-[#0f2f63]">
      <script
        dangerouslySetInnerHTML={{
          __html: `
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${metaPixelId}');
            fbq('track', 'PageView');
          `,
        }}
      />
      <noscript>
        <img alt="" height="1" src={`https://www.facebook.com/tr?id=${metaPixelId}&ev=PageView&noscript=1`} style={{ display: "none" }} width="1" />
      </noscript>
      <header className="sticky top-0 z-30 border-b border-[#dbe5ef] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <div>
  
            <div className="text-[34px] font-semibold leading-none tracking-[-0.04em] text-[#123d7a]">
              LKF<span className="text-[#6b7280]">cred</span>
            </div>
            <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#587098]">Intermediacao | Emprestimos Consignado</div>
          </div>
          <nav className="hidden items-center gap-8 text-[15px] font-semibold text-[#0a2b63] md:flex">
            <a href="#como-funciona">Quem somos</a>
            <a href="#simulador">Produtos</a>
            <a href="#portabilidade">Portabilidade</a>
            <a href="#atendimento">Atendimento</a>
          </nav>
          <div className="flex items-center gap-2">
            <a
              className="hidden rounded-full bg-[#16a34a] px-5 py-3 text-[13px] font-bold uppercase text-white shadow-[0_14px_28px_rgba(22,163,74,0.24)] transition hover:bg-[#12823d] sm:inline-flex"
              href={whatsappUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              WhatsApp
            </a>
            <a
              className="rounded-full bg-[#ff6b1a] px-5 py-3 text-[13px] font-bold uppercase text-white shadow-[0_14px_28px_rgba(255,107,26,0.24)] transition hover:bg-[#ef5f12]"
              href="#simulador"
              onClick={abrirSimulador}
            >
              Simule seu consignado
            </a>
          </div>
        </div>
      </header>

      <section className="relative min-h-[650px] overflow-hidden bg-[#102d67]">
        <Image alt="Atendimento de credito consignado" className="absolute inset-0 h-full w-full object-cover" fill priority src="/landing/consignado-hero.png" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(9,34,78,0.92)_0%,rgba(13,53,112,0.72)_42%,rgba(13,53,112,0.18)_100%)]" />
        <div className="relative mx-auto grid min-h-[650px] max-w-7xl items-center px-5 py-14">
          <div className="max-w-2xl text-white">
            <div className="mb-4 inline-flex rounded-full border border-white/30 bg-white/10 px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.16em]">
              Consignado com atendimento humano
            </div>
            <h1 className="text-[44px] font-bold leading-[1.04] tracking-[-0.03em] md:text-[68px]">
              Simule seu consignado em poucos passos.
            </h1>
            <p className="mt-5 max-w-xl text-[18px] leading-8 text-white/88">
              Escolha o produto, informe seu vínculo e deixe seus dados para um consultor verificar as melhores condições disponíveis para você.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                className="rounded-full bg-[#ff6b1a] px-7 py-4 text-[15px] font-bold uppercase text-white shadow-[0_18px_36px_rgba(255,107,26,0.3)] transition hover:bg-[#ef5f12]"
                href="#simulador"
                onClick={abrirSimulador}
              >
                Simule seu consignado
              </a>
              <a className="rounded-full border border-white/45 px-7 py-4 text-[15px] font-semibold text-white" href="#como-funciona">
                Como funciona
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="simulador" className="bg-[#1d4384] px-5 py-12 text-white">
        <div className="mx-auto max-w-5xl">
          <div className="mb-8">
            <h2 className="text-[34px] font-semibold tracking-[-0.02em] md:text-[42px]">Simulador de Emprestimo</h2>
            <p className="mt-2 text-[20px] text-white/86">Escolha um produto para simular</p>
          </div>

          <div className="rounded-[22px] bg-[#123b72] p-5 shadow-[0_24px_50px_rgba(0,0,0,0.18)] md:p-8">
            {step === "inicio" || step === "simulador" ? (
              <div className="space-y-8">
                <div>
                  <div className="mb-5 text-[22px] font-semibold">Qual produto voce quer simular?</div>
                  <div className="flex flex-wrap gap-3">
                    {produtos.map((item) => (
                      <button
                        className={`rounded-full border px-6 py-2.5 text-[15px] font-semibold uppercase transition ${
                          produto === item ? "border-white bg-white text-[#123b72]" : "border-white/60 text-white hover:bg-white/10"
                        }`}
                        key={item}
                        onClick={() => setProduto(item)}
                        type="button"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-5 text-[22px] font-semibold">Qual o seu vinculo?</div>
                  <div className="flex flex-wrap gap-3">
                    {vinculos.map((item) => (
                      <button
                        className={`rounded-full border px-6 py-2.5 text-[15px] font-semibold uppercase transition ${
                          vinculo === item ? "border-white bg-white text-[#123b72]" : "border-white/60 text-white hover:bg-white/10"
                        }`}
                        key={item}
                        onClick={() => escolherVinculo(item)}
                        type="button"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {step === "dados" ? (
              <form className="grid scroll-mt-28 gap-4" id="dados-lead" onSubmit={enviarLead}>
                <div>
                  <button className="mb-4 text-[13px] font-semibold text-white/80 underline" onClick={() => setStep("simulador")} type="button">
                    Trocar produto ou vinculo
                  </button>
                  <h3 className="text-[28px] font-semibold">Agora deixe seus dados</h3>
                  <p className="mt-1 text-white/75">
                    Produto: <strong>{produto}</strong> | Vinculo: <strong>{vinculo}</strong>
                    {empregador ? <> | Empregador: <strong>{empregador}</strong></> : null}
                  </p>
                  {vinculo === "Governos e Prefeituras" ? (
                    <button
                      className="mt-4 rounded-full border border-white/55 px-5 py-2 text-[13px] font-semibold text-white transition hover:bg-white/10"
                      onClick={() => setShowEmpregador(true)}
                      type="button"
                    >
                      {empregador ? "Trocar empregador" : "Selecionar empregador"}
                    </button>
                  ) : null}
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                  <input className="h-14 rounded-xl border border-white/25 bg-white px-4 text-[#123b72] outline-none placeholder:text-[#6b7892]" onChange={(e) => setNome(e.target.value)} placeholder="Nome completo" value={nome} />
                  <input className="h-14 rounded-xl border border-white/25 bg-white px-4 text-[#123b72] outline-none placeholder:text-[#6b7892]" inputMode="numeric" onChange={(e) => setCpf(maskCpf(e.target.value))} placeholder="CPF" value={cpf} />
                  <div>
                    <input
                      aria-invalid={showTelefoneError}
                      autoComplete="tel"
                      className={`h-14 w-full rounded-xl border bg-white px-4 text-[#123b72] outline-none placeholder:text-[#6b7892] ${
                        showTelefoneError ? "border-[#ffb4a0]" : "border-white/25"
                      }`}
                      inputMode="tel"
                      onChange={(e) => setTelefone(maskPhone(e.target.value))}
                      placeholder="WhatsApp com DDD"
                      value={telefone}
                    />
                    {showTelefoneError ? <div className="mt-2 text-[12px] font-semibold text-[#ffd6c8]">{telefoneValidation.error}</div> : null}
                  </div>
                </div>
                <label className="flex items-start gap-3 text-[12px] leading-5 text-white/75">
                  <input checked={aceite} className="mt-1" onChange={(e) => setAceite(e.target.checked)} type="checkbox" />
                  Autorizo o contato da LKFcred por telefone ou WhatsApp para tratar da minha simulacao. Esta pagina nao aprova credito automaticamente.
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <button className="rounded-full bg-[#ff6b1a] px-8 py-4 text-[15px] font-bold uppercase text-white disabled:cursor-not-allowed disabled:opacity-60" disabled={sending} type="submit">
                    {sending ? "Enviando..." : "Enviar simulacao"}
                  </button>
                  <span className="text-[13px] text-white/80">{status}</span>
                </div>
              </form>
            ) : null}

            {step === "sucesso" ? (
              <div className="rounded-2xl bg-white p-7 text-[#123b72]">
                <div className="text-[30px] font-semibold">Recebemos sua simulacao.</div>
                <p className="mt-2 text-[#52647f]">Um consultor vai chamar voce no WhatsApp para continuar o atendimento.</p>
                <button className="mt-6 rounded-full bg-[#ff6b1a] px-7 py-3 text-[14px] font-bold uppercase text-white" onClick={() => setStep("simulador")} type="button">
                  Fazer nova simulacao
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section id="como-funciona" className="px-5 py-14">
        <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-3">
          {[
            ["1", "Escolha o produto", "Emprestimo, portabilidade, cartao consignado ou saque cartao."],
            ["2", "Informe seu vinculo", "INSS, Forcas Armadas, SIAPE Federal, governos ou prefeituras."],
            ["3", "Atendimento no WhatsApp", "Seu pedido entra no CRM e um consultor continua a conversa."],
          ].map(([n, title, text]) => (
            <div className="rounded-[18px] border border-[#d8e2ef] bg-white p-6 shadow-[0_12px_30px_rgba(18,59,114,0.06)]" key={n}>
              <div className="mb-5 flex h-10 w-10 items-center justify-center rounded-full bg-[#123b72] text-lg font-bold text-white">{n}</div>
              <div className="text-xl font-semibold text-[#123b72]">{title}</div>
              <p className="mt-2 text-[#5f6f86]">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <footer id="atendimento" className="border-t border-[#d8e2ef] bg-white px-5 py-8 text-center text-[13px] text-[#60718a]">
        LKFcred | WhatsApp: (16) 99135-4918 | Atendimento de credito consignado. Sujeito a analise, margem consignavel, politica de credito e regras do convenio.
      </footer>

      <a
        aria-label="Chamar a LKFcred no WhatsApp"
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#16a34a] text-[13px] font-black text-white shadow-[0_18px_40px_rgba(22,163,74,0.35)] transition hover:scale-105 hover:bg-[#12823d]"
        href={whatsappUrl}
        rel="noopener noreferrer"
        target="_blank"
        title="Chamar no WhatsApp"
      >
        WA
      </a>

      {showEmpregador ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4">
          <div className="max-h-[86vh] w-full max-w-[580px] overflow-hidden rounded-[6px] bg-white shadow-[0_28px_80px_rgba(0,0,0,0.35)]">
            <div className="flex items-center justify-between bg-[#1d4384] px-4 py-5 text-white">
              <div className="text-[20px] font-semibold">Selecione o Empregador</div>
              <button className="text-3xl leading-none text-white/80" onClick={() => setShowEmpregador(false)} type="button">×</button>
            </div>
            <div className="p-4">
              <input
                className="h-[62px] w-full rounded-[10px] border-2 border-[#222] px-5 text-[20px] text-[#333] outline-none"
                onChange={(e) => setBuscaEmpregador(e.target.value)}
                placeholder="Digite para buscar"
                value={buscaEmpregador}
              />
              <div className="mt-4 max-h-[390px] overflow-y-auto">
                {empregadoresFiltrados.map((item) => (
                  <button
                    className={`block w-full border-b border-[#edf0f3] px-5 py-4 text-left text-[16px] uppercase text-[#444] hover:bg-[#e8f5fb] ${empregador === item ? "bg-[#dff0f8] text-[#123b72]" : ""}`}
                    key={item}
                    onClick={() => escolherEmpregador(item)}
                    type="button"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
