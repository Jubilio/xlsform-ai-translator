export class ProviderHttpError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly quotaIds: string[] = []) {
    super(message);
  }
}

export async function fetchJson<T>(url: string, init: RequestInit, timeoutMs = 60000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const text = await response.text();
    let payload: unknown = {};
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      payload = { raw: text };
    }
    if (!response.ok) {
      const errorPayload = payload as {
        error?: { message?: string; code?: unknown; type?: unknown; status?: unknown; details?: unknown };
        message?: string;
      };
      // Google APIs put a number in error.code and the symbolic name in error.status.
      const code = [errorPayload.error?.code, errorPayload.error?.type, errorPayload.error?.status]
        .find((value): value is string => typeof value === "string") ?? "";
      throw new ProviderHttpError(response.status, code,
        errorPayload.error?.message || errorPayload.message || `Erro HTTP ${response.status}`,
        googleQuotaIds(errorPayload.error?.details)
      );
    }
    return payload as T;
  } finally {
    clearTimeout(timer);
  }
}

// Google's 429 names the exhausted quota (e.g. GenerateRequestsPerDayPerProjectPerModel-FreeTier) in error.details.
function googleQuotaIds(details: unknown): string[] {
  if (!Array.isArray(details)) return [];
  return details.flatMap((detail) => {
    const violations = (detail as { violations?: unknown })?.violations;
    if (!Array.isArray(violations)) return [];
    return violations
      .map((violation) => (violation as { quotaId?: unknown })?.quotaId)
      .filter((id): id is string => typeof id === "string");
  });
}
