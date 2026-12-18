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
