import { describe, expect, it } from "vitest";
import { estimate, parseGlossary, prepare, remember, type Memory } from "../src/services/assistant";
import type { PendingTranslation } from "../src/types";

function job(original: string, translated = ""): PendingTranslation {
  return { id: original, original, translated, sheetName: "survey", warnings: [],
    sourceRowIndex: 1, sourceColumnIndex: 1, targetRowIndex: 1, targetColumnIndex: 2 };
}

describe("translation assistant", () => {
  it("sends each unique text once and prioritises custom entries", () => {
    const batch = prepare(["Yes", "Yes", "No", "Other", "Other"].map(text => job(text)),
      parseGlossary("Yes = Sim"), new Map([["Yes","Claro"],["No","Não"]]));
    expect(batch.local.get("Yes")).toBe("Sim");
    expect(batch).toMatchObject({ hits: 1, matches: 1, characters: 5, duplicates: 2 });
    expect(batch.requests).toHaveLength(1);
    expect(batch.groups.get("Yes")?.[0]?.localSource).toBe("glossary");
    expect(batch.groups.get("No")?.[0]?.localSource).toBe("memory");
    expect(batch.requests[0]?.localSource).toBeUndefined();
    expect(batch.groups.get("Other")).toHaveLength(2);
  });
  it("rejects duplicate, malformed and unsafe glossary lines", () => {
    for (const line of ["a=b\na=c", "bad", "a=", "${x} = test"]) {
      expect(() => parseGlossary(line)).toThrow();
    }
    expect(parseGlossary("a = x=y")).toEqual({ a: "x=y" });
  });
  it("isolates approved translations and invalidates conflicting edits", () => {
    const memory: Memory = new Map();
    remember(memory, "en-pt", [job("Yes","Sim"), job("${x}", "x")]);
    expect(memory.get("en-pt")?.size).toBe(1);
    expect(memory.get("en-fr")).toBeUndefined();
    remember(memory, "en-pt", [job("Yes","Sim"), job("Yes","Claro")]);
    expect(memory.get("en-pt")?.size).toBe(0);
  });
  it("distinguishes unavailable pricing, free and metered plans", () => {
    expect(estimate(200,0,"")).toBeNull();
    expect(estimate(200,100,"2","-1")).toBeNull();
    expect(estimate(0,0,"")).toBe(0);
    expect(estimate(1000000,0,"20")).toBe(20);
    expect(estimate(500000,100000,"2","5")).toBe(1.5);
  });
});
