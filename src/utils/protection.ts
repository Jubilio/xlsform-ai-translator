export interface ProtectedText {
  text: string;
  tokens: Record<string, string>;
}

const PATTERNS: RegExp[] = [
  /\$\{[^}]+\}/g,
  /<\/?[A-Za-z][^>]*>/g,
  /https?:\/\/[^\s<]+/g,
  /\\[nrt]/g,
  /&[A-Za-z0-9#]+;/g,
  /\{\{[^}]+\}\}/g,
  /%\d*\$?[sdif]/g
];

export function protectText(input: string): ProtectedText {
  let text = input;
  const tokens: Record<string, string> = {};
  let counter = 0;

  for (const pattern of PATTERNS) {
    text = text.replace(pattern, (match) => {
      const existing = Object.entries(tokens).find(([, value]) => value === match);
      if (existing) return existing[0];
      const token = `__XLF_PROTECTED_${String(counter++).padStart(4, "0")}__`;
      tokens[token] = match;
      return token;
    });
  }

  return { text, tokens };
}

export function restoreText(input: string, tokens: Record<string, string>): { text: string; missing: string[] } {
  let text = input;
  const missing: string[] = [];

  for (const [token, original] of Object.entries(tokens).reverse()) {
    if (!text.includes(token)) {
      missing.push(original);
      continue;
    }
    text = text.split(token).join(original);
  }

  return { text, missing };
}

export function extractProtectedSegments(input: string): string[] {
  const segments: string[] = [];
  for (const pattern of PATTERNS) {
    const matches = input.match(pattern);
    if (matches) segments.push(...matches);
  }
  return segments.sort();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchCase(found: string, term: string, target: string): string {
  const first = target.charAt(0);
  if (!first || target === target.toUpperCase()) return target;
  const foundFirst = found.charAt(0);
  const termFirst = term.charAt(0);
  if (foundFirst === foundFirst.toUpperCase() && foundFirst !== foundFirst.toLowerCase()) {
    return first.toUpperCase() + target.slice(1);
  }
  if (termFirst !== termFirst.toLowerCase() && foundFirst === foundFirst.toLowerCase()) {
    return first.toLowerCase() + target.slice(1);
  }
  return target;
}

// Replaces glossary terms with tokens that restore to the approved translation, so providers
// without glossary support (Google, DeepL, Microsoft, MyMemory) still use the agreed terms.
export function protectGlossaryTerms(protectedValue: ProtectedText, glossary: Record<string, string>): ProtectedText {
  const terms = Object.keys(glossary)
    .filter((term) => term.trim() && glossary[term]?.trim())
    .sort((left, right) => right.length - left.length);
  if (terms.length === 0) return protectedValue;
  const tokens = { ...protectedValue.tokens };
  let counter = Object.keys(tokens).length;
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}_])(?:${terms.map((term) => escapeRegExp(term.trim())).join("|")})(?![\\p{L}\\p{N}_])`,
    "giu"
  );
  const byLowerCase = new Map(terms.map((term) => [term.trim().toLowerCase(), term]));
  const text = protectedValue.text.replace(pattern, (found) => {
    const term = byLowerCase.get(found.toLowerCase());
    if (!term) return found;
    const replacement = matchCase(found, term, glossary[term]!.trim());
    const existing = Object.entries(tokens).find(([, value]) => value === replacement);
    if (existing) return existing[0];
    const token = `__XLF_PROTECTED_${String(counter++).padStart(4, "0")}__`;
    tokens[token] = replacement;
    return token;
  });
  return { text, tokens };
}
