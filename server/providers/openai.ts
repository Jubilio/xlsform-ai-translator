import type { ProviderInput, ProviderOutput, TranslationProvider } from "../types.js";
import { fetchJson } from "../utils/http.js";
import { buildTranslationInstructions, buildTranslationPayload, parseTranslations, TRANSLATION_SCHEMA } from "../utils/llm-prompt.js";

interface OpenAIResponse {
  output?: Array<{ content?: Array<{ type?: string; text?: string }> }>;
}

function extractOutputText(response: OpenAIResponse): string {
  return (response.output || [])
    .flatMap((item) => item.content || [])
    .filter((content) => content.type === "output_text" && typeof content.text === "string")
    .map((content) => content.text)
    .join("");
}

export class OpenAIProvider implements TranslationProvider {
  constructor(private readonly userApiKey?: string) {}

  async translate(input: ProviderInput): Promise<ProviderOutput> {
    const apiKey = this.userApiKey || process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY não está configurada no servidor.");
    const baseUrl = ((!this.userApiKey && process.env.OPENAI_BASE_URL) || "https://api.openai.com/v1").replace(/\/$/, "");
    const configured = process.env.OPENAI_MODEL?.trim();
    // Existing Render services can retain the retired default after a deploy.
    const model = !configured || (configured === "gpt-5-mini" && baseUrl === "https://api.openai.com/v1")
      ? "gpt-5.4-mini" : configured;

    const system = buildTranslationInstructions(input);
    const schema = TRANSLATION_SCHEMA;

    const response = await fetchJson<OpenAIResponse>(`${baseUrl}/responses`, {
      method: "POST",
      redirect: "error",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        store: false,
        input: [
          { role: "system", content: system },
          { role: "user", content: buildTranslationPayload(input) }
        ],
        text: { format: { type: "json_schema", name: "xlsform_translations", description: "Translations keyed by the unchanged input id.", strict: true, schema } }
      })
    });

    return { provider: "openai", model, translations: parseTranslations(extractOutputText(response), "OpenAI") };
  }
}
