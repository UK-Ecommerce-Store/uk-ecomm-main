import { NextRequest, NextResponse } from "next/server";

const isDev = process.env.NODE_ENV === "development";

const ngrokOriginPattern =
  /^https:\/\/[a-zA-Z0-9-]+\.ngrok-free\.app$/;

const localOriginPattern =
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const devIpPattern = /^https?:\/\/10\.229\.9\.5(:\d+)?$/;

function isAllowedOrigin(origin: string): boolean {
  if (!isDev) {
    // In production, only allow same-origin or no origin (server-to-server)
    return false;
  }
  return (
    ngrokOriginPattern.test(origin) ||
    localOriginPattern.test(origin) ||
    devIpPattern.test(origin)
  );
}

export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin") ?? "";
  const allowed = isAllowedOrigin(origin);

  const response =
    request.method === "OPTIONS"
      ? new NextResponse(null, { status: 204 })
      : NextResponse.next();

  if (allowed) {
    response.headers.set(
      "Access-Control-Allow-Origin",
      origin,
    );
    response.headers.set("Vary", "Origin");
    response.headers.set(
      "Access-Control-Allow-Credentials",
      "true",
    );
  }

  response.headers.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  );

  response.headers.set(
    "Access-Control-Allow-Headers",
    [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "X-CSRF-Token",
    ].join(", "),
  );

  response.headers.set(
    "Access-Control-Max-Age",
    "86400",
  );

  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};