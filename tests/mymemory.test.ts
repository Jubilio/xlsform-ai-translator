import { afterEach, expect, it, vi } from "vitest";
import { translateBatch } from "../src/services/api.service";
import { segments, translateFree } from "../src/services/mymemory.service";
import type { TranslationRequest } from "../src/types";

const request: TranslationRequest = {
  provider: "mymemory", sourceCode: "en", targetCode: "pt",
  sourceLanguage: "English", targetLanguage: "Portuguese", localeStyle: "",
  glossary: { secret: "private" }, items: [{ id: "survey!A5", text: "  Water & food  " }]
};

afterEach(() => vi.unstubAllGlobals());

it("sends only the text and languages directly, without cookies, keys or cell IDs", async () => {
  vi.stubGlobal("document", { documentElement: { lang: "pt" } });
  const fetch = vi.fn().mockResolvedValue(Response.json({ responseStatus: 200, responseData: { translatedText: "Água e alimentos " } }));
  vi.stubGlobal("fetch", fetch);
  const response = await translateBatch({ ...request, userCredentials: { apiKey: "not-sent" } });
  expect(response.translations).toEqual([{ id: "survey!A5", text: "  Água e alimentos  " }]);
  expect(fetch).toHaveBeenCalledWith("https://api.mymemory.translated.net/get?q=Water+%26+food&langpair=en%7Cpt",
    expect.objectContaining({ credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" }));
});

it("splits UTF-8 at word boundaries and preserves tokens", () => {
  const text = "á".repeat(246) + " __XLF_PROTECTED_0000__ food";
  const parts = segments(text);
  expect(parts.join("")).toBe(text);
  expect(parts.every(part => new TextEncoder().encode(part).length <= 500)).toBe(true);
  expect(parts.at(-1)).toContain("__XLF_PROTECTED_0000__");
  expect(() => segments("á".repeat(251))).toThrow();
});

it.each([429, 403, 500])("never writes service errors as translation (%s)", async status => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
    responseStatus: status, responseData: { translatedText: "service warning" }
  })));
  await expect(translateFree(request, true)).rejects.toThrow("MyMemory");
});

it("does not submit automatic source or protected-only content", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  await expect(translateFree({ ...request, sourceCode: "auto" }, false)).rejects.toThrow();
  const items = [{ id: "a", text: "__XLF_PROTECTED_0000__" }];
  expect((await translateFree({ ...request, items }, false)).translations).toEqual(items);
  expect(fetch).not.toHaveBeenCalled();
});
