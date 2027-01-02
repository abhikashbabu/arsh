import { NextRequest, NextResponse } from "next/server";
import { readPublicApi, PublicApiError } from "@/lib/public-api";
import { isPublicApiResource } from "@/lib/public-api-snapshot";
import { normalizeAppointmentRequest, AppointmentRequestError } from "@/lib/appointment-request";
import { getRequestLanguage } from "@/lib/request-language";

export const dynamic = "force-dynamic";

const API_BASE = (process.env.CI4_API_BASE_URL || "https://arsh.appsredx.com/api/v1").replace(/\/+$/, "");
const ALLOWED_PATHS = [
  /^specialities$/,
  /^specialities\/[a-z0-9-]+$/i,
  /^specialities\/\d+\/concerns$/,
  /^facilities$/,
  /^facilities\/[a-z0-9-]+$/i,
  /^doctors$/,
  /^doctors\/[a-z0-9-]+$/i,
  /^appointments$/,
  /^appointments\/availability$/,
  /^appointments\/status\/(?:history|details)$/,
  /^enquiries$/,
  /^search$/,
  /^blogs$/,
  /^blogs\/[a-z0-9-]+$/i,
  /^home$/,
  /^careers$/,
  /^sliders$/,
  /^popups$/,
  /^tpa-insurance$/,
  /^news-media$/,
  /^news-media\/(?:photo-gallery|press-releases|media-coverage|events-csr)$/,
  /^patient-stories$/,
];

async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const resource = path.join("/");
  if (!ALLOWED_PATHS.some((pattern) => pattern.test(resource))) {
    return NextResponse.json({ ok: false, errors: ["API route not allowed"] }, { status: 404 });
  }
  if (resource.startsWith("appointments/status/") && request.method !== "POST") {
    return NextResponse.json({ ok: false, errors: ["Use POST for appointment status lookup."] }, { status: 405, headers: { Allow: "POST", "Cache-Control": "private, no-store" } });
  }

  const target = new URL(`${API_BASE}/${path.map(encodeURIComponent).join("/")}`);
  request.nextUrl.searchParams.forEach((value, key) => target.searchParams.append(key, value));
  if (request.method === "GET" && !target.searchParams.has("lang")) target.searchParams.set("lang", await getRequestLanguage());

  const headers = new Headers({ Accept: "application/json" });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  if (request.method === "POST" && resource === "appointments") {
    const idempotencyKey = request.headers.get("Idempotency-Key");
    if (idempotencyKey) headers.set("Idempotency-Key", idempotencyKey);
  }

  try {
    if (request.method === "GET" && isPublicApiResource(resource)) {
      return NextResponse.json(await readPublicApi(`${resource}${request.nextUrl.search}`));
    }
    let body: string | ArrayBuffer | undefined;
    if (request.method === "POST" && resource === "appointments" && contentType?.includes("application/json")) {
      let value: unknown;
      try { value = await request.json(); } catch { return NextResponse.json({ ok: false, errors: ["Invalid appointment request JSON."] }, { status: 400 }); }
      body = JSON.stringify(normalizeAppointmentRequest(value));
    } else if (request.method !== "GET" && request.method !== "HEAD") {
      body = await request.arrayBuffer();
    }
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
    });
    const responseHeaders = new Headers();
    if (request.method === "POST") responseHeaders.set("Cache-Control", "private, no-store");
    const upstreamType = upstream.headers.get("content-type");
    if (upstreamType) responseHeaders.set("content-type", upstreamType);
    return new NextResponse(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch (error) {
    if (error instanceof AppointmentRequestError) return NextResponse.json({ ok: false, errors: [error.message] }, { status: 400 });
    if (error instanceof PublicApiError) return NextResponse.json({ ok: false, errors: [error.message] }, { status: error.status });
    return NextResponse.json({ ok: false, errors: ["Hospital API is temporarily unavailable"] }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
