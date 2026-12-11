export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function json(body: unknown, status = 200, headers?: HeadersInit) {
  const response = Response.json(body, { status });

  for (const [name, value] of new Headers(headers)) {
    response.headers.set(name, value);
  }

  return response;
}

export function getCorsHeaders(request: Request, allowedOrigins: string[]) {
  const origin = request.headers.get("origin");

  if (!origin || !allowedOrigins.includes(origin)) {
    return new Headers({ vary: "Origin" });
  }

  return new Headers({
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-max-age": "600",
    vary: "Origin",
  });
}

export function getBearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);

  return match?.[1]?.trim() || null;
}

export async function readBody(request: Request) {
  const body: unknown = await request.json().catch(() => null);

  if (typeof body !== "object" || body === null) {
    throw new HttpError(400, "Invalid JSON body");
  }

  return body as Record<string, unknown>;
}

export function readString(body: Record<string, unknown>, key: string) {
  const value = body[key];

  if (typeof value !== "string" || value.length === 0 || value.length > 1024) {
    throw new HttpError(400, `Invalid ${key}`);
  }

  return value;
}

export function readPositiveInteger(
  body: Record<string, unknown>,
  key: string,
) {
  const value = body[key];

  if (typeof value !== "number" || !Number.isSafeInteger(value) || value <= 0) {
    throw new HttpError(400, `Invalid ${key}`);
  }

  return value;
}
