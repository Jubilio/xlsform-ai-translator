import type { ProviderInput, ProviderOutput, TranslationProvider } from "../types.js";
import { fetchJson } from "../utils/http.js";
import { buildTranslationInstructions, buildTranslationPayload, parseTranslations } from "../utils/llm-prompt.js";

interface ChatCompletionResponse {
  choices?: Array<{ message?: { content?: string | null } }>;
}

/**
 * Any service that speaks the OpenAI Chat Completions format: OpenRouter, Mistral,
 * Groq, Together, a local Ollama or vLLM, and others. The address and model are
 * fixed on the server so that a personal key can never point the server elsewhere.
 */
export class CompatibleProvider implements TranslationProvider {
  constructor(private readonly userApiKey?: string) {}

  async translate(input: ProviderInput): Promise<ProviderOutput> {
    const baseUrl = process.env.COMPATIBLE_BASE_URL?.trim().replace(/\/$/, "");
    const model = process.env.COMPATIBLE_MODEL?.trim();
    if (!baseUrl || !model) throw new Error("COMPATIBLE_BASE_URL e COMPATIBLE_MODEL devem estar configuradas.");
    const apiKey = this.userApiKey || process.env.COMPATIBLE_API_KEY?.trim();
    const label = process.env.COMPATIBLE_LABEL?.trim() || "Compatível OpenAI";

    const response = await fetchJson<ChatCompletionResponse>(`${baseUrl}/chat/completions`, {
      method: "POST",
      redirect: "error",
      headers: {
        ...(apiKey ? { "Authorization": `Bearer ${apiKey}` } : {}),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: `${buildTranslationInstructions(input)}\nReply only with JSON shaped as {"translations":[{"id":"...","text":"..."}]}.`
          },
          { role: "user", content: buildTranslationPayload(input) }
        ],
        response_format: { type: "json_object" }
      })
    });

    const text = response.choices?.[0]?.message?.content || "";
    return { provider: "compatible", model, translations: parseTranslations(text, label) };
  }
}
