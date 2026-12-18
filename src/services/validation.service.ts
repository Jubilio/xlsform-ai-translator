import { extractProtectedSegments } from "../utils/protection";

function difference(left: string[], right: string[]): string[] {
  const counts = new Map<string, number>();
  for (const value of right) counts.set(value, (counts.get(value) ?? 0) + 1);
  return left.filter(value => {
    const count = counts.get(value) ?? 0;
    if (!count) return true;
    counts.set(value, count - 1);
    return false;
  });
}

export function unsafeTranslation(original: string, translated: string): boolean {
  if (!translated.trim() || /__XLF_PROTECTED_\d+__/.test(translated)) return true;
  const before = extractProtectedSegments(original);
  const after = extractProtectedSegments(translated);
  return before.length !== after.length || before.some((value, index) => value !== after[index]);
}

export function validateTranslation(original: string, translated: string): string[] {
  const warnings: string[] = [];
  const before = extractProtectedSegments(original);
  const after = extractProtectedSegments(translated);

  const missing = difference(before, after);
  const added = difference(after, before);

  if (missing.length > 0) {
    warnings.push(`Elementos protegidos ausentes: ${missing.join(", ")}`);
  }
  if (added.length > 0) {
    warnings.push(`Elementos protegidos adicionais: ${added.join(", ")}`);
  }
  if (/^\[DEMO [A-Z-]+\]/i.test(translated.trim())) {
    warnings.push("Texto de demonstração sem tradução.");
  }
  if (!translated.trim()) {
    warnings.push("A tradução está vazia.");
  }
  if (translated.trim() === original.trim()) {
    warnings.push("A tradução é igual ao texto original.");
  }
  return warnings;
}
