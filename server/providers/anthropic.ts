import Anthropic from "@anthropic-ai/sdk";
import type { ProviderInput, ProviderOutput, TranslationProvider } from "../types.js";
import { ProviderHttpError } from "../utils/http.js";
import { buildTranslationInstructions, buildTranslationPayload, parseTranslations, TRANSLATION_SCHEMA } from "../utils/llm-prompt.js";

type Effort = "low" | "medium" | "high" | "xhigh" | "max";
const EFFORTS: Effort[] = ["low", "medium", "high", "xhigh", "max"];
// Models that accept the server-side refusal fallback (Haiku does not).
const FALLBACK_MODELS = /^claude-(opus|sonnet|fable)-/;

export class AnthropicProvider implements TranslationProvider {
  constructor(private readonly userApiKey?: string) {}

  async translate(input: ProviderInput): Promise<ProviderOutput> {
    const apiKey = this.userApiKey || process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY não está configurada no servidor.");
    const model = process.env.ANTHROPIC_MODEL?.trim() || "claude-opus-5-5";
    const configuredEffort = process.env.ANTHROPIC_EFFORT?.trim().toLowerCase() as Effort | undefined;
    // Translation of short survey labels needs little reasoning.
    const effort: Effort = configuredEffort && EFFORTS.includes(configuredEffort) ? configuredEffort : "low";
    const client = new Anthropic({ apiKey, timeout: 60_000, maxRetries: 1 });
    const useFallback = FALLBACK_MODELS.test(model);

    let response: Anthropic.Beta.BetaMessage;
    try {
      response = await client.beta.messages.create({
        model,
        max_tokens: 16000,
        ...(useFallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
        system: buildTranslationInstructions(input),
        messages: [{ role: "user", content: buildTranslationPayload(input) }],
        output_config: { effort, format: { type: "json_schema", schema: TRANSLATION_SCHEMA } }
      });
    } catch (error) {
      if (error instanceof Anthropic.APIError) {
        const body = error.error as { error?: { type?: string } } | undefined;
        throw new ProviderHttpError(error.status ?? 0, body?.error?.type || "", error.message);
      }
      throw error;
    }

    if (response.stop_reason === "refusal") throw new Error("A Anthropic recusou o pedido. Formato de resposta Anthropic inválido.");
    if (response.stop_reason === "max_tokens") throw new Error("A resposta da Anthropic não corresponde: limite de tokens atingido.");
    const text = response.content
      .flatMap((block) => block.type === "text" ? [block.text] : [])
      .join("");
    return { provider: "anthropic", model: response.model, translations: parseTranslations(text, "Anthropic") };
  }
}
