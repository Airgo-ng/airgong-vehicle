import { API_URL } from "./env";

/**
 * A plain-text error from the server is shown as it is. A web page (for example the server's
 * "Cannot POST …" page when a feature isn't live yet) is never shown to people.
 */
function readableText(payload: string, status: number) {
  const text = payload.trim();
  if (!text) return "";
  if (/^<|<html|<!doctype/i.test(text) || text.length > 300) {
    if (status === 404) return "This isn't available yet. Please try again later.";
    if (status >= 500) return "Airgo is having a problem right now. Please try again shortly.";
    return "";
  }
  return text;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly data?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** The phone could not reach the server at all (no connection, or the connection dropped). */
export class NetworkError extends Error {
  name = "NetworkError";
}

/** The server did not answer in time. */
export class TimeoutError extends Error {
  name = "TimeoutError";
}

type RequestOptions = {
  body?: unknown;
  method?: "GET" | "POST" | "PUT" | "DELETE";
  timeoutMs?: number;
  token?: string;
};

export async function apiRequest<T>(
  path: string,
  { body, method = "GET", timeoutMs = 15_000, token }: RequestOptions = {},
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(
      new URL(path.replace(/^\/+/, ""), API_URL).toString(),
      {
        method,
        body: body === undefined ? undefined : JSON.stringify(body),
        headers: {
          Accept: "application/json",
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: controller.signal,
      },
    );
    const text = await response.text();
    let payload: unknown;
    try {
      payload = text ? JSON.parse(text) : undefined;
    } catch {
      payload = text;
    }

    if (!response.ok) {
      const errorPayload =
        payload && typeof payload === "object"
          ? (payload as { error?: string; message?: string })
          : undefined;
      throw new ApiError(
        response.status,
        errorPayload?.message ||
          errorPayload?.error ||
          (typeof payload === "string" && readableText(payload, response.status)) ||
          "The request could not be completed.",
        payload,
      );
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new TimeoutError("The request timed out. Please try again.");
    }
    throw new NetworkError(
      "Unable to reach Airgo. Check your connection and try again.",
    );
  } finally {
    clearTimeout(timeout);
  }
}
