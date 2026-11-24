import crypto from "crypto";
import { mkdir, readFile, stat, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";

export type WhatsAppAttachment = {
  kind?: string;
  mime_type?: string;
  file_name?: string;
  caption?: string;
  url?: string;
  direct_path?: string;
  provider_media_key?: string;
  storage_key?: string;
  file?: { stored?: boolean; storage_key?: string; size_bytes?: number };
};

export type WhatsAppMessage = {
  id: string;
  direction: "in" | "out" | "internal";
  body: string;
  sent_at: string;
  provider_event: string;
  attachments: WhatsAppAttachment[];
};

export type WhatsAppConversation = {
  id: string;
  phone: string;
  phone_masked: string;
  client_name: string;
  assigned_to: string;
  stage: "nova" | "em_atendimento" | "aguardando_cliente" | "proposta" | "fechado" | "perdido";
  status: "aberta" | "fechado" | "perdido";
  origin: string;
  last_message: string;
  last_message_at: string;
  unread_count: number;
  bot: {
    status: "inactive" | "active" | "human" | "completed";
    step: "" | "produto" | "vinculo" | "situacao" | "margem" | "documento";
    answers: Record<string, unknown>;
    updated_at: string;
  };
  created_at: string;
  updated_at: string;
  messages: WhatsAppMessage[];
};

type Store = {
  version: number;
  updatedAt: string;
  conversations: WhatsAppConversation[];
};

type WebhookEvent = {
  event: string;
  instance: string;
  phone: string;
  client_name: string;
  message: string;
  direction: "in" | "out";
  provider_message_id: string;
  received_at: string;
};

type EvolutionConfig = {
  evolutionUrl?: string;
  evolutionApiKey?: string;
  evolutionInstanceName?: string;
};

const primaryDataDir = process.env.CRM_DATA_DIR || path.join(process.cwd(), "data");
const fallbackDataDir = path.join(tmpdir(), "lkfcred-crm-data");
const allowedStages = new Set(["nova", "em_atendimento", "aguardando_cliente", "proposta", "fechado", "perdido"]);
const allowedBotStatuses = new Set(["inactive", "active", "human", "completed"]);
const allowedBotSteps = new Set(["produto", "vinculo", "situacao", "margem", "documento"]);

function dataDirs() {
  return [...new Set([primaryDataDir, fallbackDataDir].filter(Boolean))];
}

export function cleanText(value: unknown, limit = 700) {
  return String(value || "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .trim()
    .slice(0, limit);
}

export function onlyDigits(value: unknown) {
  return String(value || "").replace(/\D+/g, "");
}

export function normalizeCrmPhone(value: unknown) {
  const digits = onlyDigits(value);
  if (!digits) return "";
  return digits.startsWith("55") ? digits : `55${digits}`;
}

function maskPhone(phone: string) {
  const digits = onlyDigits(phone);
  if (digits.length <= 4) return "***";
  return `${digits.slice(0, 4)}****${digits.slice(-2)}`;
}

function firstNonEmpty(values: unknown[]) {
  for (const value of values) {
    const text = cleanText(value);
    if (text) return text;
  }
  return "";
}

function firstName(name: string) {
  return cleanText(name.split(/\s+/)[0], 40) || "tudo bem";
}

function normalizeStage(value: unknown): WhatsAppConversation["stage"] {
  const stage = cleanText(value, 40);
  return allowedStages.has(stage) ? (stage as WhatsAppConversation["stage"]) : "nova";
}

function normalizeBotStatus(value: unknown): WhatsAppConversation["bot"]["status"] {
  const status = cleanText(value, 40);
  return allowedBotStatuses.has(status) ? (status as WhatsAppConversation["bot"]["status"]) : "inactive";
}

function normalizeBotStep(value: unknown): WhatsAppConversation["bot"]["step"] {
  const step = cleanText(value, 40);
  return allowedBotSteps.has(step) ? (step as WhatsAppConversation["bot"]["step"]) : "";
}

export async function loadWhatsAppStore(): Promise<Store> {
  for (const dataDir of dataDirs()) {
    try {
      const parsed = JSON.parse(await readFile(path.join(dataDir, "conversations.json"), "utf8")) as Partial<Store>;
      return {
        version: 1,
        updatedAt: String(parsed.updatedAt || ""),
        conversations: Array.isArray(parsed.conversations) ? (parsed.conversations as WhatsAppConversation[]) : [],
      };
    } catch {
      // Tenta a proxima pasta antes de assumir que nao ha historico.
    }
  }
  return { version: 1, updatedAt: "", conversations: [] };
}

export async function readStoredAttachment(storageKey: string) {
  const normalized = storageKey.replace(/\\/g, "/");
  if (!normalized.startsWith("attachments/") || normalized.includes("..")) {
    throw new Error("ATTACHMENT_KEY_INVALID");
  }
  for (const dataDir of dataDirs()) {
    const attachmentsDir = path.join(dataDir, "attachments");
    const filePath = path.resolve(dataDir, normalized);
    const basePath = path.resolve(attachmentsDir);
    if (filePath !== basePath && !filePath.startsWith(`${basePath}${path.sep}`)) {
      throw new Error("ATTACHMENT_KEY_INVALID");
    }
    try {
      const bytes = await readFile(filePath);
      const info = await stat(filePath);
      return { bytes, size: info.size };
    } catch {
      // Procura o anexo no proximo armazenamento configurado.
    }
  }
  throw new Error("ATTACHMENT_NOT_FOUND");
}

async function saveWhatsAppStore(store: Store) {
  const next: Store = { ...store, version: 1, updatedAt: new Date().toISOString() };
  let lastError: unknown = null;
  for (const dataDir of dataDirs()) {
    try {
      await mkdir(dataDir, { recursive: true });
      await writeFile(path.join(dataDir, "conversations.json"), `${JSON.stringify(next, null, 2)}\n`, "utf8");
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("STORE_WRITE_FAILED");
}

function appendStoredMessage(
  conversation: WhatsAppConversation,
  direction: WhatsAppMessage["direction"],
  body: string,
  providerEvent: string,
  attachments: WhatsAppAttachment[] = [],
) {
  const now = new Date().toISOString();
  const id = `${providerEvent.toLowerCase()}_${crypto
    .createHash("sha256")
    .update(`${conversation.id}${body}${now}${Math.random()}`)
    .digest("hex")
    .slice(0, 18)}`;
  conversation.messages = Array.isArray(conversation.messages) ? conversation.messages : [];
  conversation.messages.push({ id, direction, body, sent_at: now, provider_event: providerEvent, attachments });
  conversation.last_message = body;
  conversation.last_message_at = now;
  conversation.updated_at = now;
}

export async function appendConversationMessage(changes: Record<string, unknown>) {
  const id = cleanText(changes.id, 120);
  const body = cleanText(changes.message ?? changes.body, 1200);
  const directionValue = cleanText(changes.direction || "out", 20);
  const direction = directionValue === "in" || directionValue === "internal" ? directionValue : "out";
  const providerEvent = cleanText(changes.provider_event || "CRM_REPLY", 80) || "CRM_REPLY";
  if (!id || !body) throw new Error("MESSAGE_REQUIRED");

  const store = await loadWhatsAppStore();
  const conversation = store.conversations.find((item) => item.id === id);
  if (!conversation) throw new Error("CONVERSATION_NOT_FOUND");

  appendStoredMessage(conversation, direction, body, providerEvent);
  if (direction === "out" && providerEvent === "CRM_REPLY") {
    conversation.bot.status = "human";
    conversation.bot.step = "";
    conversation.bot.updated_at = new Date().toISOString();
  }
  if (direction !== "in") conversation.unread_count = 0;
  await saveWhatsAppStore(store);
  return conversation;
}

export async function createConversationFromCrm(changes: Record<string, unknown>) {
  const phone = normalizeCrmPhone(changes.phone ?? changes.telefone);
  if (!phone) throw new Error("PHONE_REQUIRED");

  const now = new Date().toISOString();
  const stage = normalizeStage(changes.stage || "nova");
  const clientName = cleanText(changes.client_name ?? changes.cliente, 120) || `Cliente ${maskPhone(phone)}`;
  const assignedToRaw = cleanText(changes.assigned_to ?? changes.vendedor, 80);
  const assignedTo = assignedToRaw === "sem responsavel" ? "" : assignedToRaw;
  const botAnswers = changes.bot_answers && typeof changes.bot_answers === "object" ? (changes.bot_answers as Record<string, unknown>) : {};
  const resetBot = changes.reset_bot === true;
  const botStatus = assignedTo ? "human" : normalizeBotStatus(changes.bot_status);
  const botStep = normalizeBotStep(changes.bot_step) || (botStatus === "active" ? "produto" : "");
  const store = await loadWhatsAppStore();
  let conversation = store.conversations.find((item) => item.phone === phone);

  if (!conversation) {
    const id = `wa_${crypto.createHash("sha256").update(`${phone}${now}`).digest("hex").slice(0, 16)}`;
    conversation = {
      id,
      phone,
      phone_masked: maskPhone(phone),
      client_name: clientName,
      assigned_to: assignedTo,
      stage,
      status: stage === "fechado" || stage === "perdido" ? stage : "aberta",
      origin: "CRM",
      last_message: "Conversa aberta pelo CRM.",
      last_message_at: now,
      unread_count: 0,
      bot: { status: botStatus, step: botStep, answers: botAnswers, updated_at: now },
      created_at: now,
      updated_at: now,
      messages: [
        {
          id: `crm_start_${crypto.createHash("sha256").update(`${id}${now}`).digest("hex").slice(0, 14)}`,
          direction: "out",
          body: "Conversa aberta pelo CRM.",
          sent_at: now,
          provider_event: "CRM_START",
          attachments: [],
        },
      ],
    };
    store.conversations.push(conversation);
  } else {
    conversation.client_name = clientName;
    conversation.stage = stage;
    conversation.status = stage === "fechado" || stage === "perdido" ? stage : "aberta";
    conversation.assigned_to = assignedTo;
    conversation.bot = {
      status: assignedTo ? "human" : resetBot ? botStatus : conversation.bot?.status === "completed" ? "completed" : botStatus,
      step: resetBot ? botStep : conversation.bot?.step || botStep,
      answers: Object.keys(botAnswers).length ? botAnswers : conversation.bot?.answers || {},
      updated_at: now,
    };
    conversation.updated_at = now;
  }

  await saveWhatsAppStore(store);
  return conversation;
}

export async function updateConversationState(changes: Record<string, unknown>) {
  const id = cleanText(changes.id, 120);
  if (!id) throw new Error("CONVERSATION_ID_REQUIRED");

  const store = await loadWhatsAppStore();
  const conversation = store.conversations.find((item) => item.id === id);
  if (!conversation) throw new Error("CONVERSATION_NOT_FOUND");

  if (Object.prototype.hasOwnProperty.call(changes, "stage")) {
    conversation.stage = normalizeStage(changes.stage);
    conversation.status = conversation.stage === "fechado" || conversation.stage === "perdido" ? conversation.stage : "aberta";
    if (conversation.stage === "em_atendimento") conversation.unread_count = 0;
  }
  if (Object.prototype.hasOwnProperty.call(changes, "assigned_to")) {
    const assignedTo = cleanText(changes.assigned_to, 80);
    conversation.assigned_to = assignedTo === "sem responsavel" ? "" : assignedTo;
  }
  if (Object.prototype.hasOwnProperty.call(changes, "bot_status")) {
    conversation.bot.status = normalizeBotStatus(changes.bot_status);
  }
  if (Object.prototype.hasOwnProperty.call(changes, "bot_step")) {
    conversation.bot.step = normalizeBotStep(changes.bot_step);
  }
  if (conversation.assigned_to || conversation.stage === "em_atendimento") {
    conversation.bot.status = "human";
    conversation.bot.step = "";
  }
  conversation.bot.updated_at = new Date().toISOString();
  conversation.updated_at = conversation.bot.updated_at;
  await saveWhatsAppStore(store);
  return conversation;
}

export async function handoffConversationToHuman(changes: Record<string, unknown>) {
  return updateConversationState({ ...changes, stage: changes.stage || "em_atendimento", bot_status: "human", bot_step: "" });
}

function triageBotEnabled() {
  const configured = process.env.TRIAGE_BOT_ENABLED || process.env.LANDING_TRIAGE_BOT_ENABLED || "true";
  return !["0", "false", "off", "no"].includes(configured.toLowerCase());
}

function triageQuestionForStep(step: string, conversation: WhatsAppConversation) {
  const currentVinculo = cleanText(conversation.bot.answers.vinculo || conversation.bot.answers.vinculo_inicial || "Governos e Prefeituras", 80);
  const isInss = currentVinculo.toLowerCase().includes("inss");
  if (step === "vinculo") {
    if (isInss) {
      return ["Agora me confirme seu beneficio:", "", "1 - Aposentadoria pelo INSS", "2 - Pensao pelo INSS", "3 - BPC/LOAS", "4 - Nao recebo beneficio pelo INSS", "5 - Falar com atendente"];
    }
    return ["Agora me confirme seu vinculo:", "", "1 - Governo de Sao Paulo", "2 - Prefeitura", "3 - INSS", "4 - Outro convenio", "5 - Falar com atendente"];
  }
  if (step === "situacao") {
    if (isInss) {
      return ["Voce ja tem emprestimo no seu beneficio?", "", "1 - Sim", "2 - Nao", "3 - Nao sei informar", "4 - Falar com atendente"];
    }
    return ["Voce e:", "", "1 - Ativo", "2 - Aposentado", "3 - Pensionista", "4 - Nao sei informar", "5 - Falar com atendente"];
  }
  if (step === "margem") {
    return ["Sobre margem ou consulta, qual opcao fica melhor?", "", "1 - Ja tenho margem", "2 - Quero consultar", "3 - Nao sei informar", "4 - Quero enviar documento/print", "5 - Falar com atendente"];
  }
  if (step === "documento") {
    return isInss
      ? [
          "Para agilizar a simulacao do INSS, envie por aqui uma das opcoes:",
          "",
          "1 - Senha Meu INSS, se voce autorizar a consulta",
          "2 - Extrato/print do Meu INSS",
          "3 - Falar com atendente",
          "",
          "Importante: nao envie senha de banco, cartao ou aplicativo bancario.",
        ]
      : [
          "Para agilizar a simulacao de Governo/Prefeitura, envie seu ultimo holerite por aqui.",
          "",
          "Pode ser foto, PDF ou print legivel.",
          "Se preferir, responda ATENDENTE para falar com uma consultora.",
        ];
  }
  return [
    `Ola, ${firstName(conversation.client_name)}! Aqui e da LKF Cred.`,
    "",
    "Recebi sua simulacao pelo nosso site.",
    "Para direcionar seu atendimento, responda uma opcao:",
    "",
    "1 - Emprestimo novo",
    "2 - Portabilidade",
    "3 - Refinanciamento",
    "4 - Falar com atendente",
  ];
}

function finalTriageMessage(conversation: WhatsAppConversation) {
  const currentVinculo = cleanText(conversation.bot.answers.vinculo || conversation.bot.answers.vinculo_inicial || conversation.bot.answers.fluxo || "", 80);
  const isInss = currentVinculo.toLowerCase().includes("inss");
  if (isInss) {
    return "Obrigado. Sua triagem foi registrada e uma consultora vai continuar seu atendimento por aqui. Para agilizar sua simulacao, envie tambem seu extrato de consignacoes ou a senha do Meu INSS, se voce autorizar a consulta. Importante: nao envie senha de banco, cartao ou aplicativo bancario.";
  }
  return "Obrigado. Sua triagem foi registrada e uma consultora vai continuar seu atendimento por aqui. Para agilizar sua simulacao, envie tambem seu ultimo holerite e a senha do Portal do Consignado, se voce autorizar a consulta. Importante: nao envie senha de banco, cartao ou aplicativo bancario.";
}

function configForWebhookEvent(config: EvolutionConfig, event: WebhookEvent): EvolutionConfig {
  return {
    ...config,
    evolutionInstanceName: event.instance || config.evolutionInstanceName,
  };
}

function parseTriageOption(message: string, step: string, conversation: WhatsAppConversation) {
  const text = message.toLowerCase().trim();
  const firstDigit = onlyDigits(text).slice(0, 1);
  const currentVinculo = cleanText(conversation.bot.answers.vinculo || conversation.bot.answers.vinculo_inicial || conversation.bot.answers.fluxo || "", 80);
  const isInss = currentVinculo.toLowerCase().includes("inss");
  if (["atendente", "humano", "consultor", "consultora", "vendedor", "vendedora", "falar"].some((word) => text.includes(word))) {
    return { human: true, label: "Falar com atendente" };
  }
  if (isInss && step === "vinculo") {
    const options = {
      "1": "Aposentadoria pelo INSS",
      "2": "Pensao pelo INSS",
      "3": "BPC/LOAS",
      "4": "Nao recebo beneficio pelo INSS",
      "5": "Falar com atendente",
    } as Record<string, string>;
    const label = options[firstDigit] || "";
    if (label) return { human: label.includes("atendente") || label.includes("Nao recebo"), label };
  }
  if (isInss && step === "situacao") {
    const options = {
      "1": "Ja tem emprestimo no beneficio",
      "2": "Nao tem emprestimo no beneficio",
      "3": "Nao sei informar",
      "4": "Falar com atendente",
    } as Record<string, string>;
    const label = options[firstDigit] || "";
    if (label) return { human: label.includes("atendente"), label };
  }
  const options: Record<string, Record<string, string>> = {
    produto: { "1": "Emprestimo novo", "2": "Portabilidade", "3": "Refinanciamento", "4": "Falar com atendente" },
    vinculo: { "1": "Governo de Sao Paulo", "2": "Prefeitura", "3": "INSS", "4": "Outro convenio", "5": "Falar com atendente" },
    situacao: { "1": "Ativo", "2": "Aposentado", "3": "Pensionista", "4": "Nao sei informar", "5": "Falar com atendente" },
    margem: { "1": "Ja tenho margem", "2": "Quero consultar", "3": "Nao sei informar", "4": "Quer enviar documento/print", "5": "Falar com atendente" },
    documento: { "1": "Senha Meu INSS autorizada", "2": "Documento/print enviado ou solicitado", "3": "Falar com atendente" },
  };
  const label = options[step]?.[firstDigit] || "";
  if (label) return { human: label.includes("atendente"), label };
  if (step === "documento" && text) return { human: false, label: "Documento ou informacao recebida" };
  return { human: false, label: "" };
}

function nextTriageStep(step: string) {
  return { produto: "vinculo", vinculo: "situacao", situacao: "margem", margem: "documento" }[step] || "";
}

async function sendEvolutionText(config: EvolutionConfig, number: string, text: string) {
  if (!config.evolutionUrl || !config.evolutionApiKey || !config.evolutionInstanceName) {
    return { ok: false, error: "EVOLUTION_CONFIG_MISSING" };
  }
  try {
    const response = await fetch(`${config.evolutionUrl.replace(/\/+$/, "")}/message/sendText/${encodeURIComponent(config.evolutionInstanceName)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: config.evolutionApiKey },
      body: JSON.stringify({ number: normalizeCrmPhone(number), text }),
      cache: "no-store",
    });
    const payload = await response.json().catch(() => ({}));
    return response.ok ? { ok: true } : { ok: false, error: String(payload?.response?.message || payload?.message || `EVOLUTION_SEND_FAILED_${response.status}`) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? `EVOLUTION_UNAVAILABLE: ${error.message}` : "EVOLUTION_UNAVAILABLE" };
  }
}

async function processTriageBot(conversation: WhatsAppConversation, event: WebhookEvent, config: EvolutionConfig) {
  if (event.direction !== "in" || !triageBotEnabled()) return { sent: false, reason: "disabled_or_not_inbound" };
  if (conversation.assigned_to) return { sent: false, reason: "human_assigned" };
  if (["proposta", "fechado", "perdido"].includes(conversation.stage)) return { sent: false, reason: "finished_stage" };

  if (conversation.bot.status !== "active") {
    if (conversation.stage !== "nova") return { sent: false, reason: "bot_not_active" };
    conversation.bot.status = "active";
    conversation.bot.step = "produto";
    conversation.bot.updated_at = new Date().toISOString();
    const text = triageQuestionForStep("produto", conversation).join("\n");
    const sent = await sendEvolutionText(config, conversation.phone, text);
    appendStoredMessage(conversation, sent.ok ? "out" : "internal", sent.ok ? text : `Bot nao conseguiu iniciar triagem: ${cleanText(sent.error, 120)}`, sent.ok ? "TRIAGE_SENT" : "BOT_SEND_FAILED");
    return { sent: sent.ok, reason: sent.ok ? "auto_started" : "auto_start_failed" };
  }

  const step = conversation.bot.step || "produto";
  const parsed = parseTriageOption(event.message, step, conversation);
  if (!parsed.label) {
    const text = ["Nao consegui identificar a opcao.", "Responda apenas com o numero da alternativa, por favor.", "", ...triageQuestionForStep(step, conversation)].join("\n");
    const sent = await sendEvolutionText(config, conversation.phone, text);
    appendStoredMessage(conversation, sent.ok ? "out" : "internal", sent.ok ? text : `Bot nao conseguiu repetir a pergunta: ${cleanText(sent.error, 120)}`, sent.ok ? "BOT_TRIAGE_RETRY" : "BOT_SEND_FAILED");
    return { sent: sent.ok, reason: "retry" };
  }

  conversation.bot.answers[step] = parsed.label;
  appendStoredMessage(conversation, "internal", `Resposta da triagem: ${step} = ${parsed.label}`, "BOT_TRIAGE_ANSWER");

  if (parsed.human) {
    conversation.stage = "em_atendimento";
    conversation.bot.status = "human";
    conversation.bot.step = "";
    const text = "Perfeito. Vou chamar uma consultora para continuar seu atendimento por aqui.";
    const sent = await sendEvolutionText(config, conversation.phone, text);
    appendStoredMessage(conversation, sent.ok ? "out" : "internal", sent.ok ? text : `Bot nao conseguiu encaminhar para atendimento humano: ${cleanText(sent.error, 120)}`, sent.ok ? "BOT_TRIAGE_HANDOFF" : "BOT_SEND_FAILED");
    return { sent: sent.ok, reason: "human_handoff" };
  }

  const nextStep = nextTriageStep(step);
  if (!nextStep) {
    conversation.stage = "em_atendimento";
    conversation.bot.status = "completed";
    conversation.bot.step = "";
    appendStoredMessage(
      conversation,
      "internal",
      [
        "Triagem concluida.",
        `Produto: ${cleanText(conversation.bot.answers.produto, 80)}`,
        `Vinculo: ${cleanText(conversation.bot.answers.vinculo, 80)}`,
        `Situacao: ${cleanText(conversation.bot.answers.situacao, 80)}`,
        `Margem/documento: ${cleanText(conversation.bot.answers.margem, 80)}`,
        `Documento para simulacao: ${cleanText(conversation.bot.answers.documento, 120)}`,
      ].join("\n"),
      "BOT_TRIAGE_COMPLETED",
    );
    const text = finalTriageMessage(conversation);
    const sent = await sendEvolutionText(config, conversation.phone, text);
    appendStoredMessage(conversation, sent.ok ? "out" : "internal", sent.ok ? text : `Bot nao conseguiu enviar fechamento da triagem: ${cleanText(sent.error, 120)}`, sent.ok ? "BOT_TRIAGE_FINISH" : "BOT_SEND_FAILED");
    return { sent: sent.ok, reason: "completed" };
  }

  conversation.bot.step = nextStep as WhatsAppConversation["bot"]["step"];
  conversation.bot.status = "active";
  conversation.bot.updated_at = new Date().toISOString();
  const text = triageQuestionForStep(nextStep, conversation).join("\n");
  const sent = await sendEvolutionText(config, conversation.phone, text);
  appendStoredMessage(conversation, sent.ok ? "out" : "internal", sent.ok ? text : `Bot nao conseguiu enviar proxima pergunta: ${cleanText(sent.error, 120)}`, sent.ok ? "BOT_TRIAGE_SENT" : "BOT_SEND_FAILED");
  return { sent: sent.ok, reason: "next_step" };
}

function normalizeEvent(payload: Record<string, unknown>): WebhookEvent {
  const data = payload.data && typeof payload.data === "object" ? (payload.data as Record<string, unknown>) : payload;
  const message = data.message && typeof data.message === "object" ? (data.message as Record<string, unknown>) : {};
  const key = data.key && typeof data.key === "object" ? (data.key as Record<string, unknown>) : {};
  const remoteJid = firstNonEmpty([key.remoteJid, data.remoteJid, data.from, payload.from, data.sender]);
  const phone = onlyDigits(remoteJid.replace("@s.whatsapp.net", "").replace("@c.us", ""));
  const text = firstNonEmpty([
    message.conversation,
    (message.extendedTextMessage as Record<string, unknown> | undefined)?.text,
    (message.listResponseMessage as Record<string, unknown> | undefined)?.title,
    (message.buttonsResponseMessage as Record<string, unknown> | undefined)?.selectedDisplayText,
    data.text,
    data.message,
    payload.message,
  ]);
  const pushName = firstNonEmpty([data.pushName, data.notifyName, data.name, payload.pushName]);
  return {
    event: cleanText(payload.event || payload.type || "unknown", 80),
    instance: cleanText(payload.instance || payload.instanceName || data.instance || "lkfcred", 80),
    phone,
    client_name: pushName || (phone ? `Cliente ${maskPhone(phone)}` : "Cliente WhatsApp"),
    message: text || "[mensagem recebida sem texto]",
    direction: key.fromMe || data.fromMe ? "out" : "in",
    provider_message_id: cleanText(key.id || data.id || "", 160),
    received_at: new Date().toISOString(),
  };
}

function mimeExtension(mime: string) {
  const clean = mime.toLowerCase().split(";")[0].trim();
  return (
    {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "audio/ogg": "ogg",
      "audio/mpeg": "mp3",
      "audio/mp4": "m4a",
      "video/mp4": "mp4",
      "application/pdf": "pdf",
    }[clean] || "bin"
  );
}

function safeFilePart(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "item";
}

async function saveBase64Attachment(conversationId: string, messageId: string, index: number, base64: string, mime: string) {
  const cleanBase64 = base64.replace(/^data:[^;]+;base64,/, "").trim();
  const bytes = Buffer.from(cleanBase64, "base64");
  if (!bytes.length) return { stored: false, error: "BASE64_INVALID" };
  const filename = `${safeFilePart(messageId)}_${index}.${mimeExtension(mime)}`;
  let lastError: unknown = null;
  for (const dataDir of dataDirs()) {
    try {
      const conversationDir = path.join(dataDir, "attachments", safeFilePart(conversationId));
      await mkdir(conversationDir, { recursive: true });
      await writeFile(path.join(conversationDir, filename), bytes);
      return { stored: true, storage_key: `attachments/${safeFilePart(conversationId)}/${filename}`, size_bytes: bytes.length };
    } catch (error) {
      lastError = error;
    }
  }
  return { stored: false, error: lastError instanceof Error ? lastError.message : "ATTACHMENT_WRITE_FAILED" };
}

async function extractMediaAttachments(rawPayload: Record<string, unknown>, conversationId: string, messageId: string): Promise<WhatsAppAttachment[]> {
  const data = rawPayload.data && typeof rawPayload.data === "object" ? (rawPayload.data as Record<string, unknown>) : rawPayload;
  const message = data.message && typeof data.message === "object" ? (data.message as Record<string, unknown>) : {};
  const keys: Array<[string, string]> = [
    ["imageMessage", "image"],
    ["audioMessage", "audio"],
    ["videoMessage", "video"],
    ["documentMessage", "document"],
    ["stickerMessage", "sticker"],
  ];
  const attachments: WhatsAppAttachment[] = [];
  for (const [key, kind] of keys) {
    if (!message[key] || typeof message[key] !== "object") continue;
    const media = message[key] as Record<string, unknown>;
    const mime = cleanText(media.mimetype || media.mimeType, 120);
    const base64 = cleanText(media.base64 || data.base64 || rawPayload.base64, 10000000);
    const item: WhatsAppAttachment = {
      kind,
      mime_type: mime,
      file_name: cleanText(media.fileName || media.title, 180),
      caption: cleanText(media.caption, 700),
      url: cleanText(media.url || data.mediaUrl || data.url, 1000),
      direct_path: cleanText(media.directPath, 1000),
      provider_media_key: cleanText(media.mediaKey, 300),
    };
    if (base64) item.file = await saveBase64Attachment(conversationId, messageId, attachments.length, base64, mime);
    attachments.push(item);
  }
  return attachments;
}

async function compactMessage(event: WebhookEvent, rawPayload: Record<string, unknown>, conversationId: string): Promise<WhatsAppMessage> {
  const id = event.provider_message_id || `msg_${crypto.createHash("sha256").update(`${JSON.stringify(rawPayload)}${Date.now()}`).digest("hex").slice(0, 18)}`;
  return {
    id,
    direction: event.direction,
    body: event.message,
    sent_at: event.received_at,
    provider_event: event.event,
    attachments: await extractMediaAttachments(rawPayload, conversationId, id),
  };
}

export async function upsertConversationFromWebhook(rawPayload: Record<string, unknown>, config: EvolutionConfig = {}) {
  const event = normalizeEvent(rawPayload);
  const store = await loadWhatsAppStore();
  const phone = event.phone || "unknown";
  let conversation = store.conversations.find((item) => item.phone === phone);

  if (!conversation) {
    const id = `wa_${crypto.createHash("sha256").update(`${phone}${event.received_at}`).digest("hex").slice(0, 16)}`;
    conversation = {
      id,
      phone,
      phone_masked: maskPhone(phone),
      client_name: event.client_name,
      assigned_to: "",
      stage: "nova",
      status: "aberta",
      origin: "Evolution",
      last_message: event.message,
      last_message_at: event.received_at,
      unread_count: event.direction === "in" ? 1 : 0,
      bot: { status: "inactive", step: "", answers: {}, updated_at: event.received_at },
      created_at: event.received_at,
      updated_at: event.received_at,
      messages: [],
    };
    store.conversations.push(conversation);
  } else {
    conversation.client_name = event.client_name || conversation.client_name;
    conversation.last_message = event.message;
    conversation.last_message_at = event.received_at;
    conversation.updated_at = event.received_at;
    if (event.direction === "in") conversation.unread_count = Number(conversation.unread_count || 0) + 1;
  }

  conversation.messages.push(await compactMessage(event, rawPayload, conversation.id));
  const bot = event.direction === "in" ? await processTriageBot(conversation, event, configForWebhookEvent(config, event)) : { sent: false, reason: "outbound" };
  await saveWhatsAppStore(store);
  return { conversation, bot };
}
