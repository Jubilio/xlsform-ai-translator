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

async function postTranslation(request: TranslationRequest): Promise<Response> {
  return fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request)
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
  TIMEOUT: ["Tempo de resposta excedido.", "The request timed out."]
};

async function parseResponse(response: Response): Promise<TranslationResponse> {
  const payload = await response.json().catch(() => ({})) as ErrorPayload & Partial<TranslationResponse>;
  if (!response.ok) {
    const description = failures[payload.reason ?? ""]?.[document.documentElement.lang === "en" ? 1 : 0];
    const message = description ? `${payload.provider ?? "API"} · ${description}` : payload.error;
    const error = new Error(message || `HTTP ${response.status}`) as Error & { payload?: ErrorPayload };
    error.payload = payload;
    throw error;
  }
  if (!Array.isArray(payload.translations)) {
    throw new Error("O servidor devolveu uma resposta de tradução inválida.");
  }
  return payload as TranslationResponse;
}

export async function translateBatch(request: TranslationRequest): Promise<TranslationResponse> {
  if (request.provider === "mymemory") {
    return translateFree(request, document.documentElement.lang === "en");
  }
  try {
    return await parseResponse(await postTranslation(request));
  } catch (error) {
    const payload = (error as Error & { payload?: ErrorPayload }).payload;
    if (!payload?.allowUserKey) throw error;

    const credentials = readUserCredentials(payload.provider);
    if (!credentials) {
      window.dispatchEvent(new CustomEvent("xlsform-api-key-required", {
        detail: { provider: payload.provider, message: payload.error }
      }));
      throw error;
    }

    return await parseResponse(await postTranslation({
      ...request,
      provider: payload.provider || request.provider,
      userCredentials: credentials
    }));
  }
}

export async function getProviderStatus(): Promise<Record<string, boolean>> {
  const response = await fetch("/api/providers");
  if (!response.ok) return {};
  const payload = await response.json() as { configured?: Record<string, boolean> };
  return payload.configured || {};
}
