import { NextRequest } from "next/server";

const CRM_API_URL = process.env.CRM_API_URL || process.env.NEXT_PUBLIC_API_URL || "https://crm-api.lkfcred.com";

const blockedResponseHeaders = new Set(["content-encoding", "content-length", "transfer-encoding", "connection"]);
const blockedRequestHeaders = new Set(["host", "content-length", "connection"]);

export async function POST(request: NextRequest) {
  const target = new URL("auth/login", `${CRM_API_URL.replace(/\/+$/, "")}/`);
  request.nextUrl.searchParams.forEach((value, key) => {
    target.searchParams.append(key, value);
  });

  const headers = new Headers(request.headers);
  blockedRequestHeaders.forEach((key) => headers.delete(key));

  const response = await fetch(target.toString(), {
    method: "POST",
    headers,
    body: await request.arrayBuffer(),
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
