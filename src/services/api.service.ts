import { parseProviderCatalog, PROVIDER_LABELS } from "../utils/providers";
import { translateFree } from "./mymemory.service";
import type { ProviderName, TranslationRequest, TranslationResponse, UserCredentials } from "../types";

interface ErrorPayload {
  error?: string;
  reason?: string;
  code?: string;
  provider?: ProviderName;
  allowUserKey?: boolean;
}

function readUserCredentials(provider: ProviderName | undefined): UserCredentials | undefined {
  if (!provider || provider === "mymemory" || provider === "auto" || provider === "mock") return undefined;
  try {
    const apiKey = window.sessionStorage.getItem(`xlsform-api-key-${provider}`)?.trim() || "";
    const region = provider === "microsoft"
      ? window.sessionStorage.getItem("xlsform-api-region-microsoft")?.trim() || ""
      : "";
    if (!apiKey) return undefined;
    return { apiKey, region: region || undefined };
  } catch {
    return undefined;
  }
}

function readAccessCode(): string {
  try {
    return window.sessionStorage.getItem("xlsform-access-code")?.trim() || "";
  } catch {
    return "";
  }
}

async function postTranslation(request: TranslationRequest): Promise<Response> {
  const accessCode = readAccessCode();
  return fetch("/api/translate", {
    method: "POST",
    redirect: "error",
    headers: { "Content-Type": "application/json", ...(accessCode ? { "X-Access-Code": accessCode } : {}) },
    body: JSON.stringify(request)
  }).catch(() => {
    const en = document.documentElement.lang === "en";
    throw new TranslationFailure(en ? "Could not reach the translation server." : "Não foi possível contactar o servidor de tradução.", { reason: "NETWORK" });
  });
}

const failures: Record<string, [string, string]> = {
  VERIFICATION: ["O provedor exige verificação da conta.", "The provider requires account verification."],
  BILLING: ["Verifique a facturação e os créditos do provedor.", "Check provider billing and remaining credits."],
  AUTH: ["Chave inválida ou expirada.", "Invalid or expired API key."],
  INVALID_PARAMETERS: ["O provedor rejeitou os parâmetros do pedido.", "The provider rejected the request parameters."],
  INVALID_RESPONSE: ["O provedor devolveu dados incompletos.", "The provider returned incomplete data."],
  NETWORK: ["Não foi possível ligar ao provedor.", "Could not reach the provider."],
  UPSTREAM: ["Serviço temporariamente indisponível.", "Service temporarily unavailable."],
  MODEL_UNAVAILABLE: ["Modelo indisponível. Actualize o modelo no servidor.", "Model unavailable. Update the server model."],
  QUOTA: ["Quota esgotada. Verifique o saldo ou escolha outro provedor.", "Quota exhausted. Check your balance or choose another provider."],
  ACCESS_DENIED: ["Acesso negado. Verifique a activação do serviço e as permissões da chave.", "Access denied. Check service activation and key permissions."],
  NOT_CONFIGURED: ["Configuração incompleta. Verifique a chave e, para Azure, a região.", "Incomplete configuration. Check the key and, for Azure, the region."],
  RATE_LIMIT: ["Limite de pedidos atingido. Tente mais tarde.", "Rate limit reached. Try again later."],
  TIMEOUT: ["Tempo de resposta excedido.", "The request timed out."],
  ACCESS_CODE: ["Código de acesso do servidor em falta ou errado. Introduza-o nas Configurações ou use a sua chave pessoal.", "Server access code missing or wrong. Enter it in Settings or use your personal key."],
  ORIGIN: ["Pedido recusado: origem não autorizada.", "Request refused: origin not allowed."]
};

export class TranslationFailure extends Error {
  constructor(message: string, readonly payload: ErrorPayload, readonly personal = false) {
    super(message);
  }

  get showBillingLink(): boolean {
    return this.personal && this.payload.provider === "openai" && this.payload.reason === "BILLING";
  }
}

async function parseResponse(response: Response, personal = false): Promise<TranslationResponse> {
  const payload = await response.json().catch(() => ({})) as ErrorPayload & Partial<TranslationResponse>;
  if (!response.ok) {
    const en = document.documentElement.lang === "en";
    const reason = payload.reason ?? (response.status === 429 ? "RATE_LIMIT" : response.status >= 500 ? "UPSTREAM" : "");
    const description = failures[reason]?.[en ? 1 : 0];
    const label = personal ? (en ? "personal key" : "chave pessoal") : (en ? "server key" : "chave do servidor");
    const provider = payload.provider ? PROVIDER_LABELS[payload.provider] ?? payload.provider : undefined;
    let detail = description || payload.error || `HTTP ${response.status}`;
    if (payload.provider === "openai" && payload.reason === "BILLING") {
      detail = personal
        ? (en ? "The API account for this key has a billing or credit issue. Check API billing. ChatGPT subscriptions are separate."
          : "A conta desta chave tem um problema de facturação ou créditos da API. A subscrição do ChatGPT é separada.")
        : (en ? "A billing or credit issue affected the server account. Your personal key was not used."
          : "A conta do servidor tem um problema de facturação ou créditos. A sua chave pessoal não foi usada.");
    }
    throw new TranslationFailure(provider ? `${provider} · ${label}. ${detail}` : detail, payload, personal);
  }
  if (!Array.isArray(payload.translations)) {
    throw new TranslationFailure(document.documentElement.lang === "en" ? "Invalid translation response." : "Resposta de tradução inválida.", { reason: "INVALID_RESPONSE" });
  }
  return payload as TranslationResponse;
}

export async function translateBatch(request: TranslationRequest): Promise<TranslationResponse> {
  if (request.personalOnly) {
    const en = document.documentElement.lang === "en";
    const invalid = () => new TranslationFailure(
      en ? "Could not confirm your personal key." : "Não foi possível confirmar a sua chave pessoal.",
      { provider: request.provider, reason: "INVALID_RESPONSE" }, true);
    if (request.provider === "auto" || request.provider === "mymemory" || request.provider === "mock"
      || !request.userCredentials?.apiKey.trim()) throw invalid();
    const result = await parseResponse(await postTranslation(request), true);
    if (result.provider !== request.provider || result.credentialSource !== "user") throw invalid();
    return result;
  }
  if (request.provider === "mymemory") {
    return translateFree(request, document.documentElement.lang === "en");
  }
  try {
    return await parseResponse(await postTranslation(request));
  } catch (error) {
    if (!(error instanceof TranslationFailure) || !error.payload.allowUserKey) throw error;
    const { payload } = error;
    if (request.provider !== "auto" && request.provider !== payload.provider) throw error;
    const credentials = readUserCredentials(payload.provider);
    if (!credentials) throw error;
    return await parseResponse(await postTranslation({
      ...request,
      provider: payload.provider || request.provider,
      userCredentials: credentials
    }), true);
  }
}

export async function getProviderStatus(): Promise<Record<string, boolean>> {
  const response = await fetch("/api/providers");
  if (!response.ok) return {};
  const payload = await response.json() as { configured?: Record<string, boolean> };
  return payload.configured || {};
}

export async function getProviderCatalog(): Promise<ReturnType<typeof parseProviderCatalog> | null> {
  try {
    const response = await fetch("/api/providers");
    if (!response.ok) return null;
    return parseProviderCatalog(await response.json());
  } catch {
    return null;
  }
}
