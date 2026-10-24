import { API_URL } from "./env";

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
          (typeof payload === "string" && payload) ||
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
