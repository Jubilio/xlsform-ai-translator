import type { ProviderInput, ProviderOutput, TranslationProvider } from "../types.js";
import { fetchJson } from "../utils/http.js";

interface LibreTranslateResponse {
  translatedText?: string | string[];
}

export class LibreTranslateProvider implements TranslationProvider {
  constructor(private readonly userApiKey?: string) {}

  async translate(input: ProviderInput): Promise<ProviderOutput> {
    const baseUrl = process.env.LIBRETRANSLATE_URL?.trim().replace(/\/$/, "");
    if (!baseUrl) throw new Error("LIBRETRANSLATE_URL não está configurada no servidor.");
    const apiKey = this.userApiKey || process.env.LIBRETRANSLATE_API_KEY?.trim();
    const automaticSource = input.sourceCode.toLowerCase() === "auto";

    const response = await fetchJson<LibreTranslateResponse>(`${baseUrl}/translate`, {
      method: "POST",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: input.items.map((item) => item.text),
        source: automaticSource ? "auto" : input.sourceCode.toLowerCase(),
        target: input.targetCode.toLowerCase(),
        format: "text",
        ...(apiKey ? { api_key: apiKey } : {})
      })
    });

    const translated = response.translatedText;
    if (!Array.isArray(translated) || translated.length !== input.items.length) {
      throw new Error("A resposta do LibreTranslate não corresponde ao número de textos enviados.");
    }
    return {
      provider: "libretranslate",
      translations: input.items.map((item, index) => ({ id: item.id, text: translated[index] || item.text }))
    };
  }
}
