import type { TranslationRequest, TranslationResponse } from "../types";

// Split only at whitespace boundaries so a protected token cannot be cut in two.
export function segments(text: string): string[] {
  const parts: string[] = [];
  const encoder = new TextEncoder();
  let part = "";
  for (const word of text.split(/(\s+)/u)) {
    if (encoder.encode(part + word).length > 500) {
      parts.push(part);
      part = "";
    }
    if (encoder.encode(word).length > 500 && word.trim()) throw new RangeError("segment");
    part += word;
  }
  if (part) parts.push(part);
  return parts;
}

async function lookup(text: string, pair: string, en: boolean): Promise<string> {
  const value = text.trim();
  if (!value || /^(?:__XLF_PROTECTED_\d+__)+$/.test(value)) return text;
  const query = new URLSearchParams({ q: value, langpair: pair });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  const quota = en ? "MyMemory quota reached. Try later or change provider."
    : "Quota do MyMemory atingida. Tente mais tarde ou mude de provedor.";
  const failure = en ? "MyMemory unavailable. Check your connection or change provider."
    : "MyMemory indisponível. Verifique a ligação ou mude de provedor.";
  try {
    const response = await fetch(`https://api.mymemory.translated.net/get?${query}`, {
      credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: controller.signal
    }).catch(() => { throw new Error(failure); });
    if (response.status === 429) throw new Error(quota);
    if (!response.ok) throw new Error(failure);
    const result = await response.json().catch(() => null);
    if (result?.quotaFinished === true || Number(result?.responseStatus) === 429) throw new Error(quota);
    const translated = result?.responseData?.translatedText;
    if (Number(result?.responseStatus) !== 200 || typeof translated !== "string" || !translated.trim()
        || /^MYMEMORY WARNING/i.test(translated.trim())) throw new Error(failure);
    return text.replace(value, () => translated.trim());
  } finally {
    clearTimeout(timer);
  }
}

export async function translateFree(request: TranslationRequest, en: boolean): Promise<TranslationResponse> {
  const pair = request.sourceCode + "|" + request.targetCode;
  if (request.sourceCode === "auto") throw new Error(en ? "Select a source language." : "Escolha o idioma de origem.");
  const translations = await Promise.all(request.items.map(async item => {
    let parts: string[];
    try { parts = segments(item.text); }
    catch { throw new Error(en ? "MyMemory cannot translate a word over 500 bytes." : "O MyMemory não aceita uma palavra com mais de 500 bytes."); }
    let text = "";
    for (const part of parts) text += await lookup(part, pair, en);
    return { id: item.id, text };
  }));
  return { provider: "mymemory", translations };
}
