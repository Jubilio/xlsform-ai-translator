import type { ProviderName, TranslationProvider } from "../types.js";
import { AnthropicProvider } from "./anthropic.js";
import { CompatibleProvider } from "./compatible.js";
import { DeepLProvider } from "./deepl.js";
import { GeminiProvider } from "./gemini.js";
import { GoogleProvider } from "./google.js";
import { LibreTranslateProvider } from "./libretranslate.js";
import { MicrosoftProvider } from "./microsoft.js";
import { MockProvider } from "./mock.js";
import { OpenAIProvider } from "./openai.js";

export interface UserCredentials {
  apiKey?: string;
  region?: string;
}

interface ProviderDefinition {
  /** True when the server has what it needs to use this provider without a personal key. */
  configured: () => boolean;
  /** True for providers that send the glossary and style to a language model. */
  llm: boolean;
  /** True when a personal key can be supplied from the task pane. */
  acceptsUserKey: boolean;
  create: (credentials: UserCredentials) => TranslationProvider;
}

const env = (name: string) => Boolean(process.env[name]?.trim());

// Adding a provider means adding one entry here and one file next to this one.
export const PROVIDERS: Record<ProviderName, ProviderDefinition> = {
  openai: { configured: () => env("OPENAI_API_KEY"), llm: true, acceptsUserKey: true,
    create: (c) => new OpenAIProvider(c.apiKey) },
  anthropic: { configured: () => env("ANTHROPIC_API_KEY"), llm: true, acceptsUserKey: true,
    create: (c) => new AnthropicProvider(c.apiKey) },
  gemini: { configured: () => env("GEMINI_API_KEY"), llm: true, acceptsUserKey: true,
    create: (c) => new GeminiProvider(c.apiKey) },
  compatible: { configured: () => env("COMPATIBLE_BASE_URL") && env("COMPATIBLE_MODEL"), llm: true, acceptsUserKey: true,
    create: (c) => new CompatibleProvider(c.apiKey) },
  deepl: { configured: () => env("DEEPL_API_KEY"), llm: false, acceptsUserKey: true,
    create: (c) => new DeepLProvider(c.apiKey) },
  microsoft: { configured: () => env("AZURE_TRANSLATOR_KEY") && env("AZURE_TRANSLATOR_REGION"), llm: false, acceptsUserKey: true,
    create: (c) => new MicrosoftProvider(c) },
  google: { configured: () => env("GOOGLE_TRANSLATE_API_KEY"), llm: false, acceptsUserKey: true,
    create: (c) => new GoogleProvider(c.apiKey) },
  libretranslate: { configured: () => env("LIBRETRANSLATE_URL"), llm: false, acceptsUserKey: true,
    create: (c) => new LibreTranslateProvider(c.apiKey) },
  mock: { configured: () => true, llm: false, acceptsUserKey: false, create: () => new MockProvider() }
};

export function isProviderName(value: string): value is ProviderName {
  return Object.prototype.hasOwnProperty.call(PROVIDERS, value);
}

export function configuredProviders(): Record<ProviderName, boolean> {
  return Object.fromEntries(
    Object.entries(PROVIDERS).map(([name, definition]) => [name, definition.configured()])
  ) as Record<ProviderName, boolean>;
}

export function providerCatalog(): Array<{ name: ProviderName; configured: boolean; llm: boolean; acceptsUserKey: boolean }> {
  return (Object.keys(PROVIDERS) as ProviderName[]).map((name) => ({
    name,
    configured: PROVIDERS[name].configured(),
    llm: PROVIDERS[name].llm,
    acceptsUserKey: PROVIDERS[name].acceptsUserKey
  }));
}

export function selectedProviderName(requested: string): ProviderName {
  return (requested === "auto"
    ? process.env.TRANSLATION_PROVIDER || "mock"
    : requested).toLowerCase() as ProviderName;
}

export function resolveProvider(requested: string, credentials: UserCredentials = {}): TranslationProvider {
  const selected = selectedProviderName(requested);
  if (!isProviderName(selected)) throw new Error(`Provedor não suportado: ${selected}`);
  return PROVIDERS[selected].create(credentials);
}
