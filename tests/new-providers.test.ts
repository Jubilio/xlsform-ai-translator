import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnthropicProvider } from "../server/providers/anthropic";
import { CompatibleProvider } from "../server/providers/compatible";
import { GeminiProvider } from "../server/providers/gemini";
import { LibreTranslateProvider } from "../server/providers/libretranslate";
import { configuredProviders, providerCatalog, resolveProvider } from "../server/providers/index";
import { providerFailure } from "../server/utils/provider-error";
import type { ProviderInput } from "../server/types";

const input: ProviderInput = {
  sourceLanguage: "English",
  sourceCode: "en",
  targetLanguage: "Portuguese",
  targetCode: "pt",
  localeStyle: "Português de Moçambique",
  glossary: { Household: "Agregado familiar" },
  items: [
    { id: "survey!B2", text: "How many people live in the __XLF_PROTECTED_0000__?" },
    { id: "choices!C3", text: "Yes" }
  ]
};

const translations = [
  { id: "survey!B2", text: "Quantas pessoas vivem no __XLF_PROTECTED_0000__?" },
  { id: "choices!C3", text: "Sim" }
];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function requestOf(fetchMock: ReturnType<typeof vi.fn>, index = 0): { url: string; init: RequestInit; body: Record<string, any> } {
  const [url, init] = fetchMock.mock.calls[index] as [string | URL | Request, RequestInit];
  const href = typeof url === "string" ? url : url instanceof URL ? url.href : url.url;
  return { url: href, init, body: JSON.parse(String(init.body)) };
}

const ENV_KEYS = ["ANTHROPIC_API_KEY", "ANTHROPIC_MODEL", "ANTHROPIC_EFFORT", "GEMINI_API_KEY", "GEMINI_MODEL",
  "COMPATIBLE_BASE_URL", "COMPATIBLE_MODEL", "COMPATIBLE_API_KEY", "LIBRETRANSLATE_URL", "LIBRETRANSLATE_API_KEY"];
const saved: Record<string, string | undefined> = {};

beforeEach(() => {
  for (const key of ENV_KEYS) { saved[key] = process.env[key]; delete process.env[key]; }
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key];
  }
});

describe("AnthropicProvider", () => {
  it("sends structured output with the glossary and reads the translations", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5", stop_reason: "end_turn",
      content: [{ type: "text", text: JSON.stringify({ translations }) }],
      usage: { input_tokens: 10, output_tokens: 10 }
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await new AnthropicProvider("user-key").translate(input);
    const { url, init, body } = requestOf(fetchMock);

    expect(url).toContain("/v1/messages");
    const headers = new Headers(init.headers);
    expect(headers.get("x-api-key") ?? headers.get("authorization")).toMatch(/^(Bearer )?user-key$/);
    expect(headers.get("anthropic-beta")).toContain("server-side-fallback-2026-07-01");
    expect(body.model).toBe("claude-opus-5-5");
    expect(body.fallbacks).toBe("default");
    expect(body.output_config.effort).toBe("low");
    expect(body.output_config.format.type).toBe("json_schema");
    expect(body.system).toContain("Household => Agregado familiar");
    expect(body.system).toContain("__XLF_PROTECTED_0000__");
    expect(result).toEqual({ provider: "anthropic", model: "claude-opus-5-5", translations });
  });

  it("omits the refusal fallback for models that do not accept it", async () => {
    process.env.ANTHROPIC_API_KEY = "server-key";
    process.env.ANTHROPIC_MODEL = "claude-haiku-5-5";
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      id: "msg_2", type: "message", role: "assistant", model: "claude-haiku-5-5", stop_reason: "end_turn",
      content: [{ type: "text", text: JSON.stringify({ translations }) }],
      usage: { input_tokens: 1, output_tokens: 1 }
    }));
    vi.stubGlobal("fetch", fetchMock);
    await new AnthropicProvider().translate(input);
    const { body } = requestOf(fetchMock);
    expect(body.model).toBe("claude-haiku-5-5");
    expect(body).not.toHaveProperty("fallbacks");
  });

  it("reports an invalid key as AUTH", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(
      { type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } }, 401)));
    const error = await new AnthropicProvider("bad").translate(input).catch((caught) => caught);
    expect(providerFailure(error)).toBe("AUTH");
  });
});

describe("GeminiProvider", () => {
  it("calls generateContent with a JSON schema", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      candidates: [{ content: { parts: [{ text: JSON.stringify({ translations }) }] } }]
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await new GeminiProvider("gemini-key").translate(input);
    const { url, init, body } = requestOf(fetchMock);

    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("gemini-key");
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.generationConfig.thinkingConfig).toEqual({ thinkingLevel: "low" });
    expect(body.systemInstruction.parts[0].text).toContain("Translate from English to Portuguese");
    expect(result.translations).toEqual(translations);
  });

  it("leaves thinking to the model when GEMINI_THINKING_LEVEL is default", async () => {
    vi.stubEnv("GEMINI_THINKING_LEVEL", "default");
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      candidates: [{ content: { parts: [{ text: JSON.stringify({ translations }) }] } }]
    }));
    vi.stubGlobal("fetch", fetchMock);
    await new GeminiProvider("gemini-key").translate(input);
    expect(requestOf(fetchMock).body.generationConfig.thinkingConfig).toBeUndefined();
  });

  it("reports Gemini 429 as a rate limit, not billing", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: { code: 429, status: "RESOURCE_EXHAUSTED",
      message: "You exceeded your current quota, please check your plan and billing details." } }, 429)));
    const error = await new GeminiProvider("gemini-key").translate(input).catch((caught) => caught);
    expect(providerFailure(error)).toBe("RATE_LIMIT");
  });

  it.each([
    ["GenerateRequestsPerDayPerProjectPerModel-FreeTier", "limit: 20", "QUOTA"],
    ["GenerateRequestsPerMinutePerProjectPerModel-FreeTier", "limit: 10", "RATE_LIMIT"],
    ["GenerateRequestsPerMinutePerProjectPerModel-FreeTier", "limit: 0", "BILLING"]
  ])("tells a %s 429 (%s) apart", async (quotaId, limit, reason) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: { code: 429, status: "RESOURCE_EXHAUSTED",
      message: `You exceeded your current quota, please check your plan and billing details. * Quota exceeded for metric: generate_content_free_tier_requests, ${limit}, model: gemini-x`,
      details: [{ "@type": "type.googleapis.com/google.rpc.QuotaFailure", violations: [{ quotaId }] }] } }, 429)));
    const error = await new GeminiProvider("gemini-key").translate(input).catch((caught) => caught);
    expect(providerFailure(error)).toBe(reason);
  });

  it("fails clearly without a key", async () => {
    const error = await new GeminiProvider().translate(input).catch((caught) => caught);
    expect(providerFailure(error)).toBe("NOT_CONFIGURED");
  });
});

describe("CompatibleProvider", () => {
  it("uses the server address and model with a personal key", async () => {
    process.env.COMPATIBLE_BASE_URL = "https://openrouter.ai/api/v1/";
    process.env.COMPATIBLE_MODEL = "mistralai/mistral-small";
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      choices: [{ message: { content: "```json\n" + JSON.stringify({ translations }) + "\n```" } }]
    }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await new CompatibleProvider("router-key").translate(input);
    const { url, init, body } = requestOf(fetchMock);

    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer router-key");
    expect(body.model).toBe("mistralai/mistral-small");
    expect(body.response_format).toEqual({ type: "json_object" });
    expect(result).toEqual({ provider: "compatible", model: "mistralai/mistral-small", translations });
  });

  it("works without a key for a local server", async () => {
    process.env.COMPATIBLE_BASE_URL = "http://localhost:11434/v1";
    process.env.COMPATIBLE_MODEL = "llama3.2";
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      choices: [{ message: { content: JSON.stringify({ translations }) } }]
    }));
    vi.stubGlobal("fetch", fetchMock);
    await new CompatibleProvider().translate(input);
    expect(requestOf(fetchMock).init.headers).not.toHaveProperty("Authorization");
  });

  it("requires a server address and model", async () => {
    const error = await new CompatibleProvider("key").translate(input).catch((caught) => caught);
    expect(providerFailure(error)).toBe("NOT_CONFIGURED");
  });
});

describe("LibreTranslateProvider", () => {
  it("translates a batch and passes the API key in the body", async () => {
    process.env.LIBRETRANSLATE_URL = "https://libretranslate.example.org/";
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ translatedText: translations.map((item) => item.text) }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await new LibreTranslateProvider("lt-key").translate({ ...input, sourceCode: "auto" });
    const { url, body } = requestOf(fetchMock);

    expect(url).toBe("https://libretranslate.example.org/translate");
    expect(body).toEqual({ q: input.items.map((item) => item.text), source: "auto", target: "pt", format: "text", api_key: "lt-key" });
    expect(result.translations).toEqual(translations);
  });

  it("rejects a response with the wrong number of texts", async () => {
    process.env.LIBRETRANSLATE_URL = "https://libretranslate.example.org";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ translatedText: "Sim" })));
    const error = await new LibreTranslateProvider().translate(input).catch((caught) => caught);
    expect(providerFailure(error)).toBe("INVALID_RESPONSE");
  });
});

describe("provider registry", () => {
  it("lists every provider with its configuration state", () => {
    process.env.GEMINI_API_KEY = "x";
    const configured = configuredProviders();
    expect(configured.gemini).toBe(true);
    expect(configured.anthropic).toBe(false);
    expect(configured.libretranslate).toBe(false);
    expect(providerCatalog().map((entry) => entry.name)).toEqual(
      expect.arrayContaining(["openai", "anthropic", "gemini", "compatible", "deepl", "microsoft", "google", "libretranslate", "mock"]));
  });

  it("rejects unknown providers", () => {
    expect(() => resolveProvider("unknown")).toThrow("Provedor não suportado");
  });
});
