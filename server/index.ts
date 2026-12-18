import "dotenv/config";
import { ProviderHttpError } from "./utils/http.js";
import { providerFailure } from "./utils/provider-error.js";
import path from "node:path";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { checkAccess, ServerKeyBudget } from "./utils/access.js";
import { configuredProviders, isProviderName, providerCatalog, PROVIDERS, resolveProvider, selectedProviderName } from "./providers/index.js";
import type { ProviderInput } from "./types.js";

const app = express();
const port = Number(process.env.PORT || 3001);
const maxBatchItems = Number(process.env.MAX_BATCH_ITEMS || 40);
const maxTextLength = Number(process.env.MAX_TEXT_LENGTH || 5000);
const maxBatchCharacters = Number(process.env.MAX_BATCH_CHARACTERS || 5000);

type UserCredentials = { apiKey?: string; region?: string };
const serverKeyBudget = new ServerKeyBudget();

app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: false, contentSecurityPolicy: false }));
app.use(express.json({ limit: "1mb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: "draft-8", legacyHeaders: false }));

app.get("/api/health", (_request, response) => {
  response.json({ ok: true, service: "xlsform-ai-translator", environment: process.env.NODE_ENV || "development" });
});

app.get("/api/providers", (_request, response) => {
  response.json({ defaultProvider: process.env.TRANSLATION_PROVIDER || "mock", configured: configuredProviders(), providers: providerCatalog() });
});

function cleanCredentials(value: unknown): UserCredentials {
  if (!value || typeof value !== "object") return {};
  const raw = value as Record<string, unknown>;
  const apiKey = typeof raw.apiKey === "string" ? raw.apiKey.trim() : "";
  const region = typeof raw.region === "string" ? raw.region.trim() : "";
  if (apiKey.length > 500 || region.length > 100) throw new Error("Credenciais inválidas.");
  return { apiKey: apiKey || undefined, region: region || undefined };
}

app.post("/api/translate", async (request, response) => {
  const body = request.body as Partial<ProviderInput> & { personalOnly?: boolean; provider?: string; userCredentials?: unknown };
  const selectedProvider = selectedProviderName(body.provider || "auto");
  let usingUserCredentials = false;

  try {
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return response.status(400).json({ error: "A lista items é obrigatória.", code: "INVALID_REQUEST" });
    }
    if (body.items.length > maxBatchItems) {
      return response.status(400).json({ error: `Máximo de ${maxBatchItems} textos por pedido.`, code: "INVALID_REQUEST" });
    }
    if (!body.sourceLanguage || !body.targetLanguage || !body.sourceCode || !body.targetCode) {
      return response.status(400).json({ error: "Os idiomas de origem e destino são obrigatórios.", code: "INVALID_REQUEST" });
    }

    const ids = new Set<string>();
    let batchCharacters = 0;
    for (const item of body.items) {
      if (!item || typeof item.id !== "string" || typeof item.text !== "string") {
        return response.status(400).json({ error: "Cada item deve conter id e text.", code: "INVALID_REQUEST" });
      }
      if (ids.has(item.id)) return response.status(400).json({ error: `ID duplicado: ${item.id}`, code: "INVALID_REQUEST" });
      ids.add(item.id);
      batchCharacters += item.text.length;
      if (item.text.length > maxTextLength) {
        return response.status(400).json({ error: `O texto ${item.id} excede ${maxTextLength} caracteres.`, code: "INVALID_REQUEST" });
      }
    }
    if (batchCharacters > maxBatchCharacters) {
      return response.status(400).json({
        error: `O pedido excede ${maxBatchCharacters} caracteres no total.`,
        code: "INVALID_REQUEST"
      });
    }

    const credentials = cleanCredentials(body.userCredentials);
    usingUserCredentials = Boolean(credentials.apiKey);
    if (body.personalOnly && (!isProviderName(selectedProvider) || !PROVIDERS[selectedProvider].acceptsUserKey
      || body.provider !== selectedProvider || !usingUserCredentials)) {
      return response.status(400).json({ code: "INVALID_REQUEST", reason: "AUTH", provider: selectedProvider });
    }
    if (selectedProvider === "microsoft" && usingUserCredentials && !credentials.region) {
      return response.status(400).json({ error: "A região do Microsoft Translator é obrigatória.", code: "MISSING_REGION" });
    }

    const denial = checkAccess({
      origin: request.get("origin"),
      host: request.get("host"),
      accessCode: request.get("x-access-code"),
      ip: request.ip || "unknown",
      usesServerKey: !usingUserCredentials && selectedProvider !== "mock",
      characters: batchCharacters
    }, serverKeyBudget);
    if (denial) {
      return response.status(denial.status).json({
        code: "ACCESS_DENIED",
        reason: denial.reason,
        provider: selectedProvider,
        allowUserKey: denial.reason !== "ORIGIN" && isProviderName(selectedProvider) && PROVIDERS[selectedProvider].acceptsUserKey
      });
    }

    const provider = resolveProvider(body.provider || "auto", credentials);
    const output = await provider.translate({
      sourceLanguage: body.sourceLanguage,
      sourceCode: body.sourceCode,
      targetLanguage: body.targetLanguage,
      targetCode: body.targetCode,
      localeStyle: body.localeStyle || "Tradução profissional neutra",
      glossary: body.glossary || {},
      items: body.items
    });

    const returnedIds = new Set(output.translations.map((item) => item.id));
    const missingIds = body.items.filter((item) => !returnedIds.has(item.id)).map((item) => item.id);
    if (missingIds.length > 0) throw new Error(`O provedor não devolveu: ${missingIds.join(", ")}`);
    return response.json({ ...output, credentialSource: usingUserCredentials ? "user" : "server" });
  } catch (error) {
    const reason = providerFailure(error);
    // Metadata only: never log provider messages, keys or the user's text.
    const upstream = error instanceof ProviderHttpError ? ` ${error.status} ${error.code} ${error.quotaIds.join(",")}`.trimEnd() : "";
    console.error("[translate]", reason, selectedProvider + upstream);
    return response.status(502).json({
      error: usingUserCredentials
        ? "A tradução falhou com a chave fornecida. Confirme a chave, créditos, região e permissões do provedor."
        : "O provedor configurado no servidor não conseguiu concluir a tradução.",
      reason,
      upstreamStatus: error instanceof ProviderHttpError ? error.status : undefined,
      code: usingUserCredentials ? "USER_CREDENTIALS_FAILED" : "SERVER_PROVIDER_FAILED",
      provider: selectedProvider,
      allowUserKey: !usingUserCredentials && isProviderName(selectedProvider) && PROVIDERS[selectedProvider].acceptsUserKey
    });
  }
});

const distPath = path.resolve(process.cwd(), "dist");
app.use(express.static(distPath, {
  extensions: ["html"],
  maxAge: process.env.NODE_ENV === "production" ? "1h" : 0,
  setHeaders: (response, filePath) => {
    if (filePath.endsWith(".html")) {
      response.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      response.setHeader("Pragma", "no-cache");
    } else if (/\.[a-f0-9]{8}\.js$/i.test(filePath)) {
      response.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    }
  }
}));

function sendTaskpane(response: express.Response): void {
  response.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  response.setHeader("Pragma", "no-cache");
  response.sendFile(path.join(distPath, "taskpane.html"));
}

app.get("/", (_request, response) => sendTaskpane(response));
app.get("/taskpane.html", (_request, response) => sendTaskpane(response));
app.use((_request, response) => response.status(404).json({ error: "Recurso não encontrado." }));

app.listen(port, "0.0.0.0", () => {
  console.log(`XLSForm AI Translator backend: http://0.0.0.0:${port}`);
  console.log(`Provider default: ${process.env.TRANSLATION_PROVIDER || "mock"}`);
});
