import { expect, it } from "vitest";
import { prepare } from "../src/services/assistant";
import { protectGlossaryTerms, protectText, restoreText } from "../src/utils/protection";
import type { PendingTranslation } from "../src/types";

const glossary = { "Household": "Agregado familiar", "Household member": "Membro do agregado familiar", "NFI": "NFI" };

it("locks glossary terms as tokens, longest first, keeping case and protected variables", () => {
  const value = protectGlossaryTerms(protectText("Is each household member living with ${name}? Household size"), glossary);
  expect(value.text).not.toMatch(/household/i);
  expect(value.text).toContain("__XLF_PROTECTED_0000__");
  const restored = restoreText(value.text, value.tokens);
  expect(restored.missing).toEqual([]);
  expect(restored.text).toBe("Is each membro do agregado familiar living with ${name}? Agregado familiar size");
});

it("does not match terms inside other words or tokens", () => {
  const value = protectGlossaryTerms(protectText("Households and NFIs"), glossary);
  expect(value.text).toBe("Households and NFIs");
});

it("sends tokens instead of the terms when prepare receives a glossary", () => {
  const job = { id: "survey!C2", original: "Household head", translated: "", warnings: [] } as unknown as PendingTranslation;
  const prepared = prepare([job], {}, undefined, glossary);
  expect(job.protectedText).toMatch(/^__XLF_PROTECTED_0000__ head$/);
  expect(restoreText("Chefe do " + job.protectedText!.replace(" head", ""), prepared.tokenMaps.get(job.id)!).text)
    .toBe("Chefe do Agregado familiar");
});
