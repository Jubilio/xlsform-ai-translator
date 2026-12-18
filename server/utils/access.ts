import { timingSafeEqual } from "node:crypto";

// Guards the server's own provider keys. Requests that bring a personal key pay for
// themselves and only need the origin check.

export interface AccessRequest {
  origin?: string;
  host?: string;
  accessCode?: string;
  ip: string;
  usesServerKey: boolean;
  characters: number;
}

export type AccessDenial = { status: number; reason: "ORIGIN" | "ACCESS_CODE" | "QUOTA" };

function numberFromEnv(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

function sameText(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function originAllowed(origin: string | undefined, host: string | undefined): boolean {
  // Office task panes call the API from the same origin; non-browser clients send no Origin.
  if (!origin) return true;
  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }
  if (host && originHost === host.toLowerCase()) return true;
  const allowed = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((value) => value.trim().replace(/\/$/, "").toLowerCase())
    .filter(Boolean);
  return allowed.includes(origin.replace(/\/$/, "").toLowerCase());
}

export class ServerKeyBudget {
  private day = "";
  private total = 0;
  private perIp = new Map<string, number>();

  constructor(private readonly now: () => Date = () => new Date()) {}

  private roll(): void {
    const today = this.now().toISOString().slice(0, 10);
    if (today === this.day) return;
    this.day = today;
    this.total = 0;
    this.perIp.clear();
  }

  // Reserves characters before the provider call; returns false when a daily limit would be passed.
  reserve(ip: string, characters: number): boolean {
    this.roll();
    const totalLimit = numberFromEnv("SERVER_DAILY_CHAR_LIMIT", 1_000_000);
    const ipLimit = numberFromEnv("SERVER_DAILY_CHAR_LIMIT_PER_IP", 300_000);
    const used = this.perIp.get(ip) ?? 0;
    if ((totalLimit > 0 && this.total + characters > totalLimit)
      || (ipLimit > 0 && used + characters > ipLimit)) return false;
    this.total += characters;
    this.perIp.set(ip, used + characters);
    return true;
  }
}

export function checkAccess(request: AccessRequest, budget: ServerKeyBudget): AccessDenial | null {
  if (!originAllowed(request.origin, request.host)) return { status: 403, reason: "ORIGIN" };
  if (!request.usesServerKey) return null;
  const code = process.env.SERVER_ACCESS_CODE?.trim();
  if (code && !sameText(request.accessCode?.trim() || "", code)) return { status: 401, reason: "ACCESS_CODE" };
  if (!budget.reserve(request.ip, request.characters)) return { status: 429, reason: "QUOTA" };
  return null;
}
