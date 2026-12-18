import { ProviderHttpError } from "./http.js";

// Never relay provider response bodies, credentials or customer text.
export function providerFailure(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const status = error instanceof ProviderHttpError ? error.status : 0;
  const code = error instanceof ProviderHttpError ? error.code : "";
  if (/verification|must be verified/i.test(message)) return "VERIFICATION";
  // Gemini's 429 says "check your plan and billing details" for every quota, so look at which one ran out.
  if (code === "RESOURCE_EXHAUSTED") {
    const quotas = error instanceof ProviderHttpError ? error.quotaIds.join(" ") : "";
    if (/limit: 0\b/.test(message)) return "BILLING"; // the model has no free tier for this key
    if (/per ?day/i.test(quotas + " " + message)) return "QUOTA";
    return "RATE_LIMIT";
  }
  if (/billing|balance|insufficient_quota|credit balance|funds/i.test(message + " " + code)) return "BILLING";
  if (status === 401 || /invalid_api_key|incorrect api key/i.test(message + " " + code)) return "AUTH";
  if (/model_not_found|does not exist|no access to model/i.test(message + " " + code)) return "MODEL_UNAVAILABLE";
  if (/invalid_request_error|invalid_json_schema|unsupported_parameter/.test(code)) return "INVALID_PARAMETERS";
  if (/fetch failed|network error/i.test(message)) return "NETWORK";
  if (/não devolveu texto|Formato de resposta|não corresponde|não devolveu:|Unexpected token/i.test(message)) return "INVALID_RESPONSE";
  if (/deprecated|model_not_found/i.test(message)) return "MODEL_UNAVAILABLE";
  if (/quota|HTTP 456|insufficient.credit/i.test(message)) return "QUOTA";
  if (/permission denied|forbidden|HTTP 403/i.test(message)) return "ACCESS_DENIED";
  if (/não está configurada|devem estar configuradas/i.test(message)) return "NOT_CONFIGURED";
  if (/HTTP 429|rate.limit/i.test(message)) return "RATE_LIMIT";
  if (/aborted|timed? ?out/i.test(message)) return "TIMEOUT";
  if (status === 403) return "ACCESS_DENIED";
  if (status === 429) return "RATE_LIMIT";
  if (status >= 500) return "UPSTREAM";
  return "FAILED";
}
