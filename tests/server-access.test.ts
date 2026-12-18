import { afterEach, expect, it } from "vitest";
import { checkAccess, originAllowed, ServerKeyBudget } from "../server/utils/access";

const base = { host: "translator.example", ip: "1.1.1.1", usesServerKey: true, characters: 100 };

afterEach(() => {
  delete process.env.SERVER_ACCESS_CODE;
  delete process.env.SERVER_DAILY_CHAR_LIMIT;
  delete process.env.SERVER_DAILY_CHAR_LIMIT_PER_IP;
  delete process.env.ALLOWED_ORIGINS;
});

it("accepts same-origin and origin-less requests and refuses other sites", () => {
  expect(originAllowed(undefined, "translator.example")).toBe(true);
  expect(originAllowed("https://translator.example", "translator.example")).toBe(true);
  expect(originAllowed("https://evil.example", "translator.example")).toBe(false);
  process.env.ALLOWED_ORIGINS = "https://partner.example/";
  expect(originAllowed("https://partner.example", "translator.example")).toBe(true);
  expect(checkAccess({ ...base, origin: "https://evil.example", usesServerKey: false }, new ServerKeyBudget()))
    .toEqual({ status: 403, reason: "ORIGIN" });
});

it("requires the access code only for the server's own keys", () => {
  process.env.SERVER_ACCESS_CODE = "team-code";
  const budget = new ServerKeyBudget();
  expect(checkAccess(base, budget)).toEqual({ status: 401, reason: "ACCESS_CODE" });
  expect(checkAccess({ ...base, accessCode: "wrong" }, budget)).toEqual({ status: 401, reason: "ACCESS_CODE" });
  expect(checkAccess({ ...base, accessCode: "team-code" }, budget)).toBeNull();
  expect(checkAccess({ ...base, usesServerKey: false }, budget)).toBeNull();
});

it("enforces daily character limits per IP and in total, and resets the next day", () => {
  process.env.SERVER_DAILY_CHAR_LIMIT = "250";
  process.env.SERVER_DAILY_CHAR_LIMIT_PER_IP = "150";
  let now = new Date("2026-12-18T10:00:00Z");
  const budget = new ServerKeyBudget(() => now);
  expect(checkAccess(base, budget)).toBeNull();
  expect(checkAccess(base, budget)).toEqual({ status: 429, reason: "QUOTA" });
  expect(checkAccess({ ...base, ip: "2.2.2.2" }, budget)).toBeNull();
  expect(checkAccess({ ...base, ip: "3.3.3.3" }, budget)).toEqual({ status: 429, reason: "QUOTA" });
  now = new Date("2026-12-19T00:00:01Z");
  expect(checkAccess(base, budget)).toBeNull();
});

it("treats a limit of 0 as no limit", () => {
  process.env.SERVER_DAILY_CHAR_LIMIT = "0";
  process.env.SERVER_DAILY_CHAR_LIMIT_PER_IP = "0";
  expect(checkAccess({ ...base, characters: 10_000_000 }, new ServerKeyBudget())).toBeNull();
});
