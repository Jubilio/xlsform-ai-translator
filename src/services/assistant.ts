import type { PendingTranslation } from "../types";
import { protectGlossaryTerms, protectText } from "../utils/protection";
import { unsafeTranslation } from "./validation.service";

export function parseGlossary(text: string): Record<string, string> {
  const entries = new Map<string, string>();
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const separator = line.indexOf("=");
    const term = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    if (separator < 1 || !term || entries.has(term) || unsafeTranslation(term, value)) {
      throw new Error(String(index + 1));
    }
    entries.set(term, value);
  }
  return Object.fromEntries(entries);
}

export type Memory = Map<string, Map<string, string>>;

export function remember(memory: Memory, context: string, jobs: PendingTranslation[]): void {
  const entries = memory.get(context) ?? new Map<string, string>();
  const approved = new Map<string, string | null>();
  for (const job of jobs) {
    const previous = approved.get(job.original);
    const conflict = previous !== undefined && previous !== job.translated;
    approved.set(job.original, conflict || job.warnings.length || unsafeTranslation(job.original, job.translated)
      ? null : job.translated);
  }
  for (const [key, value] of approved) {
    if (value) entries.set(key, value);
    else entries.delete(key);
  }
  memory.set(context, entries);
}

export function prepare(
  jobs: PendingTranslation[],
  custom: Record<string, string>,
  memory?: Map<string, string>,
  terms: Record<string, string> = {}
) {
  const groups = new Map<string, PendingTranslation[]>();
  const requests: PendingTranslation[] = [];
  const tokenMaps = new Map<string, Record<string, string>>();
  const local = new Map<string, string>();
  let hits = 0;
  let matches = 0;
  let characters = 0;
  for (const job of jobs) {
    const group = groups.get(job.original);
    if (group) {
      group.push(job);
      continue;
    }
    groups.set(job.original, [job]);
    const exact = Object.hasOwn(custom, job.original) ? custom[job.original] : undefined;
    const translation = exact ?? memory?.get(job.original);
    if (translation && !unsafeTranslation(job.original, translation)) {
      job.localSource = exact ? "glossary" : "memory";
      local.set(job.original, translation);
      if (exact) matches++;
      else hits++;
    } else {
      delete job.localSource;
      const protectedValue = protectGlossaryTerms(protectText(job.original), terms);
      job.protectedText = protectedValue.text;
      tokenMaps.set(job.id, protectedValue.tokens);
      characters += Array.from(job.protectedText).length;
      requests.push(job);
    }
  }
  return { groups, requests, tokenMaps, local, hits, matches, characters, duplicates: jobs.length - groups.size };
}

export function estimate(input: number, output: number, inputRate: string, outputRate?: string) {
  if (!input && !output) return 0;
  const rates = outputRate === undefined ? [inputRate] : [inputRate, outputRate];
  if (rates.some(rate => !rate.trim() || !Number.isFinite(Number(rate)) || Number(rate) < 0)) return null;
  return (input * Number(inputRate) + output * Number(outputRate ?? 0)) / 1_000_000;
}
