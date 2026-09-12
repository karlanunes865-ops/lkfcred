import { NextRequest } from "next/server";

type RouteContext = {
  params: Promise<{ path?: string[] }>;
};

const CRM_API_URL = process.env.CRM_API_URL || process.env.NEXT_PUBLIC_API_URL || "https://crm-api.lkfcred.com";

const blockedResponseHeaders = new Set(["content-encoding", "content-length", "transfer-encoding", "connection"]);
const blockedRequestHeaders = new Set(["host", "content-length", "connection"]);

async function proxyToCrmApi(request: NextRequest, context: RouteContext) {
  const { path = [] } = await context.params;
  const target = new URL(path.join("/"), `${CRM_API_URL.replace(/\/+$/, "")}/`);
  request.nextUrl.searchParams.forEach((value, key) => {
    target.searchParams.append(key, value);
  });

  const headers = new Headers(request.headers);
  blockedRequestHeaders.forEach((key) => headers.delete(key));

  const body = request.method === "GET" || request.method === "HEAD" ? undefined : await request.arrayBuffer();
  const response = await fetch(target.toString(), {
    method: request.method,
    headers,
    body,
    cache: "no-store",
  });

  const responseHeaders = new Headers(response.headers);
  blockedResponseHeaders.forEach((key) => responseHeaders.delete(key));

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyToCrmApi(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxyToCrmApi(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return proxyToCrmApi(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return proxyToCrmApi(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxyToCrmApi(request, context);
}
