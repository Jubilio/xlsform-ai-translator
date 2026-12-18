import { afterEach, expect, it, vi } from "vitest";
import { deleteSavedKey, hasSavedKey, saveKey, unlockKey } from "../src/services/key-vault";
import { parseProviderCatalog, PERSONAL_KEY_PROVIDERS } from "../src/utils/providers";

afterEach(() => vi.unstubAllGlobals());

it("reads the server catalog and drops unknown or client-only providers", () => {
  const catalog = parseProviderCatalog({
    defaultProvider: "Gemini",
    providers: [
      { name: "gemini", configured: true },
      { name: "deepl", configured: false },
      { name: "mymemory", configured: true },
      { name: "unknown", configured: true }
    ]
  });
  expect(catalog.defaultProvider).toBe("gemini");
  expect(catalog.providers).toEqual([
    { name: "gemini", configured: true },
    { name: "deepl", configured: false }
  ]);
});

it("accepts the older catalog shape that only lists configured flags", () => {
  expect(parseProviderCatalog({ configured: { openai: true, mock: true } }).providers).toEqual([
    { name: "openai", configured: true },
    { name: "mock", configured: true }
  ]);
  expect(parseProviderCatalog(null)).toEqual({ defaultProvider: "", providers: [] });
});

it("offers every real provider for a personal key", () => {
  expect(PERSONAL_KEY_PROVIDERS).toEqual(
    ["openai", "anthropic", "gemini", "compatible", "deepl", "microsoft", "google", "libretranslate"]);
});

it("keeps one encrypted key per provider and the original OpenAI slot", async () => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (name: string) => data.get(name) ?? null, setItem: data.set.bind(data), removeItem: data.delete.bind(data)
  });
  const password = "unique local password";
  await saveKey("openai-key", password);
  await saveKey("claude-key", password, "anthropic");
  expect([...data.keys()].sort()).toEqual(["xlsform-anthropic-v1", "xlsform-openai-v1"]);
  expect(hasSavedKey("gemini")).toBe(false);
  await expect(unlockKey(password, "anthropic")).resolves.toBe("claude-key");
  await expect(unlockKey(password)).resolves.toBe("openai-key");
  deleteSavedKey("anthropic");
  expect(hasSavedKey("anthropic")).toBe(false);
  expect(hasSavedKey("openai")).toBe(true);
});
