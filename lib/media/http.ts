export type FetchLike = (input: string | URL, init?: RequestInit) => Promise<Response>;

export type FailureReason =
  | "missing-token"
  | "not-found"
  | "rate-limited"
  | "http"
  | "timeout"
  | "network"
  | "bad-response";

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: FailureReason; status?: number; retryAfterSeconds?: number };

export type RequestOptions = {
  fetch?: FetchLike;
  timeoutMs?: number;
};

export function fail(reason: FailureReason, status?: number): ApiResult<never> {
  return status === undefined ? { ok: false, reason } : { ok: false, reason, status };
}

function isAbort(error: unknown): boolean {
  return (
    error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")
  );
}

/**
 * Fetches JSON and never throws. Every failure becomes a value the caller can
 * branch on, so an API problem can't break a page.
 */
export async function requestJson(
  url: string | URL,
  init: RequestInit,
  options: RequestOptions = {},
): Promise<ApiResult<unknown>> {
  const doFetch = options.fetch ?? fetch;
  let response: Response;
  try {
    response = await doFetch(url, {
      ...init,
      signal: AbortSignal.timeout(options.timeoutMs ?? 8000),
    });
  } catch (error) {
    return fail(isAbort(error) ? "timeout" : "network");
  }

  if (response.status === 404) return fail("not-found", 404);
  if (response.status === 429) {
    const retryAfter = Number(response.headers.get("retry-after"));
    return {
      ok: false,
      reason: "rate-limited",
      status: 429,
      ...(Number.isFinite(retryAfter) && retryAfter > 0 ? { retryAfterSeconds: retryAfter } : {}),
    };
  }
  if (!response.ok) return fail("http", response.status);

  try {
    return { ok: true, data: (await response.json()) as unknown };
  } catch (error) {
    return fail(isAbort(error) ? "timeout" : "bad-response", response.status);
  }
}

export function describeFailure(result: { reason: FailureReason; status?: number }): string {
  return result.status ? `${result.reason} (${result.status})` : result.reason;
}
