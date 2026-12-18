import type { ProviderName } from "../types";

export const PROVIDER_LABELS: Record<ProviderName, string> = {
  auto: "Servidor",
  mymemory: "MyMemory",
  openai: "OpenAI",
  anthropic: "Anthropic Claude",
  gemini: "Google Gemini",
  compatible: "Compatível OpenAI",
  deepl: "DeepL",
  microsoft: "Microsoft Translator",
  google: "Google Cloud Translation",
  libretranslate: "LibreTranslate",
  mock: "Demo"
};

/** Providers grouped for the pickers. The group key is a text id in the task pane dictionary. */
export const PROVIDER_GROUPS: ReadonlyArray<{ label: "groupAI" | "groupMachine"; providers: ProviderName[] }> = [
  { label: "groupAI", providers: ["openai", "anthropic", "gemini", "compatible"] },
  { label: "groupMachine", providers: ["deepl", "microsoft", "google", "libretranslate"] }
];

export const PERSONAL_KEY_PROVIDERS: readonly ProviderName[] = PROVIDER_GROUPS.flatMap((group) => group.providers);

export interface ServerProviderEntry {
  name: ProviderName;
  configured: boolean;
}

/** Reads which providers the server can use with its own keys. Older servers only send `configured`. */
export function parseProviderCatalog(payload: unknown): { defaultProvider: string; providers: ServerProviderEntry[] } {
  const raw = (payload && typeof payload === "object" ? payload : {}) as {
    defaultProvider?: unknown; providers?: unknown; configured?: unknown;
  };
  const known = new Set<string>(Object.keys(PROVIDER_LABELS));
  let providers: ServerProviderEntry[] = [];
  if (Array.isArray(raw.providers)) {
    providers = raw.providers
      .filter((entry): entry is { name: string; configured: unknown } =>
        Boolean(entry) && typeof (entry as { name?: unknown }).name === "string")
      .map((entry) => ({ name: entry.name as ProviderName, configured: entry.configured === true }));
  } else if (raw.configured && typeof raw.configured === "object") {
    providers = Object.entries(raw.configured as Record<string, unknown>)
      .map(([name, configured]) => ({ name: name as ProviderName, configured: configured === true }));
  }
  return {
    defaultProvider: typeof raw.defaultProvider === "string" ? raw.defaultProvider.toLowerCase() : "",
    providers: providers.filter((entry) => known.has(entry.name) && entry.name !== "auto" && entry.name !== "mymemory")
  };
}
