import { afterEach, expect, it, vi } from "vitest";
import { translateBatch } from "../src/services/api.service";
import type { TranslationRequest } from "../src/types";

const request: TranslationRequest = {
  provider: "openai", sourceLanguage: "English", sourceCode: "en", targetLanguage: "Portuguese",
  targetCode: "pt", localeStyle: "", glossary: {}, items: [{ id: "A1", text: "Water" }]
};

function billing(personal = false) {
  return Response.json({ reason: "BILLING", provider: "openai", allowUserKey: !personal,
    code: personal ? "USER_CREDENTIALS_FAILED" : "SERVER_PROVIDER_FAILED" }, { status: 502 });
}

function setup(key?: string) {
  const fetch = vi.fn().mockResolvedValueOnce(billing());
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("document", { documentElement: { lang: "pt" } });
  vi.stubGlobal("window", { sessionStorage: { getItem: (name: string) => name === "xlsform-api-key-openai" ? key : null } });
  return fetch;
}

afterEach(() => vi.unstubAllGlobals());

it("reports a server billing failure without implying a personal key was used", async () => {
  const fetch = setup();
  await expect(translateBatch(request)).rejects.toThrow("OpenAI · chave do servidor");
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("identifies personal billing only after the second request", async () => {
  const fetch = setup("fake-key").mockResolvedValueOnce(billing(true));
  await expect(translateBatch(request)).rejects.toThrow("OpenAI · chave pessoal");
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(JSON.parse(fetch.mock.calls[0]?.[1].body)).not.toHaveProperty("userCredentials");
  expect(JSON.parse(fetch.mock.calls[1]?.[1].body).userCredentials.apiKey).toBe("fake-key");
});

it("accepts a successful personal retry and does not reuse a server error", async () => {
  setup("fake-key").mockResolvedValueOnce(Response.json({
    provider: "openai", credentialSource: "user", translations: [{ id: "A1", text: "Água" }]
  }));
  expect((await translateBatch(request)).translations[0]?.text).toBe("Água");
});

it.each([false, true])("only offers personal billing for a personal attempt (%s)", async personal => {
  const fetch = setup(personal ? "fake-key" : undefined);
  if (personal) fetch.mockResolvedValueOnce(billing(true));
  await expect(translateBatch(request)).rejects.toMatchObject({ showBillingLink: personal, personal });
});

it("lets users recover from a network failure without sending their key", async () => {
  const fetch = setup("fake-key").mockReset().mockRejectedValueOnce(new TypeError("offline"));
  await expect(translateBatch(request)).rejects.toMatchObject({ showBillingLink: false, payload: { reason: "NETWORK" } });
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("does not send a different provider's key on a mismatched response", async () => {
  const fetch = setup("fake-key");
  await expect(translateBatch({ ...request, provider: "google" })).rejects.toMatchObject({ personal: false });
  expect(fetch).toHaveBeenCalledTimes(1);
});

const direct = { ...request, personalOnly: true, userCredentials: { apiKey: "example-only" } };

it("sends personal credentials on the first and only request", async () => {
  const fetch = setup().mockReset().mockResolvedValueOnce(Response.json({
    provider: "openai", credentialSource: "user", translations: [{ id: "A1", text: "Água" }]
  }));
  await expect(translateBatch(direct)).resolves.toMatchObject({ credentialSource: "user" });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(JSON.parse(fetch.mock.calls[0]![1].body)).toEqual(direct);
});

it("never retries personal requests even if the server suggests fallback", async () => {
  const fetch = setup("another-key");
  await expect(translateBatch(direct)).rejects.toThrow("chave pessoal");
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("fails closed on missing credentials or unexpected server credentials", async () => {
  const fetch = setup().mockReset().mockResolvedValueOnce(Response.json({
    provider: "openai", credentialSource: "server", translations: []
  }));
  await expect(translateBatch({ ...direct, userCredentials: undefined })).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
  await expect(translateBatch(direct)).rejects.toThrow();
});

it("sends the server access code from this session when one is set", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ provider: "openai", translations: [{ id: "A1", text: "Água" }] }));
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("document", { documentElement: { lang: "pt" } });
  vi.stubGlobal("window", { sessionStorage: { getItem: (name: string) => name === "xlsform-access-code" ? "team-code" : null } });
  await translateBatch(request);
  expect(fetch.mock.calls[0]?.[1].headers["X-Access-Code"]).toBe("team-code");
});

it("accepts a personal key for providers other than OpenAI", async () => {
  const claude = { ...direct, provider: "anthropic" as const };
  const fetch = setup().mockReset().mockResolvedValueOnce(Response.json({
    provider: "anthropic", credentialSource: "user", translations: [{ id: "A1", text: "Água" }]
  }));
  await expect(translateBatch(claude)).resolves.toMatchObject({ provider: "anthropic", credentialSource: "user" });
  expect(JSON.parse(fetch.mock.calls[0]![1].body).provider).toBe("anthropic");
});

it("rejects a personal answer that came from a different provider", async () => {
  setup().mockReset().mockResolvedValueOnce(Response.json({
    provider: "openai", credentialSource: "user", translations: [{ id: "A1", text: "Água" }]
  }));
  await expect(translateBatch({ ...direct, provider: "gemini" })).rejects.toThrow("chave pessoal");
});

it("never sends a personal-only request for the free or demo services", async () => {
  const fetch = setup().mockReset();
  await expect(translateBatch({ ...direct, provider: "mock" })).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
});
