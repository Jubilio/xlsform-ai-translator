import { afterEach, expect, it, vi } from "vitest";
import { ProviderHttpError } from "../server/utils/http";
import { providerFailure } from "../server/utils/provider-error";
import { OpenAIProvider } from "../server/providers/openai";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([
  ["The model has been deprecated", "MODEL_UNAVAILABLE"],
  ["Quota exceeded", "QUOTA"],
  ["Permission denied on the service.", "ACCESS_DENIED"],
  ["KEY e REGION devem estar configuradas.", "NOT_CONFIGURED"],
  ["unknown private data", "FAILED"]
])("classifies %s without exposing upstream details", (message, code) => {
  expect(providerFailure(message)).toBe(code);
});

it("classifies upstream status and structured codes without exposing the message", () => {
  expect(providerFailure(new ProviderHttpError(401, "", "secret"))).toBe("AUTH");
  expect(providerFailure(new ProviderHttpError(429, "insufficient_quota", "secret"))).toBe("BILLING");
  expect(providerFailure(new ProviderHttpError(503, "", "secret"))).toBe("UPSTREAM");
});

it.each(["gpt-5-mini", "gpt-5.4-mini", "custom"])("resolves %s for Responses", async model => {
  vi.stubEnv("OPENAI_MODEL", model);
  vi.stubEnv("OPENAI_BASE_URL", "");
  const translations = [{ id: "a", text: "Água" }];
  const content = [{ type: "output_text", text: JSON.stringify({ translations }) }];
  const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({ output: [{ content }] })));
  vi.stubGlobal("fetch", request);
  const result = await new OpenAIProvider("test").translate({
    sourceLanguage: "English", targetLanguage: "Portuguese", sourceCode: "en", targetCode: "pt",
    localeStyle: "neutral", glossary: {}, items: [{ id: "a", text: "Water" }]
  });
  expect(JSON.parse(request.mock.calls[0]?.[1].body).model).toBe(model === "custom" ? model : "gpt-5.4-mini");
  expect(result.translations).toEqual(translations);
});
