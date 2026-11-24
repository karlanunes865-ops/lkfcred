import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import {
  appendConversationMessage as appendStoredConversationMessage,
  createConversationFromCrm,
} from "@/lib/whatsapp-store";

type WebhookConfig = {
  apiUrl: string;
  secret: string;
  evolutionUrl?: string;
  evolutionApiKey?: string;
  evolutionInstanceName?: string;
};

type LandingConfig = {
  sheetWebhookUrl?: string;
  sheetToken?: string;
};

type LeadPayload = {
  nome: string;
  cpf: string;
  telefone: string;
  produto: string;
  vinculo: string;
  empregador: string;
  origem: string;
  landingFlow: string;
  sourcePath: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  utmTerm: string;
};

async function readConfig(): Promise<WebhookConfig> {
  const configPath = path.join(process.cwd(), "config", "whatsapp.json");
  let parsed: Partial<WebhookConfig> = {};
  try {
    const raw = (await readFile(configPath, "utf8")).replace(/^\uFEFF/, "");
    parsed = JSON.parse(raw) as Partial<WebhookConfig>;
  } catch {
    parsed = {};
  }

  const apiUrl =
    process.env.WHATSAPP_API_URL ||
    process.env.CRM_WHATSAPP_API_URL ||
    process.env.CRM_WEBHOOK_API_URL ||
    parsed.apiUrl ||
    "https://crm.lkfcred.com/evolution-webhook/api.php";
  const secret = process.env.WHATSAPP_WEBHOOK_SECRET || process.env.CRM_WEBHOOK_SECRET || process.env.WEBHOOK_SECRET || parsed.secret || "";
  return {
    apiUrl,
    secret,
    evolutionUrl: parsed.evolutionUrl || process.env.EVOLUTION_URL,
    evolutionApiKey: parsed.evolutionApiKey || process.env.EVOLUTION_API_KEY || process.env.EVOLUTION_INSTANCE_API_KEY,
    evolutionInstanceName: parsed.evolutionInstanceName || process.env.EVOLUTION_INSTANCE_NAME,
  };
}

async function readLandingConfig(): Promise<LandingConfig> {
  const envUrl = process.env.LANDING_SHEET_WEBHOOK_URL || "";
  const envToken = process.env.LANDING_SHEET_TOKEN || "";
  const configPath = path.join(process.cwd(), "config", "landing.json");

  try {
    const raw = (await readFile(configPath, "utf8")).replace(/^\uFEFF/, "");
    const parsed = JSON.parse(raw) as Partial<LandingConfig>;
    return {
      sheetWebhookUrl: envUrl || parsed.sheetWebhookUrl || "",
      sheetToken: envToken || parsed.sheetToken || "",
    };
  } catch {
    return {
      sheetWebhookUrl: envUrl,
      sheetToken: envToken,
    };
  }
}

function cleanText(value: unknown, limit = 180) {
  return String(value || "")
    .replace(/[\u0000-\u001f]/g, "")
    .trim()
    .slice(0, limit);
}

function digitsOnly(value: unknown) {
  return String(value || "").replace(/\D/g, "");
}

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

type PhoneValidation =
  | { ok: true; phone: string }
  | { ok: false; error: string };

function normalizeBrazilianWhatsApp(value: unknown): PhoneValidation {
  let digits = digitsOnly(value);
  if (!digits) {
    return { ok: false, error: "Informe seu WhatsApp com DDD." };
  }

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  if (digits.startsWith("55")) {
    digits = digits.slice(2);
  }

  if (digits.length !== 11) {
    return { ok: false, error: "Informe um celular com DDD e 9 digitos. Exemplo: (16) 99999-9999." };
  }

  const ddd = digits.slice(0, 2);
  const local = digits.slice(2);
  if (!validBrazilianDdds.has(ddd)) {
    return { ok: false, error: "Confira o DDD do WhatsApp informado." };
  }
  if (!local.startsWith("9")) {
    return { ok: false, error: "Informe um numero de celular/WhatsApp com o 9 na frente." };
  }
  if (/^(\d)\1+$/.test(local)) {
    return { ok: false, error: "Confira o WhatsApp informado. O numero parece incompleto." };
  }

  return { ok: true, phone: `55${digits}` };
}

function isValidCpf(value: unknown) {
  const cpf = digitsOnly(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  let sum = 0;
  for (let index = 0; index < 9; index += 1) sum += Number(cpf[index]) * (10 - index);
  let digit = 11 - (sum % 11);
  if (digit >= 10) digit = 0;
  if (digit !== Number(cpf[9])) return false;
  sum = 0;
  for (let index = 0; index < 10; index += 1) sum += Number(cpf[index]) * (11 - index);
  digit = 11 - (sum % 11);
  if (digit >= 10) digit = 0;
  return digit === Number(cpf[10]);
}

function formatLeadMessage(lead: LeadPayload) {
  return [
    "Lead recebido pela landing.",
    `Origem: ${lead.origem}`,
    lead.sourcePath ? `Pagina: ${lead.sourcePath}` : "",
    lead.utmCampaign ? `Campanha: ${lead.utmCampaign}` : "",
    `Produto: ${lead.produto}`,
    `Vinculo: ${lead.vinculo}`,
    lead.empregador ? `Empregador: ${lead.empregador}` : "",
    `Nome: ${lead.nome}`,
    `CPF: ${lead.cpf}`,
    `Telefone: ${lead.telefone}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function formatTriageNote(lead: LeadPayload) {
  const employerLine = lead.empregador ? `Empregador escolhido: ${lead.empregador}` : "Empregador ainda nao confirmado.";
  return [
    "Triagem automatica iniciada.",
    "Este lead entrou pelo formulario e o bot vai guiar as primeiras respostas no WhatsApp.",
    "",
    "Resumo do lead:",
    `Produto: ${lead.produto}`,
    `Vinculo: ${lead.vinculo}`,
    employerLine,
    "",
    "Roteiro sugerido para o bot:",
    "1. Produto desejado.",
    "2. Vinculo/convenio.",
    "3. Situacao do cliente.",
    "4. Margem/documento.",
    "5. Encaminhar para atendimento humano.",
  ].join("\n");
}

function formatTriageOutboundMessage(lead: LeadPayload) {
  const vinculo = `${lead.landingFlow} ${lead.vinculo} ${lead.sourcePath}`.toLowerCase();
  const documentLine = vinculo.includes("inss")
    ? "Se voce for INSS, deixe separada a senha do Meu INSS para agilizar a simulacao."
    : "Se voce for Governos e Prefeituras, envie seu ultimo holerite por aqui para agilizar a simulacao.";

  return [
    `Ola, ${lead.nome.split(" ")[0] || "tudo bem"}! Aqui e da LKF Cred.`,
    "",
    "Recebi sua simulacao pelo nosso site.",
    "Para direcionar seu atendimento, responda uma opcao:",
    "",
    "1 - Emprestimo novo",
    "2 - Portabilidade",
    "3 - Refinanciamento",
    "4 - Falar com atendente",
    "",
    documentLine,
  ].join("\n");
}

function formatInternalLeadNotification(lead: LeadPayload, conversationId: string, triageSent: boolean) {
  return [
    "Novo lead LKF Cred recebido.",
    "",
    `Nome: ${lead.nome}`,
    `Telefone: +${lead.telefone}`,
    `CPF: ${lead.cpf}`,
    `Produto: ${lead.produto}`,
    `Vinculo: ${lead.vinculo}`,
    lead.sourcePath ? `Pagina: ${lead.sourcePath}` : "",
    lead.empregador ? `Empregador: ${lead.empregador}` : "",
    lead.utmCampaign ? `Campanha: ${lead.utmCampaign}` : "",
    `Kanban: ${conversationId}`,
    `Bot enviado ao cliente: ${triageSent ? "sim" : "nao"}`,
    "",
    "Acompanhar no CRM: https://crm.lkfcred.com",
  ]
    .filter(Boolean)
    .join("\n");
}

function detectLandingFlow(value: unknown, sourcePath: unknown, vinculo: string) {
  const joined = `${cleanText(value, 80)} ${cleanText(sourcePath, 160)} ${vinculo}`.toLowerCase();
  if (joined.includes("inss")) return "inss";
  return "governo";
}

function notifyNumberForFlow(flow: string) {
  if (flow === "inss") {
    return process.env.LANDING_LEAD_NOTIFY_NUMBER_INSS || process.env.INSS_LEAD_NOTIFY_NUMBER || "16974050474";
  }
  return process.env.LANDING_LEAD_NOTIFY_NUMBER_GOVERNO || process.env.LANDING_LEAD_NOTIFY_NUMBER || process.env.LEAD_NOTIFY_NUMBER || "16991354918";
}

function evolutionConfigForFlow(config: WebhookConfig, flow: string): WebhookConfig {
  if (flow !== "inss") return config;

  return {
    ...config,
    evolutionUrl: process.env.EVOLUTION_URL_INSS || process.env.INSS_EVOLUTION_URL || config.evolutionUrl,
    evolutionApiKey: process.env.EVOLUTION_API_KEY_INSS || process.env.INSS_EVOLUTION_API_KEY || config.evolutionApiKey,
    evolutionInstanceName: process.env.EVOLUTION_INSTANCE_NAME_INSS || process.env.INSS_EVOLUTION_INSTANCE_NAME || "",
  };
}

function formatTriageInteractiveMenu(lead: LeadPayload) {
  return {
    title: "Atendimento LKF Cred",
    description: `Olá, ${lead.nome.split(" ")[0] || "tudo bem"}! Recebi sua simulação pelo nosso site. Escolha como deseja continuar:`,
    footerText: "Você também pode responder pelo número da opção.",
    buttonText: "Escolher opção",
    sections: [
      {
        title: "Opções",
        rows: [
          { title: "Empréstimo novo", rowId: "triage:produto:1" },
          { title: "Portabilidade", rowId: "triage:produto:2" },
          { title: "Refinanciamento", rowId: "triage:produto:3" },
          { title: "Falar com atendente", rowId: "triage:produto:4" },
        ],
      },
    ],
  };
}

function hasProviderEvent(conversation: unknown, eventName: string) {
  if (!conversation || typeof conversation !== "object") return false;
  const messages = (conversation as { messages?: unknown }).messages;
  if (!Array.isArray(messages)) return false;
  return messages.some((message) => {
    if (!message || typeof message !== "object") return false;
    return String((message as { provider_event?: unknown }).provider_event || "") === eventName;
  });
}

function hasRecentProviderEvent(conversation: unknown, eventName: string, windowMs = 10 * 60 * 1000) {
  if (!conversation || typeof conversation !== "object") return false;
  const messages = (conversation as { messages?: unknown }).messages;
  if (!Array.isArray(messages)) return false;
  const cutoff = Date.now() - windowMs;
  return messages.some((message) => {
    if (!message || typeof message !== "object") return false;
    if (String((message as { provider_event?: unknown }).provider_event || "") !== eventName) return false;
    const sentAt = Date.parse(String((message as { sent_at?: unknown }).sent_at || ""));
    return Number.isFinite(sentAt) && sentAt >= cutoff;
  });
}

async function appendConversationMessage(
  url: URL,
  conversationId: string,
  message: string,
  direction: "internal" | "out",
  providerEvent: string,
) {
  return fetch(url.toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "append_message",
      id: conversationId,
      message,
      direction,
      provider_event: providerEvent,
    }),
    cache: "no-store",
  });
}

async function sendEvolutionText(config: WebhookConfig, number: string, text: string) {
  if (!config.evolutionUrl || !config.evolutionApiKey || !config.evolutionInstanceName) {
    return { ok: false, error: "EVOLUTION_SEND_CONFIG_MISSING" };
  }

  const url = `${config.evolutionUrl.replace(/\/+$/, "")}/message/sendText/${encodeURIComponent(config.evolutionInstanceName)}`;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: config.evolutionApiKey },
      body: JSON.stringify({ number, text }),
      cache: "no-store",
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return { ok: false, error: payload?.response?.message || payload?.message || `EVOLUTION_SEND_FAILED_${response.status}` };
    return { ok: true, payload };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? `EVOLUTION_UNAVAILABLE: ${error.message}` : "EVOLUTION_UNAVAILABLE" };
  }
}

async function sendEvolutionTriageMenu(config: WebhookConfig, number: string, lead: LeadPayload) {
  if (!config.evolutionUrl || !config.evolutionApiKey || !config.evolutionInstanceName) {
    return { ok: false, error: "EVOLUTION_SEND_CONFIG_MISSING", format: "none" };
  }

  const sent = await sendEvolutionText(config, number, formatTriageOutboundMessage(lead));
  return { ...sent, format: "text" };
}

async function checkEvolutionWhatsAppNumber(config: WebhookConfig, number: string) {
  if (!config.evolutionUrl || !config.evolutionApiKey || !config.evolutionInstanceName) {
    return { ok: false, error: "WHATSAPP_VALIDATION_CONFIG_MISSING" };
  }

  const url = `${config.evolutionUrl.replace(/\/+$/, "")}/chat/whatsappNumbers/${encodeURIComponent(config.evolutionInstanceName)}`;
  let response: Response;
  let payload: unknown;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: config.evolutionApiKey },
      body: JSON.stringify({ numbers: [number] }),
      cache: "no-store",
    });
    payload = await response.json().catch(() => null);
  } catch {
    return { ok: false, unavailable: true, error: "WHATSAPP_VALIDATION_UNAVAILABLE" };
  }

  if (!response.ok) {
    const message =
      payload && typeof payload === "object"
        ? String((payload as { response?: { message?: unknown }; message?: unknown }).response?.message || (payload as { message?: unknown }).message || "")
        : "";
    return { ok: false, error: message || `WHATSAPP_VALIDATION_FAILED_${response.status}` };
  }

  const first = Array.isArray(payload) ? payload[0] : payload;
  const exists = Boolean(
    first &&
      typeof first === "object" &&
      ((first as { exists?: unknown }).exists === true || String((first as { exists?: unknown }).exists).toLowerCase() === "true"),
  );

  return { ok: true, exists };
}

async function sendLeadToSheet(lead: LeadPayload & { leadId: string }) {
  const landingConfig = await readLandingConfig();
  if (!landingConfig.sheetWebhookUrl) {
    return { ok: false, skipped: true };
  }

  try {
    const response = await fetch(landingConfig.sheetWebhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(landingConfig.sheetToken ? { "X-Landing-Token": landingConfig.sheetToken } : {}),
      },
      body: JSON.stringify({
        token: landingConfig.sheetToken || undefined,
        recebidoEm: new Date().toISOString(),
        leadId: lead.leadId,
        origem: lead.origem,
        landingFlow: lead.landingFlow,
        sourcePath: lead.sourcePath,
        produto: lead.produto,
        vinculo: lead.vinculo,
        empregador: lead.empregador,
        nome: lead.nome,
        cpf: lead.cpf,
        telefone: lead.telefone,
        utmSource: lead.utmSource,
        utmMedium: lead.utmMedium,
        utmCampaign: lead.utmCampaign,
        utmContent: lead.utmContent,
        utmTerm: lead.utmTerm,
      }),
      cache: "no-store",
    });

    return { ok: response.ok, skipped: false };
  } catch {
    return { ok: false, skipped: false };
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const nome = cleanText(body?.nome, 120);
    const cpf = digitsOnly(body?.cpf);
    const phoneValidation = normalizeBrazilianWhatsApp(body?.telefone);
    const produto = cleanText(body?.produto || "Emprestimo consignado", 80);
    const vinculo = cleanText(body?.vinculo || "Nao informado", 80);
    const landingFlow = detectLandingFlow(body?.landingFlow, body?.sourcePath, vinculo);
    const empregador = cleanText(body?.empregador || "", 120);
    const origem = cleanText(body?.origem || "Facebook Ads", 80);
    const lead: LeadPayload = {
      nome,
      cpf,
      telefone: phoneValidation.ok ? phoneValidation.phone : "",
      produto,
      vinculo,
      empregador,
      origem,
      landingFlow,
      sourcePath: cleanText(body?.sourcePath || (landingFlow === "inss" ? "/credito-consignado-inss" : "/credito-consignado"), 160),
      utmSource: cleanText(body?.utmSource || "", 120),
      utmMedium: cleanText(body?.utmMedium || "", 120),
      utmCampaign: cleanText(body?.utmCampaign || "", 160),
      utmContent: cleanText(body?.utmContent || "", 160),
      utmTerm: cleanText(body?.utmTerm || "", 160),
    };

    if (nome.length < 3) {
      return NextResponse.json({ ok: false, error: "Informe seu nome completo." }, { status: 422 });
    }
    if (!isValidCpf(cpf)) {
      return NextResponse.json({ ok: false, error: "Informe um CPF valido." }, { status: 422 });
    }
    if (!phoneValidation.ok) {
      return NextResponse.json({ ok: false, error: phoneValidation.error }, { status: 422 });
    }

    const config = await readConfig();
    const flowConfig = evolutionConfigForFlow(config, landingFlow);
    if (flowConfig.evolutionUrl && flowConfig.evolutionApiKey && flowConfig.evolutionInstanceName) {
      const whatsappCheck = await checkEvolutionWhatsAppNumber(flowConfig, phoneValidation.phone);
      if (whatsappCheck.ok && !whatsappCheck.exists) {
        return NextResponse.json(
          { ok: false, error: "Esse numero nao aparece como WhatsApp ativo. Confira o DDD e o celular antes de enviar." },
          { status: 422 },
        );
      }
    }

    const conversation = await createConversationFromCrm({
      phone: lead.telefone,
      client_name: nome,
      assigned_to: "sem responsavel",
      stage: "nova",
      bot_status: "active",
      bot_step: "produto",
      reset_bot: true,
      bot_answers: {
        produto_inicial: produto,
        vinculo_inicial: vinculo,
        fluxo: landingFlow,
        pagina_origem: lead.sourcePath,
        empregador_inicial: empregador,
        evolution_instance: flowConfig.evolutionInstanceName,
        origem,
        utmCampaign: lead.utmCampaign,
      },
    });

    const conversationId = String(conversation.id);
    const alreadySentTriage = hasRecentProviderEvent(conversation, "TRIAGE_SENT");
    await appendStoredConversationMessage({ id: conversationId, message: formatLeadMessage(lead), direction: "internal", provider_event: "LANDING_LEAD" });
    await appendStoredConversationMessage({ id: conversationId, message: formatTriageNote(lead), direction: "internal", provider_event: "TRIAGE_PENDING" });

    const botEnabled = String(process.env.LANDING_TRIAGE_BOT_ENABLED || "true") !== "false";
    const botMessage = formatTriageOutboundMessage(lead);
    let triageSent = false;
    let triageSkipped = false;
    let internalNotifySent = false;
    let internalNotifySkipped = false;

    if (!botEnabled || alreadySentTriage) {
      triageSkipped = true;
    } else if (landingFlow === "inss" && !flowConfig.evolutionInstanceName) {
      await appendStoredConversationMessage({
        id: conversationId,
        message:
          "Triagem INSS nao enviada para evitar usar o WhatsApp do Governo. Configure EVOLUTION_INSTANCE_NAME_INSS com a instancia conectada ao numero (16) 97405-0474.",
        direction: "internal",
        provider_event: "TRIAGE_INSS_INSTANCE_MISSING",
      });
    } else {
      const sent = await sendEvolutionTriageMenu(flowConfig, lead.telefone, lead);
      if (sent.ok) {
        triageSent = true;
        await appendStoredConversationMessage({ id: conversationId, message: botMessage, direction: "out", provider_event: "TRIAGE_SENT" });
      } else {
        await appendStoredConversationMessage({
          id: conversationId,
          message:
            `Falha ao enviar triagem automatica. Motivo: ${cleanText(sent.error, 120)}. A equipe deve responder manualmente pelo CRM.`,
          direction: "internal",
          provider_event: "TRIAGE_SEND_FAILED",
        });
      }
    }

    const notifyEnabled = String(process.env.LANDING_LEAD_NOTIFY_ENABLED || "true") !== "false";
    const notifyNumber = normalizeBrazilianWhatsApp(notifyNumberForFlow(landingFlow));
    if (!notifyEnabled || !notifyNumber.ok) {
      internalNotifySkipped = true;
    } else if (landingFlow === "inss" && !flowConfig.evolutionInstanceName) {
      await appendStoredConversationMessage({
        id: conversationId,
        message:
          "Aviso interno INSS nao enviado para evitar usar o WhatsApp do Governo. Configure EVOLUTION_INSTANCE_NAME_INSS com a instancia conectada ao numero (16) 97405-0474.",
        direction: "internal",
        provider_event: "INTERNAL_INSS_INSTANCE_MISSING",
      });
    } else {
      const notify = await sendEvolutionText(flowConfig, notifyNumber.phone, formatInternalLeadNotification(lead, conversationId, triageSent));
      if (notify.ok) {
        internalNotifySent = true;
        await appendStoredConversationMessage({
          id: conversationId,
          message: `Lead avisado no WhatsApp interno ${landingFlow === "inss" ? "INSS (16) 97405-0474" : "Governo (16) 99135-4918"}.`,
          direction: "internal",
          provider_event: "INTERNAL_LEAD_NOTIFY_SENT",
        });
      } else {
        await appendStoredConversationMessage({ id: conversationId, message: `Falha ao avisar WhatsApp interno. Motivo: ${cleanText(notify.error, 120)}.`, direction: "internal", provider_event: "INTERNAL_LEAD_NOTIFY_FAILED" });
      }
    }

    const sheetResult = await sendLeadToSheet({ ...lead, leadId: conversationId });

    return NextResponse.json({
      ok: true,
      leadId: conversationId,
      sheetSaved: sheetResult.ok,
      sheetConfigured: !sheetResult.skipped,
      kanbanCreated: true,
      triageQueued: true,
      triageSent,
      triageSkipped,
      internalNotifySent,
      internalNotifySkipped,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Nao consegui enviar seus dados agora." }, { status: 500 });
  }
}
