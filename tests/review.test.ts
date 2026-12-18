import { expect, it } from "vitest";
import { unsafeTranslation, validateTranslation } from "../src/services/validation.service";

it("checks repeated placeholders in both directions", () => {
  const once = "Name: ${name}";
  const twice = "${name} / ${name}";
  expect(unsafeTranslation(once, twice)).toBe(true);
  expect(unsafeTranslation(twice, once)).toBe(true);
  expect(validateTranslation(twice, once)).toEqual(["Elementos protegidos ausentes: ${name}"]);
});

it("allows reordering, unchanged names and corrected translations", () => {
  expect(unsafeTranslation("${x} or ${y}", "${y} ou ${x}")).toBe(false);
  expect(unsafeTranslation("Maputo", "Maputo")).toBe(false);
  expect(validateTranslation("Hi ${x}", "Olá ${x}")).toEqual([]);
});

it("flags untranslated demo text for review", () => {
  expect(validateTranslation("Water", "[DEMO PT] Water")).toHaveLength(1);
  expect(validateTranslation("Water", "Água")).toEqual([]);
});

it("rejects blank output and unresolved tokens", () => {
  expect(unsafeTranslation("Hi", "  ")).toBe(true);
  expect(unsafeTranslation("Hi", "__XLF_PROTECTED_0000__")).toBe(true);
});
