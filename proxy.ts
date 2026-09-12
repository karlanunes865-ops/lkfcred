import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0].toLowerCase();
  const isLandingHost = host === "lkfconsig.lkfcred.com";
  const isInssLandingHost = host === "inss.lkfcred.com";
  const isRootPath = request.nextUrl.pathname === "/";

  if (isLandingHost && isRootPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/credito-consignado";
    return NextResponse.rewrite(url);
  }

  if (isInssLandingHost && isRootPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/credito-consignado-inss";
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: ["/"],
};
