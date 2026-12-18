import type { ProviderInput, ProviderOutput, TranslationProvider } from "../types.js";
import { fetchJson } from "../utils/http.js";
import { buildTranslationInstructions, buildTranslationPayload, parseTranslations } from "../utils/llm-prompt.js";

interface GeminiResponse {
  candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>;
  promptFeedback?: { blockReason?: string };
}

// Gemini's responseSchema uses an OpenAPI subset without additionalProperties.
const GEMINI_SCHEMA = {
  type: "OBJECT",
  properties: {
    translations: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: { id: { type: "STRING" }, text: { type: "STRING" } },
        required: ["id", "text"]
      }
    }
  },
  required: ["translations"]
};

export class GeminiProvider implements TranslationProvider {
  constructor(private readonly userApiKey?: string) {}

  async translate(input: ProviderInput): Promise<ProviderOutput> {
    const apiKey = this.userApiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY não está configurada no servidor.");
    // The -latest alias follows Google's current Flash model; pin GEMINI_MODEL for stable output.
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-flash-latest";
    const baseUrl = (process.env.GEMINI_API_URL || "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, "");

    const response = await fetchJson<GeminiResponse>(`${baseUrl}/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      redirect: "error",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildTranslationInstructions(input) }] },
        contents: [{ role: "user", parts: [{ text: buildTranslationPayload(input) }] }],
        generationConfig: { responseMimeType: "application/json", responseSchema: GEMINI_SCHEMA }
      })
    });

    if (response.promptFeedback?.blockReason) throw new Error("O Gemini bloqueou o pedido. Formato de resposta Gemini inválido.");
    const text = (response.candidates?.[0]?.content?.parts || [])
      .map((part) => part.text || "")
      .join("");
    return { provider: "gemini", model, translations: parseTranslations(text, "Gemini") };
  }
}
