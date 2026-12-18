// Never relay provider response bodies, credentials or customer text.
export function providerFailure(message: string): string {
  if (/deprecated|model_not_found/i.test(message)) return "MODEL_UNAVAILABLE";
  if (/quota|HTTP 456|insufficient.credit/i.test(message)) return "QUOTA";
  if (/permission denied|forbidden|HTTP 403/i.test(message)) return "ACCESS_DENIED";
  if (/não está configurada|devem estar configuradas/i.test(message)) return "NOT_CONFIGURED";
  if (/HTTP 429|rate.limit/i.test(message)) return "RATE_LIMIT";
  if (/aborted|timed? ?out/i.test(message)) return "TIMEOUT";
  return "FAILED";
}
