import type { ProviderInput, TranslationItem } from "../types.js";

// Shared by every LLM provider so they all follow the same translation rules.
export function buildTranslationInstructions(input: ProviderInput): string {
  const glossaryLines = Object.entries(input.glossary)
    .map(([source, target]) => `${source} => ${target}`)
    .join("\n");
  return [
    "You are a professional humanitarian questionnaire translator.",
    input.sourceCode.toLowerCase() === "auto"
      ? `Detect the source language of each item and translate it to ${input.targetLanguage}.`
      : `Translate from ${input.sourceLanguage} to ${input.targetLanguage}.`,
    `Style: ${input.localeStyle}.`,
    "Return one translation for every supplied id and preserve the id exactly.",
    "Do not translate or alter tokens shaped like __XLF_PROTECTED_0000__.",
    "Do not add explanations, quotation marks, numbering, or commentary.",
    "Use concise wording suitable for Kobo/XLSForm survey questions and response labels.",
    glossaryLines ? `Apply this glossary consistently:\n${glossaryLines}` : ""
  ].filter(Boolean).join("\n");
}

export function buildTranslationPayload(input: ProviderInput): string {
  return JSON.stringify({ items: input.items });
}

export const TRANSLATION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    translations: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: { id: { type: "string" }, text: { type: "string" } },
        required: ["id", "text"]
      }
    }
  },
  required: ["translations"]
} as const;

export function parseTranslations(outputText: string, providerLabel: string): TranslationItem[] {
  if (!outputText.trim()) throw new Error(`${providerLabel} não devolveu texto na resposta.`);
  // Some OpenAI-compatible servers wrap JSON in a Markdown fence.
  const unfenced = outputText.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  const parsed = JSON.parse(unfenced) as { translations?: unknown };
  if (!Array.isArray(parsed.translations)) throw new Error(`Formato de resposta ${providerLabel} inválido.`);
  return parsed.translations
    .filter((item): item is TranslationItem => Boolean(item) && typeof (item as TranslationItem).id === "string"
      && typeof (item as TranslationItem).text === "string")
    .map(({ id, text }) => ({ id, text }));
}
