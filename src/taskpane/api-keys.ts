const SUPPORTED = ["openai", "anthropic", "gemini", "compatible", "deepl", "microsoft", "google", "libretranslate"] as const;
type SupportedProvider = typeof SUPPORTED[number];
type UiLanguage = "pt" | "en";

const TEXT = {
  pt: {
    title: "Chave pessoal opcional",
    intro: "Primeiro usamos a chave do servidor. Se falhar, a sua chave pode ser usada e gerar custos na sua conta. O MyMemory funciona sem chave.",
    provider: "Provedor da chave pessoal",
    key: "Chave de API",
    region: "Região do Azure",
    show: "Mostrar",
    hide: "Ocultar",
    clear: "Limpar chaves desta sessão",
    saved: "A chave fica nesta sessão. Quando usada, passa pelo servidor para contactar o provedor. Não fica no livro nem é guardada pelo servidor.",
    openai: "OpenAI: crie uma conta na plataforma, active a facturação quando exigida e gere uma secret key em API keys.",
    deepl: "DeepL: crie uma conta API Free ou Pro e copie a Authentication Key na área da conta.",
    microsoft: "Microsoft Translator: crie um recurso Translator no Azure. Copie uma key e a respectiva região.",
    google: "Google Cloud Translation: active a Cloud Translation API no Google Cloud e crie uma API key com restrição para esse serviço.",
    anthropic: "Anthropic Claude: crie uma conta na Claude Console, adicione créditos e gere uma API key em Settings › API keys.",
    gemini: "Google Gemini: abra o Google AI Studio e crie uma API key para a Gemini API.",
    compatible: "Compatível OpenAI: o endereço e o modelo são definidos pelo administrador do servidor. Introduza a chave desse serviço (por exemplo, OpenRouter ou Mistral).",
    libretranslate: "LibreTranslate: use a chave do servidor LibreTranslate configurado pelo administrador. Servidores próprios podem não exigir chave.",
    required: "Introduza a chave do serviço seleccionado.",
    configure: "Configurar chave pessoal",
    ready: "Chave introduzida. Só será verificada se for usada numa tradução.",
    cleared: "As chaves pessoais foram removidas desta sessão.",
    accessCode: "Código de acesso do servidor",
    accessHelp: "Só é preciso se o administrador definiu um código. Fica apenas nesta sessão."
  },
  en: {
    title: "Optional personal key",
    intro: "The server key is tried first. If it fails, your key may be used and charged. MyMemory needs no key.",
    provider: "Personal key provider",
    key: "API key",
    region: "Azure region",
    show: "Show",
    hide: "Hide",
    clear: "Clear keys from this session",
    saved: "The key stays in this session. When used, it passes through the server to reach the provider. It is not saved in the workbook or on the server.",
    openai: "OpenAI: create a platform account, enable billing when required, and generate a secret key under API keys.",
    deepl: "DeepL: create an API Free or Pro account and copy the Authentication Key from your account area.",
    microsoft: "Microsoft Translator: create a Translator resource in Azure. Copy one key and its matching region.",
    google: "Google Cloud Translation: enable the Cloud Translation API in Google Cloud and create an API key restricted to that service.",
    anthropic: "Anthropic Claude: create a Claude Console account, add credits, and generate an API key under Settings › API keys.",
    gemini: "Google Gemini: open Google AI Studio and create an API key for the Gemini API.",
    compatible: "OpenAI-compatible: the server administrator sets the address and model. Enter the key for that service (for example OpenRouter or Mistral).",
    libretranslate: "LibreTranslate: use the key for the LibreTranslate server set by the administrator. Self-hosted servers may need no key.",
    required: "Enter the key for the selected service.",
    configure: "Configure personal key",
    ready: "Key entered. It will only be checked if used for a translation.",
    cleared: "Personal keys were removed from this session.",
    accessCode: "Server access code",
    accessHelp: "Only needed if your administrator set one. It stays in this session only."
  }
} as const;

const providerLinks: Record<SupportedProvider, string> = {
  openai: "https://platform.openai.com/api-keys",
  deepl: "https://www.deepl.com/your-account/keys",
  microsoft: "https://portal.azure.com/",
  google: "https://console.cloud.google.com/apis/credentials",
  anthropic: "https://platform.claude.com/settings/keys",
  gemini: "https://aistudio.google.com/apikey",
  compatible: "https://openrouter.ai/settings/keys",
  libretranslate: "https://portal.libretranslate.com/"
};

function el<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function language(): UiLanguage {
  return document.documentElement.lang === "en" ? "en" : "pt";
}

function storageKey(provider: SupportedProvider): string {
  return `xlsform-api-key-${provider}`;
}

function selectedProvider(): SupportedProvider {
  const value = el<HTMLSelectElement>("personal-api-provider")?.value;
  return (SUPPORTED as readonly string[]).includes(value || "") ? value as SupportedProvider : "openai";
}

function setText(): void {
  const copy = TEXT[language()];
  const mappings: Record<string, keyof typeof copy> = {
    "personal-api-title": "title",
    "personal-api-intro": "intro",
    "personal-api-provider-label": "provider",
    "personal-api-key-label": "key",
    "personal-api-region-label": "region",
    "personal-api-clear": "clear",
    "personal-api-privacy": "saved",
    "personal-api-openai-help": "openai",
    "personal-api-deepl-help": "deepl",
    "personal-api-microsoft-help": "microsoft",
    "personal-api-google-help": "google",
    "personal-api-anthropic-help": "anthropic",
    "personal-api-gemini-help": "gemini",
    "personal-api-compatible-help": "compatible",
    "personal-api-libretranslate-help": "libretranslate",
    "personal-api-configure": "configure",
    "access-code-label": "accessCode",
    "access-code-help": "accessHelp"
  };
  for (const [id, key] of Object.entries(mappings)) {
    const node = el(id);
    if (node) node.textContent = copy[key];
  }
  const toggle = el<HTMLButtonElement>("personal-api-show");
  const input = el<HTMLInputElement>("personal-api-key");
  if (toggle && input) toggle.textContent = input.type === "password" ? copy.show : copy.hide;
}

function loadProviderCredentials(): void {
  const provider = selectedProvider();
  const keyInput = el<HTMLInputElement>("personal-api-key");
  const regionInput = el<HTMLInputElement>("personal-api-region");
  const regionRow = el("personal-api-region-row");
  const helpItems = document.querySelectorAll<HTMLElement>("[data-api-help]");

  if (keyInput) {
    keyInput.type = "password";
    keyInput.value = sessionStorage.getItem(storageKey(provider)) || "";
  }
  const status = el("personal-api-status");
  if (status) status.textContent = keyInput?.value ? TEXT[language()].ready : "";
  setText();
  if (regionInput) regionInput.value = sessionStorage.getItem("xlsform-api-region-microsoft") || "";
  regionRow?.classList.toggle("hidden", provider !== "microsoft");
  helpItems.forEach((item) => item.classList.toggle("hidden", item.dataset.apiHelp !== provider));

  const link = el<HTMLAnchorElement>("personal-api-link");
  if (link) link.href = providerLinks[provider];
}

function saveCurrentCredentials(): void {
  const provider = selectedProvider();
  const key = el<HTMLInputElement>("personal-api-key")?.value.trim() || "";
  const region = el<HTMLInputElement>("personal-api-region")?.value.trim() || "";
  if (key) sessionStorage.setItem(storageKey(provider), key);
  else sessionStorage.removeItem(storageKey(provider));
  if (provider === "microsoft") {
    if (region) sessionStorage.setItem("xlsform-api-region-microsoft", region);
    else sessionStorage.removeItem("xlsform-api-region-microsoft");
  }
  const status = el("personal-api-status");
  if (status) status.textContent = key ? TEXT[language()].ready : "";
  window.dispatchEvent(new CustomEvent("xlsform-key-changed", { detail: { provider } }));
}

function revealPanel(provider?: SupportedProvider, failed = false): void {
  const section = el("personal-api-section");
  const providerSelect = el<HTMLSelectElement>("personal-api-provider");
  section?.classList.remove("hidden");
  if (provider && providerSelect) providerSelect.value = provider;
  loadProviderCredentials();
  if (failed) {
    const settingsPanel = el("settings-panel");
    settingsPanel?.classList.remove("hidden");
    settingsPanel?.setAttribute("aria-hidden", "false");
    el("settings-button")?.setAttribute("aria-expanded", "true");
    const status = el("personal-api-status");
    if (status && !el<HTMLInputElement>("personal-api-key")?.value) status.textContent = TEXT[language()].required;
    el<HTMLInputElement>("personal-api-key")?.focus();
  }
}

function initialise(): void {
  setText();
  const accessCode = el<HTMLInputElement>("access-code");
  if (accessCode) {
    accessCode.value = sessionStorage.getItem("xlsform-access-code") || "";
    accessCode.addEventListener("input", () => {
      const value = accessCode.value.trim();
      if (value) sessionStorage.setItem("xlsform-access-code", value);
      else sessionStorage.removeItem("xlsform-access-code");
    });
  }
  el("personal-api-configure")?.addEventListener("click", () => revealPanel());
  el<HTMLSelectElement>("personal-api-provider")?.addEventListener("change", loadProviderCredentials);
  el<HTMLInputElement>("personal-api-key")?.addEventListener("input", saveCurrentCredentials);
  el<HTMLInputElement>("personal-api-region")?.addEventListener("input", saveCurrentCredentials);
  el("personal-api-show")?.addEventListener("click", () => {
    const input = el<HTMLInputElement>("personal-api-key");
    if (!input) return;
    input.type = input.type === "password" ? "text" : "password";
    setText();
  });
  el("personal-api-clear")?.addEventListener("click", () => {
    SUPPORTED.forEach((provider) => sessionStorage.removeItem(storageKey(provider)));
    sessionStorage.removeItem("xlsform-api-region-microsoft");
    loadProviderCredentials();
    window.dispatchEvent(new CustomEvent("xlsform-key-changed"));
    const status = el("personal-api-status");
    if (status) status.textContent = TEXT[language()].cleared;
  });
  window.addEventListener("xlsform-translation-start", () => {
    const status = el("personal-api-status");
    if (status) status.textContent = "";
  });
  window.addEventListener("xlsform-api-key-required", (event) => {
    const detail = (event as CustomEvent<{ provider?: SupportedProvider }>).detail;
    revealPanel(detail?.provider, true);
  });
  new MutationObserver(setText).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  loadProviderCredentials();
}

document.addEventListener("DOMContentLoaded", initialise);
