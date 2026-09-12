import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import {
  appendConversationMessage as appendStoredConversationMessage,
  createConversationFromCrm,
  handoffConversationToHuman,
  loadWhatsAppStore,
  readStoredAttachment,
  updateConversationState,
} from "@/lib/whatsapp-store";

type WebhookConfig = {
  apiUrl: string;
  secret: string;
  evolutionUrl?: string;
  evolutionApiKey?: string;
  evolutionInstanceName?: string;
};

type StoredAttachment = {
  kind?: string;
  mime_type?: string;
  file_name?: string;
  caption?: string;
  url?: string;
  storage_key?: string;
  file?: { stored?: boolean; storage_key?: string; size_bytes?: number };
};

type StoredMessage = {
  id?: string;
  direction?: string;
  body?: string;
  sent_at?: string;
  provider_event?: string;
  attachments?: StoredAttachment[];
};

type StoredConversation = {
  id?: string;
  phone?: string;
  phone_masked?: string;
  client_name?: string;
  assigned_to?: string;
  stage?: string;
  origin?: string;
  last_message?: string;
  last_message_at?: string;
  updated_at?: string;
  unread_count?: number;
  messages?: StoredMessage[];
  bot?: {
    status?: string;
    step?: string;
    answers?: Record<string, unknown>;
    updated_at?: string;
  };
};

const stageMap: Record<string, string> = {
  nova: "nova",
  aberta: "nova",
  em_atendimento: "em_atendimento",
  atendimento: "em_atendimento",
  aguardando_cliente: "aguardando_cliente",
  proposta: "proposta",
  fechado: "fechado",
  ganho: "fechado",
  perdido: "perdido",
};

function sanitizeFileName(value: string) {
  return (value || "anexo").replace(/[\\/:*?"<>|]+/g, "_").replace(/[\r\n]+/g, " ").trim() || "anexo";
}

function contentTypeForFileName(value: string) {
  const extension = value.toLowerCase().split(".").pop() || "";
  const types: Record<string, string> = {
    pdf: "application/pdf",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    webp: "image/webp",
    gif: "image/gif",
    mp3: "audio/mpeg",
    ogg: "audio/ogg",
    opus: "audio/ogg",
    wav: "audio/wav",
    m4a: "audio/mp4",
    mp4: "video/mp4",
  };
  return types[extension] || "application/octet-stream";
}

function normalizeRemoteJid(value: string) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits ? `${digits.startsWith("55") ? digits : `55${digits}`}@s.whatsapp.net` : "";
}

function isEncryptedWhatsAppUrl(value: string) {
  try {
    const url = new URL(value);
    return url.hostname.endsWith("whatsapp.net") && url.pathname.endsWith(".enc");
  } catch {
    return value.includes(".enc?");
  }
}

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

function mapConversation(item: StoredConversation) {
  const stage = stageMap[String(item.stage || "nova")] || "nova";
  const messages = Array.isArray(item.messages) ? item.messages : [];
  return {
    id: String(item.id || item.phone || crypto.randomUUID()),
    cliente: String(item.client_name || "Cliente WhatsApp"),
    telefone: String(item.phone || item.phone_masked || ""),
    vendedor: String(item.assigned_to || "sem responsavel"),
    stage,
    ultimaMensagem: String(item.last_message || ""),
    ultimaMensagemEm: String(item.last_message_at || ""),
    atualizadoEm: String(item.updated_at || item.last_message_at || ""),
    origem: "Evolution",
    naoLidas: Number(item.unread_count || 0),
    prioridade: Number(item.unread_count || 0) > 0 ? "alta" : "normal",
    bot: {
      status: String(item.bot?.status || "inactive"),
      etapa: String(item.bot?.step || ""),
      respostas: item.bot?.answers && typeof item.bot.answers === "object" ? item.bot.answers : {},
      atualizadoEm: String(item.bot?.updated_at || ""),
    },
    mensagens: messages.map((message) => ({
      id: String(message.id || crypto.randomUUID()),
      direcao: message.direction === "out" ? "out" : message.direction === "internal" ? "internal" : "in",
      texto: String(message.body || ""),
      enviadaEm: String(message.sent_at || ""),
      evento: String(message.provider_event || ""),
      anexos: Array.isArray(message.attachments)
        ? message.attachments.map((attachment) => {
            const storageKey = String(attachment.storage_key || attachment.file?.storage_key || "");
            const fileName = String(attachment.file_name || attachment.kind || "anexo");
            const providerMessageId = String(message.id || "");
            const remoteJid = normalizeRemoteJid(String(item.phone || ""));
            const fromMe = message.direction === "out" ? "1" : "0";
            const mediaDownloadUrl = providerMessageId
              ? `/api/whatsapp/conversations?action=media&conversationId=${encodeURIComponent(String(item.id || ""))}&messageId=${encodeURIComponent(providerMessageId)}&phone=${encodeURIComponent(remoteJid)}&fromMe=${fromMe}&name=${encodeURIComponent(fileName)}`
              : "";
            return {
              tipo: String(attachment.kind || "arquivo"),
              mime: String(attachment.mime_type || ""),
              nome: fileName,
              legenda: String(attachment.caption || ""),
              url: String(attachment.url || ""),
              storageKey,
              providerMessageId,
              downloadUrl: storageKey
                ? `/api/whatsapp/conversations?action=attachment&storageKey=${encodeURIComponent(storageKey)}&name=${encodeURIComponent(fileName)}`
                : mediaDownloadUrl,
              precisaDecodificar: !storageKey && isEncryptedWhatsAppUrl(String(attachment.url || "")),
              arquivoGuardado: Boolean(attachment.file?.stored || attachment.storage_key),
            };
          })
        : [],
    })),
  };
}

function normalizeWhatsAppNumber(value: unknown) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("55") ? digits : `55${digits}`;
}

function configForConversation(config: WebhookConfig, conversation: StoredConversation | undefined): WebhookConfig {
  const answers = conversation?.bot?.answers && typeof conversation.bot.answers === "object" ? conversation.bot.answers : {};
  const flow = String(answers.fluxo || answers.flow || answers.landing_flow || answers.vinculo_inicial || "").toLowerCase();
  const storedInstance = String(answers.evolution_instance || "").trim();

  if (flow.includes("inss")) {
    return {
      ...config,
      evolutionUrl: process.env.EVOLUTION_URL_INSS || process.env.INSS_EVOLUTION_URL || config.evolutionUrl,
      evolutionApiKey: process.env.EVOLUTION_API_KEY_INSS || process.env.INSS_EVOLUTION_API_KEY || config.evolutionApiKey,
      evolutionInstanceName: process.env.EVOLUTION_INSTANCE_NAME_INSS || process.env.INSS_EVOLUTION_INSTANCE_NAME || storedInstance || "",
    };
  }

  return {
    ...config,
    evolutionInstanceName: storedInstance || config.evolutionInstanceName,
  };
}

async function sendEvolutionText(config: WebhookConfig, number: string, text: string) {
  if (!config.evolutionUrl || !config.evolutionApiKey || !config.evolutionInstanceName) {
    return { ok: false, error: "EVOLUTION_SEND_CONFIG_MISSING" };
  }
  const url = `${config.evolutionUrl.replace(/\/+$/, "")}/message/sendText/${encodeURIComponent(config.evolutionInstanceName)}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: config.evolutionApiKey,
    },
    body: JSON.stringify({ number, text }),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    return { ok: false, error: payload?.response?.message || payload?.message || "EVOLUTION_SEND_FAILED" };
  }
  return { ok: true, payload };
}

export async function GET(request: Request) {
  try {
    const config = await readConfig();
    const requestUrl = new URL(request.url);

    if (requestUrl.searchParams.get("action") === "media") {
      const conversationId = requestUrl.searchParams.get("conversationId") || "";
      const store = await loadWhatsAppStore();
      const storedConversation = Array.isArray(store.conversations)
        ? (store.conversations as StoredConversation[]).find((item) => String(item.id || "") === conversationId)
        : undefined;
      const mediaConfig = configForConversation(config, storedConversation);
      if (!mediaConfig.evolutionUrl || !mediaConfig.evolutionApiKey || !mediaConfig.evolutionInstanceName) {
        return NextResponse.json({ ok: false, error: "EVOLUTION_MEDIA_CONFIG_MISSING" }, { status: 500 });
      }

      const messageId = requestUrl.searchParams.get("messageId") || "";
      const phone = requestUrl.searchParams.get("phone") || "";
      const fromMe = requestUrl.searchParams.get("fromMe") === "1";
      const requestedName = sanitizeFileName(requestUrl.searchParams.get("name") || "anexo");
      if (!messageId) {
        return NextResponse.json({ ok: false, error: "MEDIA_MESSAGE_MISSING" }, { status: 422 });
      }

      const mediaUrl = `${mediaConfig.evolutionUrl.replace(/\/+$/, "")}/chat/getBase64FromMediaMessage/${encodeURIComponent(mediaConfig.evolutionInstanceName)}`;
      const keyPayload = phone
        ? { message: { key: { id: messageId, remoteJid: phone, fromMe } }, convertToMp4: false }
        : { message: { key: { id: messageId } }, convertToMp4: false };
      const mediaResponse = await fetch(mediaUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: mediaConfig.evolutionApiKey,
        },
        body: JSON.stringify(keyPayload),
        cache: "no-store",
      });
      const mediaPayload = await mediaResponse.json().catch(() => ({}));
      if (!mediaResponse.ok || typeof mediaPayload?.base64 !== "string" || mediaPayload.base64 === "") {
        return NextResponse.json({ ok: false, error: "MEDIA_UNAVAILABLE" }, { status: mediaResponse.status || 502 });
      }

      const base64 = mediaPayload.base64.replace(/^data:[^;]+;base64,/, "");
      const bytes = Buffer.from(base64, "base64");
      const contentType = String(mediaPayload.mimetype || "application/octet-stream");
      const fileName = sanitizeFileName(String(mediaPayload.fileName || requestedName));
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Length": String(bytes.length),
          "Content-Disposition": `inline; filename="${fileName.replace(/"/g, "")}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (requestUrl.searchParams.get("action") === "attachment") {
      const storageKey = requestUrl.searchParams.get("storageKey") || "";
      const fileName = sanitizeFileName(requestUrl.searchParams.get("name") || "anexo");
      if (!storageKey) {
        return NextResponse.json({ ok: false, error: "ATTACHMENT_MISSING" }, { status: 422 });
      }

      const attachment = await readStoredAttachment(storageKey);
      const bytes = attachment.bytes;
      const contentType = contentTypeForFileName(fileName);
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `inline; filename="${fileName.replace(/"/g, "")}"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const store = await loadWhatsAppStore();
    const rows = Array.isArray(store.conversations) ? (store.conversations as StoredConversation[]) : [];
    const conversations = rows.map(mapConversation);

    return NextResponse.json({ ok: true, conversations });
  } catch {
    return NextResponse.json({ ok: false, error: "WHATSAPP_CONFIG_MISSING" }, { status: 500 });
  }
}

async function updateConversation(request: Request) {
  try {
    const config = await readConfig();
    const body = await request.json();
    const messageText = String(body?.message || "").trim();

    if (body?.action === "create_conversation") {
      const conversation = await createConversationFromCrm({
        action: "create_conversation",
        phone: body?.telefone || body?.phone,
        client_name: body?.cliente || body?.client_name,
        assigned_to: body?.assigned_to,
        stage: body?.stage || "nova",
        bot_status: body?.bot_status,
        bot_step: body?.bot_step,
        bot_answers: body?.bot_answers,
      });

      return NextResponse.json({ ok: true, conversation: mapConversation(conversation) });
    }

    if (messageText) {
      const number = normalizeWhatsAppNumber(body?.telefone || body?.phone);
      if (!body?.id || !number) {
        return NextResponse.json({ ok: false, error: "WHATSAPP_REPLY_TARGET_MISSING" }, { status: 422 });
      }

      const store = await loadWhatsAppStore();
      const storedConversation = Array.isArray(store.conversations)
        ? (store.conversations as StoredConversation[]).find((item) => String(item.id || "") === String(body.id || ""))
        : undefined;
      const sendConfig = configForConversation(config, storedConversation);
      if (!sendConfig.evolutionInstanceName) {
        return NextResponse.json({ ok: false, error: "EVOLUTION_INSTANCE_INSS_MISSING" }, { status: 500 });
      }

      const sent = await sendEvolutionText(sendConfig, number, messageText);
      if (!sent.ok) {
        return NextResponse.json({ ok: false, error: sent.error || "EVOLUTION_SEND_FAILED" }, { status: 502 });
      }

      const conversation = await appendStoredConversationMessage({
        action: "append_message",
        id: body.id,
        message: messageText,
      });

      return NextResponse.json({ ok: true, conversation: mapConversation(conversation) });
    }

    const conversation =
      body?.action === "bot_handoff"
        ? await handoffConversationToHuman({
            id: body?.id,
            stage: body?.stage,
            assigned_to: body?.assigned_to,
          })
        : await updateConversationState({
            action: "update_state",
            id: body?.id,
            stage: body?.stage,
            assigned_to: body?.assigned_to,
            bot_status: body?.bot_status,
            bot_step: body?.bot_step,
          });

    return NextResponse.json({ ok: true, conversation: mapConversation(conversation) });
  } catch {
    return NextResponse.json({ ok: false, error: "WHATSAPP_UPDATE_FAILED" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return updateConversation(request);
}

export async function PATCH(request: Request) {
  return updateConversation(request);
}
