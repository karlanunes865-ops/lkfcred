import { NextRequest, NextResponse } from "next/server";
import {
  appendConversationMessage,
  createConversationFromCrm,
  handoffConversationToHuman,
  loadWhatsAppStore,
  readStoredAttachment,
  updateConversationState,
  upsertConversationFromWebhook,
} from "@/lib/whatsapp-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function webhookSecret() {
  return process.env.WHATSAPP_WEBHOOK_SECRET || process.env.CRM_WEBHOOK_SECRET || process.env.WEBHOOK_SECRET || "";
}

function evolutionConfig() {
  return {
    evolutionUrl: process.env.EVOLUTION_URL,
    evolutionApiKey: process.env.EVOLUTION_API_KEY || process.env.EVOLUTION_INSTANCE_API_KEY,
    evolutionInstanceName: process.env.EVOLUTION_INSTANCE_NAME || "lkfcred",
  };
}

function isAuthorized(request: NextRequest) {
  const expected = webhookSecret();
  if (!expected) return true;
  const provided = request.nextUrl.searchParams.get("secret") || request.headers.get("x-webhook-secret") || "";
  return provided === expected;
}

function errorStatus(error: unknown) {
  const message = error instanceof Error ? error.message : String(error || "");
  if (message.includes("REQUIRED") || message.includes("INVALID")) return 422;
  if (message.includes("NOT_FOUND")) return 404;
  return 500;
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, error: "INVALID_SECRET" }, { status: 403 });
  }

  if (request.nextUrl.searchParams.get("action") === "attachment") {
    try {
      const storageKey = request.nextUrl.searchParams.get("storage_key") || "";
      const attachment = await readStoredAttachment(storageKey);
      return new NextResponse(attachment.bytes, {
        status: 200,
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `inline; filename="${storageKey.split("/").pop() || "anexo"}"`,
          "Cache-Control": "private, max-age=300",
        },
      });
    } catch (error) {
      return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "ATTACHMENT_UNAVAILABLE" }, { status: errorStatus(error) });
    }
  }

  const data = await loadWhatsAppStore();
  return NextResponse.json({ ok: true, data });
}

async function handleWrite(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ ok: false, error: "INVALID_SECRET" }, { status: 403 });
  }

  try {
    const payload = await request.json();
    const action = String(payload?.action || "");
    let conversation;
    let bot = null;

    if (action === "append_message") {
      conversation = await appendConversationMessage(payload);
    } else if (action === "create_conversation") {
      conversation = await createConversationFromCrm(payload);
    } else if (action === "bot_handoff") {
      conversation = await handoffConversationToHuman(payload);
    } else if (action === "update_state" || (payload?.id && ("stage" in payload || "assigned_to" in payload || "bot_status" in payload))) {
      conversation = await updateConversationState(payload);
    } else {
      const result = await upsertConversationFromWebhook(payload, evolutionConfig());
      conversation = result.conversation;
      bot = result.bot;
    }

    return NextResponse.json({ ok: true, conversation, bot });
  } catch (error) {
    return NextResponse.json({ ok: false, error: error instanceof Error ? error.message : "WEBHOOK_FAILED" }, { status: errorStatus(error) });
  }
}

export async function POST(request: NextRequest) {
  return handleWrite(request);
}

export async function PATCH(request: NextRequest) {
  return handleWrite(request);
}
