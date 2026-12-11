import { getEndpoint } from "./server";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function callApi<T>(
  apiUrl: string,
  route: string,
  token: string | undefined,
  body: unknown,
  signal?: AbortSignal,
) {
  if (!token) {
    throw new ApiError("Your Studio session has no token", 401);
  }

  const response = await fetch(getEndpoint(apiUrl, route), {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
    signal,
  });
  const result = (await response.json().catch(() => ({}))) as {
    error?: string;
  };

  if (!response.ok) {
    throw new ApiError(result.error ?? response.statusText, response.status);
  }

  return result as T;
}
