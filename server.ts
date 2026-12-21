import express from "express";
import path from "path";
import os from "os";
import crypto from "crypto";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

const app = express();
app.disable("x-powered-by");

const PORT = 3000;
const IS_SERVERLESS = Boolean(process.env.VERCEL);
const IS_PROD = process.env.NODE_ENV === "production" || IS_SERVERLESS;
const ANALYTICS_ADMIN_TOKEN = (process.env.ANALYTICS_ADMIN_TOKEN || "").trim();
const RATE_LIMIT_HMAC_KEY =
  (process.env.RATE_LIMIT_SALT || "").trim() || crypto.randomBytes(32).toString("hex");

if (IS_SERVERLESS || process.env.TRUST_PROXY === "true") {
  app.set("trust proxy", 1);
}

const PROD_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  if (IS_PROD) {
    res.setHeader("Content-Security-Policy", PROD_CSP);
  }
  next();
});

app.use(express.json({ limit: "16kb" }));

function getAppTempDir(): string {
  const dir = path.join(os.tmpdir(), "llm-host-checker");
  try {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    return dir;
  } catch {
    return os.tmpdir();
  }
}

const APP_TEMP_DIR = getAppTempDir();
const TOP_MODELS_CACHE_FILE = path.join(APP_TEMP_DIR, "hf_top_models_cache_v2.json");

// Rate Limiting & Analytics Persistent Store
// On Vercel serverless, process.cwd() is read-only, so persist to a dedicated temp subdir.
// Raw client IPs are NEVER persisted to disk; rate-limit buckets stay in memory keyed by HMAC-SHA256.
const ANALYTICS_FILE = IS_SERVERLESS
  ? path.join(APP_TEMP_DIR, "analytics.json")
  : path.join(process.cwd(), "rate-limit-analytics.json");

const KNOWN_ENDPOINTS = new Set([
  "/api/top-models",
  "/api/analyze-model",
  "/api/analytics",
  "/api/analytics/reset",
  "/api/analytics/export"
]);

function normalizeEndpointBucket(endpoint: string): string {
  const prefixed = endpoint.startsWith("/api") ? endpoint : `/api${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;
  return KNOWN_ENDPOINTS.has(prefixed) ? prefixed : "/api/other";
}

function getClientIp(req: express.Request): string {
  const raw = req.ip || req.socket?.remoteAddress || "127.0.0.1";
  return raw.replace(/^::ffff:/, "");
}

function hashClientIp(ip: string): string {
  return crypto.createHmac("sha256", RATE_LIMIT_HMAC_KEY).update(ip).digest("hex").slice(0, 24);
}

function maskIp(ip: string): string {
  const normalized = (ip || "").trim().replace(/^::ffff:/, "");
  if (!normalized || normalized === "127.0.0.1" || normalized === "::1" || normalized === "local") {
    return "local";
  }
  if (normalized.includes(".")) {
    const parts = normalized.split(".");
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.x.x`;
    }
  }
  if (normalized.includes(":")) {
    const parts = normalized.split(":").filter(Boolean);
    return `${parts.slice(0, 2).join(":") || "ip"}:****`;
  }
  return "masked";
}

function canMutateAnalytics(req: express.Request): boolean {
  if (!ANALYTICS_ADMIN_TOKEN) {
    return !IS_PROD;
  }
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return false;
  }
  const provided = authHeader.slice(7).trim();
  const expectedBuf = Buffer.from(ANALYTICS_ADMIN_TOKEN);
  const providedBuf = Buffer.from(provided);
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

function escapeCsvCell(value: unknown): string {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

interface RequestLog {
  id: string;
  timestamp: number;
  endpoint: string;
  ip: string;
  status: number;
}

interface AnalyticsData {
  totalRequests: number;
  requestsByEndpoint: Record<string, number>;
  requestLogs: RequestLog[];
}

interface RateLimitBucket {
  count: number;
  windowStart: number;
}

let analyticsStore: AnalyticsData = {
  totalRequests: 0,
  requestsByEndpoint: {},
  requestLogs: []
};

// Keep rate-limit buckets strictly in memory keyed by HMAC-hashed IP (never written to disk)
const ipRateLimits: Record<string, RateLimitBucket> = {};
const analyticsReadRateLimits: Record<string, RateLimitBucket> = {};

if (fs.existsSync(ANALYTICS_FILE)) {
  try {
    const raw = fs.readFileSync(ANALYTICS_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    const sanitizedEndpoints: Record<string, number> = {};
    if (parsed && typeof parsed.requestsByEndpoint === "object" && parsed.requestsByEndpoint !== null) {
      for (const [ep, count] of Object.entries(parsed.requestsByEndpoint)) {
        if (typeof count === "number" && Number.isFinite(count) && count >= 0) {
          const bucket = normalizeEndpointBucket(ep);
          sanitizedEndpoints[bucket] = (sanitizedEndpoints[bucket] || 0) + count;
        }
      }
    }
    const sanitizedLogs: RequestLog[] = Array.isArray(parsed?.requestLogs)
      ? parsed.requestLogs.slice(0, 50).map((log: any) => ({
          id: typeof log?.id === "string" ? log.id : crypto.randomUUID(),
          timestamp: typeof log?.timestamp === "number" && Number.isFinite(log.timestamp) ? log.timestamp : Date.now(),
          endpoint: normalizeEndpointBucket(typeof log?.endpoint === "string" ? log.endpoint : "/api/other"),
          ip: maskIp(typeof log?.ip === "string" ? log.ip : ""),
          status: typeof log?.status === "number" && Number.isFinite(log.status) ? log.status : 200
        }))
      : [];
    analyticsStore = {
      totalRequests:
        typeof parsed?.totalRequests === "number" && Number.isFinite(parsed.totalRequests) && parsed.totalRequests >= 0
          ? parsed.totalRequests
          : 0,
      requestsByEndpoint: sanitizedEndpoints,
      requestLogs: sanitizedLogs
    };
  } catch (e) {
    console.warn("Could not read analytics file:", e);
  }
}

async function writeFileAtomicAsync(targetPath: string, content: string): Promise<void> {
  const tempPath = `${targetPath}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  try {
    await fs.promises.writeFile(tempPath, content, "utf-8");
    await fs.promises.rename(tempPath, targetPath);
  } catch (err: any) {
    await fs.promises.unlink(tempPath).catch(() => {});
    if (err && (err.code === "EPERM" || err.code === "EBUSY")) {
      await fs.promises.writeFile(targetPath, content, "utf-8");
      return;
    }
    throw err;
  }
}

let saveAnalyticsTimer: NodeJS.Timeout | null = null;
let analyticsWriteQueue: Promise<void> = Promise.resolve();

function flushAnalyticsNow(): void {
  const snapshot = JSON.stringify(analyticsStore, null, 2);
  analyticsWriteQueue = analyticsWriteQueue
    .then(() => writeFileAtomicAsync(ANALYTICS_FILE, snapshot))
    .catch((e) => {
      console.warn("Could not save analytics file:", e);
    });
}

function scheduleSaveAnalytics(immediate = false): void {
  if (immediate || IS_SERVERLESS) {
    if (saveAnalyticsTimer) {
      clearTimeout(saveAnalyticsTimer);
      saveAnalyticsTimer = null;
    }
    flushAnalyticsNow();
    return;
  }
  if (saveAnalyticsTimer) return;
  saveAnalyticsTimer = setTimeout(() => {
    saveAnalyticsTimer = null;
    flushAnalyticsNow();
  }, 1000);
  saveAnalyticsTimer.unref?.();
}

const RATE_LIMIT_MAX_REQUESTS = 30; // max 30 requests per minute
const ANALYTICS_RATE_LIMIT_MAX = 60; // max 60 analytics reads per minute
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute

function pruneExpiredBuckets(buckets: Record<string, RateLimitBucket>, now: number): void {
  const keys = Object.keys(buckets);
  if (keys.length <= 2000) return;
  for (const key of keys) {
    if (now - buckets[key].windowStart > RATE_LIMIT_WINDOW_MS * 2) {
      delete buckets[key];
    }
  }
}

function consumeRateLimit(
  buckets: Record<string, RateLimitBucket>,
  key: string,
  maxRequests: number,
  now: number
): { allowed: boolean; retryAfterSec: number } {
  pruneExpiredBuckets(buckets, now);
  if (!buckets[key]) {
    buckets[key] = { count: 0, windowStart: now };
  }
  const entry = buckets[key];
  if (now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    entry.count = 0;
    entry.windowStart = now;
  }
  entry.count++;
  if (entry.count > maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - entry.windowStart)) / 1000));
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

app.use("/api", (req, res, next) => {
  const clientIp = getClientIp(req);
  const ipHash = hashClientIp(clientIp);
  res.locals.clientIp = clientIp;

  const now = Date.now();

  // Separate read rate-limit bucket for analytics polling so viewing metrics doesn't consume API quota
  // while still preventing unlimited polling DoS.
  if (req.method === "GET" && req.path === "/analytics") {
    const check = consumeRateLimit(analyticsReadRateLimits, ipHash, ANALYTICS_RATE_LIMIT_MAX, now);
    if (!check.allowed) {
      res.setHeader("Retry-After", check.retryAfterSec.toString());
      return res.status(429).json({
        error: "Rate limit exceeded for analytics polling. Please wait a moment.",
        retryAfterSeconds: check.retryAfterSec
      });
    }
    return next();
  }

  const check = consumeRateLimit(ipRateLimits, ipHash, RATE_LIMIT_MAX_REQUESTS, now);
  if (!check.allowed) {
    analyticsStore.totalRequests++;
    const endpoint = normalizeEndpointBucket(req.path);
    analyticsStore.requestsByEndpoint[endpoint] = (analyticsStore.requestsByEndpoint[endpoint] || 0) + 1;
    analyticsStore.requestLogs.unshift({
      id: crypto.randomUUID(),
      timestamp: now,
      endpoint,
      ip: maskIp(clientIp),
      status: 429
    });
    if (analyticsStore.requestLogs.length > 50) analyticsStore.requestLogs.pop();
    scheduleSaveAnalytics();

    res.setHeader("Retry-After", check.retryAfterSec.toString());
    return res.status(429).json({
      error: "Rate limit exceeded (Max 30 requests per minute). Please wait a moment before sending another request.",
      retryAfterSeconds: check.retryAfterSec
    });
  }

  next();
});

function recordApiUsage(endpoint: string, ip: string, status: number = 200) {
  const now = Date.now();
  const bucket = normalizeEndpointBucket(endpoint);

  analyticsStore.totalRequests++;
  analyticsStore.requestsByEndpoint[bucket] = (analyticsStore.requestsByEndpoint[bucket] || 0) + 1;

  analyticsStore.requestLogs.unshift({
    id: crypto.randomUUID(),
    timestamp: now,
    endpoint: bucket,
    ip: maskIp(ip),
    status
  });

  if (analyticsStore.requestLogs.length > 50) {
    analyticsStore.requestLogs.pop();
  }

  scheduleSaveAnalytics();
}

app.get("/api/analytics", (req, res) => {
  const canViewDetailedLogs = canMutateAnalytics(req);
  res.json({
    totalRequests: analyticsStore.totalRequests,
    requestsByEndpoint: analyticsStore.requestsByEndpoint,
    requestLogs: canViewDetailedLogs
      ? analyticsStore.requestLogs.map((log) => ({
          ...log,
          ip: maskIp(log.ip)
        }))
      : [],
    logsRestricted: !canViewDetailedLogs,
    rateLimitMax: RATE_LIMIT_MAX_REQUESTS,
    rateLimitWindowSeconds: RATE_LIMIT_WINDOW_MS / 1000,
    adminActionsEnabled: !IS_PROD || Boolean(ANALYTICS_ADMIN_TOKEN),
    requiresAdminToken: Boolean(ANALYTICS_ADMIN_TOKEN),
    isEphemeralStorage: IS_SERVERLESS
  });
});

app.post("/api/analytics/reset", (req, res) => {
  if (!canMutateAnalytics(req)) {
    return res.status(403).json({
      error: ANALYTICS_ADMIN_TOKEN
        ? "Invalid or missing admin token for analytics reset."
        : "Analytics reset is disabled in production without ANALYTICS_ADMIN_TOKEN."
    });
  }

  // In-memory ipRateLimits and analyticsReadRateLimits remain intact so resetting metrics never bypasses limits.
  analyticsStore = {
    totalRequests: 0,
    requestsByEndpoint: {},
    requestLogs: []
  };
  scheduleSaveAnalytics(true);
  res.json({ success: true, message: "Analytics reset successfully." });
});

app.get("/api/analytics/export", (req, res) => {
  if (!canMutateAnalytics(req)) {
    return res.status(403).json({
      error: ANALYTICS_ADMIN_TOKEN
        ? "Invalid or missing admin token for CSV export."
        : "Analytics CSV export is disabled in production without ANALYTICS_ADMIN_TOKEN."
    });
  }

  const headers = ["ID", "Timestamp", "ISO_Date", "Endpoint", "Client_IP", "Status"];
  const rows = analyticsStore.requestLogs.map(log => [
    escapeCsvCell(log.id),
    escapeCsvCell(log.timestamp),
    escapeCsvCell(new Date(log.timestamp).toISOString()),
    escapeCsvCell(log.endpoint),
    escapeCsvCell(maskIp(log.ip)),
    escapeCsvCell(log.status)
  ]);

  const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", "attachment; filename=api-audit-logs.csv");
  res.send(csvContent);
});

function parseParameterCountNumber(paramsLabel: string): number {
  const moe = paramsLabel.match(/^(\d+)\s*[xX]\s*(\d+(?:\.\d+)?)\s*[Bb]$/);
  if (moe) {
    return parseFloat((parseInt(moe[1], 10) * parseFloat(moe[2])).toFixed(1));
  }
  const b = paramsLabel.match(/^(\d+(?:\.\d+)?)\s*[Bb]$/);
  if (b) {
    return parseFloat(b[1]);
  }
  const m = paramsLabel.match(/^(\d+(?:\.\d+)?)\s*[Mm]$/);
  if (m) {
    return parseFloat((parseFloat(m[1]) / 1000).toFixed(3));
  }
  return 7.0;
}

// API endpoint to analyze any custom model name via free Hugging Face search + offline heuristics
app.post("/api/analyze-model", async (req, res) => {
  const clientIp = res.locals.clientIp || getClientIp(req);
  const rawModelName = req.body?.modelName;
  if (typeof rawModelName !== "string" || !rawModelName.trim()) {
    return res.status(400).json({ error: "Please enter an AI model name." });
  }
  const modelName = rawModelName.trim();
  if (modelName.length > 150) {
    return res.status(400).json({ error: "Model name is too long (max 150 characters)." });
  }

  // 1. Try free public Hugging Face Hub search first (no API key required)
  try {
    const hfUrl = `https://huggingface.co/api/models?search=${encodeURIComponent(modelName)}&limit=8&sort=downloads&direction=-1`;
    const hfRes = await fetch(hfUrl, {
      headers: { "User-Agent": "LLMHostChecker-AIAgent/1.0" },
      signal: AbortSignal.timeout(5000)
    });

    if (hfRes.ok) {
      const results = await hfRes.json().catch(() => []);
      if (Array.isArray(results)) {
        for (const candidate of results) {
          const parsed = parseHuggingFaceModel(candidate);
          if (parsed) {
            const parameterSize = parseParameterCountNumber(parsed.parameters);
            recordApiUsage("/api/analyze-model", clientIp, 200);
            return res.json({
              name: parsed.name,
              creator: parsed.creator,
              parameterSize,
              quantBits: 4,
              useCase: parsed.useCase,
              explanation: `Matched on Hugging Face (${parsed.id}). ${parsed.description}`,
              popularCommand: parsed.popularCommand,
              source: "huggingface"
            });
          }
        }
      }
    }
  } catch (err) {
    console.warn("Hugging Face model search unavailable, falling back to heuristics:", err);
  }

  // 2. Free offline heuristic parser fallback
  const lower = modelName.toLowerCase();
  let estSize = 7.0;
  const moeMatch = modelName.match(/\b(\d+)\s*[xX]\s*(\d+(?:\.\d+)?)\s*[Bb]\b/);
  const bMatch = modelName.match(/(\d+(?:\.\d+)?)\s*[Bb]\b/);
  const mMatch = modelName.match(/(\d+(?:\.\d+)?)\s*[Mm]\b/);

  if (moeMatch) {
    estSize = parseFloat((parseInt(moeMatch[1], 10) * parseFloat(moeMatch[2])).toFixed(1));
  } else if (bMatch) {
    estSize = parseFloat(bMatch[1]);
  } else if (mMatch) {
    estSize = parseFloat((parseFloat(mMatch[1]) / 1000).toFixed(3));
  } else if (lower.includes("mini") || lower.includes("small")) {
    estSize = 3.0;
  } else if (lower.includes("large") || lower.includes("70")) {
    estSize = 70.0;
  }

  let creator = "Hugging Face";
  if (lower.includes("llama")) creator = "Meta AI";
  else if (lower.includes("gemma")) creator = "Google";
  else if (lower.includes("qwen")) creator = "Alibaba Cloud";
  else if (lower.includes("deepseek")) creator = "DeepSeek";
  else if (lower.includes("phi")) creator = "Microsoft";
  else if (lower.includes("mistral")) creator = "Mistral AI";
  else if (lower.includes("granite")) creator = "IBM";
  else if (lower.includes("nemotron")) creator = "NVIDIA";

  let useCase = "General";
  if (lower.includes("coder") || lower.includes("coding") || lower.includes("code")) {
    useCase = "Coding";
  } else if (lower.includes("r1") || lower.includes("reason") || lower.includes("math")) {
    useCase = "Reasoning";
  } else if (lower.includes("vision") || lower.includes("vlm") || lower.includes("multimodal") || lower.includes("gemma 4") || lower.includes("gemma4")) {
    useCase = "Multimodal";
  } else if (estSize <= 4.0) {
    useCase = "Lightweight";
  }

  const commandSafeName =
    lower
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/^-+/, "")
      .slice(0, 64) || "custom-model";

  recordApiUsage("/api/analyze-model", clientIp, 200);
  res.json({
    name: modelName,
    creator,
    parameterSize: estSize,
    quantBits: 4,
    useCase,
    explanation: `Estimated using local offline compatibility heuristics (no Hugging Face exact match found). Best suited for ${useCase.toLowerCase()} tasks.`,
    popularCommand: `ollama run ${commandSafeName}:${estSize}b`,
    source: "heuristic"
  });
});

// Hardcoded fallback list in case Hugging Face is completely down / rate limited / offline
const FALLBACK_MODELS = [
  {
    id: "gemma_4_26b",
    name: "Google Gemma 4 26B Instruct",
    creator: "Google",
    parameters: "26B",
    type: "Multimodal",
    description: "Google's latest flagship model in the Gemma 4 family. Leverages advanced group-query attention and highly optimized quantization to deliver extremely high-quality agentic workflows, math, and code generation.",
    popularCommand: "ollama run gemma4:26b",
    ollamaName: "gemma4:26b",
    lastUpdated: "2026-06",
    useCase: "Multimodal",
    formats: [
      { quant: "Q4_K_M", name: "4-bit Quantized (Recommended)", fileSizeGb: 14.6, vramRequiredGb: 16.5, ramRequiredGb: 24.0, qualityScore: 94 },
      { quant: "Q8_0", name: "8-bit Quantized (High Quality)", fileSizeGb: 26.0, vramRequiredGb: 28.5, ramRequiredGb: 32.0, qualityScore: 98 }
    ]
  },
  {
    id: "gemma_4_12b",
    name: "Google Gemma 4 12B Instruct",
    creator: "Google",
    parameters: "12B",
    type: "Multimodal",
    description: "An incredibly versatile mid-sized flagship within the Gemma 4 series. Delivering strong reasoning performance that punches far above its weight class while keeping memory usage accessible.",
    popularCommand: "ollama run gemma4:12b",
    ollamaName: "gemma4:12b",
    lastUpdated: "2026-06",
    useCase: "Multimodal",
    formats: [
      { quant: "Q4_K_M", name: "4-bit Quantized (Snappy)", fileSizeGb: 7.4, vramRequiredGb: 9.0, ramRequiredGb: 12.0, qualityScore: 91 },
      { quant: "Q8_0", name: "8-bit Quantized (Ultra Detail)", fileSizeGb: 12.5, vramRequiredGb: 14.5, ramRequiredGb: 16.0, qualityScore: 98 }
    ]
  },
  {
    id: "deepseek_r1_8b",
    name: "DeepSeek-R1 Distill Llama 8B",
    creator: "DeepSeek",
    parameters: "8B",
    type: "Reasoning",
    description: "Extremely popular distillation model trained by DeepSeek on Llama-3 architecture. Employs reasoning tokens to achieve remarkable math, coding, and logical thinking.",
    popularCommand: "ollama run deepseek-r1:8b",
    ollamaName: "deepseek-r1:8b",
    lastUpdated: "2026-06",
    useCase: "Reasoning",
    formats: [
      { quant: "Q4_K_M", name: "4-bit Quantized (Recommended)", fileSizeGb: 4.7, vramRequiredGb: 6.5, ramRequiredGb: 8.0, qualityScore: 92 },
      { quant: "Q8_0", name: "8-bit Quantized (High Quality)", fileSizeGb: 8.5, vramRequiredGb: 10.5, ramRequiredGb: 12.0, qualityScore: 98 }
    ]
  },
  {
    id: "llama_3_1_8b",
    name: "Meta Llama 3.1 8B Instruct",
    creator: "Meta AI",
    parameters: "8B",
    type: "General",
    description: "Meta's highly capable, industry-standard 8-billion parameter model. Incredible multi-turn conversation and strong general knowledge.",
    popularCommand: "ollama run llama3.1",
    ollamaName: "llama3.1:8b",
    lastUpdated: "2026-06",
    useCase: "General",
    formats: [
      { quant: "Q4_K_M", name: "4-bit Quantized (Recommended)", fileSizeGb: 4.7, vramRequiredGb: 6.5, ramRequiredGb: 8.0, qualityScore: 93 },
      { quant: "Q8_0", name: "8-bit Quantized (High Quality)", fileSizeGb: 8.5, vramRequiredGb: 10.5, ramRequiredGb: 12.0, qualityScore: 99 }
    ]
  }
];

const SAFE_HF_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9._-]*\/[A-Za-z0-9][A-Za-z0-9._-]*$/;

function sanitizeHfModelId(id: unknown): string | null {
  if (typeof id !== "string") return null;
  const trimmed = id.trim();
  if (!SAFE_HF_ID_REGEX.test(trimmed) || trimmed.includes("..")) {
    return null;
  }
  return trimmed;
}

// Robust Hugging Face single-model converter
function parseHuggingFaceModel(hfModel: any): any {
  const fullId = sanitizeHfModelId(hfModel?.id);
  if (!fullId) return null;

  const parts = fullId.split("/");
  let rawCreator = hfModel.author || (parts.length > 1 ? parts[0] : "Hugging Face");
  let rawName = parts.length > 1 ? parts[1] : parts[0];

  const creatorMapping: { [key: string]: string } = {
    "meta-llama": "Meta AI",
    "google": "Google",
    "microsoft": "Microsoft",
    "deepseek-ai": "DeepSeek",
    "mistralai": "Mistral AI",
    "qwen": "Alibaba Cloud",
    "allenai": "AllenAI",
    "cohere": "Cohere",
    "databricks": "Databricks",
    "tiiuae": "TII UAE",
    "nvidia": "NVIDIA",
    "stabilityai": "Stability AI",
    "lmstudio-community": "LM Studio",
    "unsloth": "Unsloth",
    "bartowski": "Bartowski"
  };

  const lookupKey = rawCreator.toLowerCase();
  let creator = rawCreator;
  for (const [key, val] of Object.entries(creatorMapping)) {
    if (lookupKey.includes(key)) {
      creator = val;
      break;
    }
  }
  if (creator === rawCreator && rawCreator !== "Hugging Face") {
    creator = rawCreator.split(/[-_]/).map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  }

  // Robust parameter size detection from model ID (avoid mistaking version numbers for params)
  let parameters = "";
  let parameterSizeNum = 0;

  const cleanName = rawName.replace(/[-_]/g, " ");
  const cleanLower = cleanName.toLowerCase();
  const moeMatch = cleanName.match(/\b(\d+)\s*[xX]\s*(\d+(?:\.\d+)?)\s*[Bb]\b/);
  const bMatch = cleanName.match(/(\d+(?:\.\d+)?)\s*[Bb]\b/);
  const mMatch = cleanName.match(/(\d+(?:\.\d+)?)\s*[Mm]\b/);

  if (moeMatch) {
    const experts = parseInt(moeMatch[1], 10);
    const expertSize = parseFloat(moeMatch[2]);
    parameterSizeNum = parseFloat((experts * expertSize).toFixed(1));
    parameters = `${moeMatch[1]}x${expertSize}B`;
  } else if (bMatch) {
    parameterSizeNum = parseFloat(bMatch[1]);
    parameters = `${parameterSizeNum}B`;
  } else if (mMatch) {
    const mSize = parseFloat(mMatch[1]);
    parameterSizeNum = parseFloat((mSize / 1000).toFixed(3));
    parameters = `${mSize}M`;
  } else if (cleanLower.includes("gpt2")) {
    parameterSizeNum = 0.55;
    parameters = "550M";
  } else if (cleanLower.includes("phi 3 mini")) {
    parameterSizeNum = 3.8;
    parameters = "3.8B";
  } else if (cleanLower.includes("gemma 4 e2b") || cleanLower.includes("gemma4 e2b")) {
    parameterSizeNum = 4.6;
    parameters = "4.6B";
  } else {
    // Skip repos with no reliable parameter size rather than guessing from version numbers
    return null;
  }

  if (!Number.isFinite(parameterSizeNum) || parameterSizeNum <= 0) {
    return null;
  }

  // Categories/Use Cases
  let useCase = "General";
  let type = "General";

  const lowerId = fullId.toLowerCase();
  const lowerPipe = (hfModel.pipeline_tag || "").toLowerCase();

  if (lowerId.includes("coder") || lowerId.includes("coding") || lowerId.includes("code")) {
    useCase = "Coding";
    type = "Coding";
  } else if (lowerId.includes("r1") || lowerId.includes("reasoning") || lowerId.includes("math")) {
    useCase = "Reasoning";
    type = "Reasoning";
  } else if (
    lowerPipe.includes("image-text") || 
    lowerPipe.includes("any-to-any") ||
    lowerId.includes("vision") || 
    lowerId.includes("vlm") || 
    lowerId.includes("vl-") ||
    lowerId.includes("vl_") ||
    lowerId.includes("multimodal") ||
    lowerId.includes("gemma-4") ||
    lowerId.includes("gemma4")
  ) {
    useCase = "Multimodal";
    type = "Multimodal";
  } else if (parameterSizeNum <= 4.0) {
    useCase = "Lightweight";
    type = "Lightweight";
  }

  // Format clean display name
  const cleanDisplayName = rawName
    .replace(/[-_]/g, " ")
    .replace(/\b([a-z])/g, (_: string, g: string) => g.toUpperCase());

  // Generate description based on trending score or downloads
  let trendingText = hfModel.trendingScore ? `highly trending with a community velocity score of ${Math.round(hfModel.trendingScore)}` : `actively trending in the open-source community`;
  let downloadsText = hfModel.downloads ? hfModel.downloads.toLocaleString() : "highly";
  let description = `Top dynamic model, ${trendingText}. Perfectly suited for local hardware evaluations with ${downloadsText} weekly downloads.`;
  if (useCase === "Coding") {
    description = `Premium developer model optimized for high-speed coding, code translation, and debugging, ${trendingText}.`;
  } else if (useCase === "Reasoning") {
    description = `Flagship reasoning model with custom chain-of-thought activations for heavy mathematics and logic, ${trendingText}.`;
  } else if (useCase === "Multimodal") {
    description = `Cutting-edge multimodal model capable of advanced visual understanding and deep multi-discipline reasoning, ${trendingText}.`;
  } else if (useCase === "Lightweight") {
    description = `Miniature, ultra-fast model perfect for on-device execution, lighter hardware, or integrated contexts, ${trendingText}.`;
  }

  const knownOllamaFamilies: Array<[RegExp, string]> = [
    [/\bllama[-_\s]?3\.2\b/i, "llama3.2"],
    [/\bllama[-_\s]?3\.1\b/i, "llama3.1"],
    [/\bllama[-_\s]?3\b/i, "llama3"],
    [/\bgemma[-_\s]?4\b/i, "gemma4"],
    [/\bgemma[-_\s]?3\b/i, "gemma3"],
    [/\bgemma[-_\s]?2\b/i, "gemma2"],
    [/\bqwen[-_\s]?2\.5[-_\s]?coder\b/i, "qwen2.5-coder"],
    [/\bqwen[-_\s]?2\.5\b/i, "qwen2.5"],
    [/\bqwen[-_\s]?3\b/i, "qwen3"],
    [/\bdeepseek[-_\s]?r1\b/i, "deepseek-r1"],
    [/\bmistral\b/i, "mistral"],
    [/\bphi[-_\s]?4\b/i, "phi4"],
    [/\bphi[-_\s]?3\b/i, "phi3"]
  ];

  const matchedFamily = knownOllamaFamilies.find(([pattern]) => pattern.test(rawName));
  const ollamaName = matchedFamily
    ? `${matchedFamily[1]}:${parameters.toLowerCase()}`
    : `hf.co/${fullId}`;
  const popularCommand = `ollama run ${ollamaName}`;

  // Formats definition mimicking local specs
  const formats: any[] = [];
  
  const q4File = parseFloat(((parameterSizeNum * 4.5) / 8 + 0.3).toFixed(1));
  formats.push({
    quant: "Q4_K_M",
    name: "4-bit Quantized (Highly Recommended)",
    fileSizeGb: q4File === 0 ? 0.8 : q4File,
    vramRequiredGb: parseFloat((q4File + 1.8).toFixed(1)),
    ramRequiredGb: parseFloat((q4File + 2.5).toFixed(1)),
    qualityScore: 91
  });

  const q8File = parseFloat(((parameterSizeNum * 8.5) / 8 + 0.5).toFixed(1));
  formats.push({
    quant: "Q8_0",
    name: "8-bit Quantized (High Fidelity)",
    fileSizeGb: q8File === 0 ? 1.5 : q8File,
    vramRequiredGb: parseFloat((q8File + 2.0).toFixed(1)),
    ramRequiredGb: parseFloat((q8File + 3.0).toFixed(1)),
    qualityScore: 98
  });

  if (parameterSizeNum <= 10) {
    const fp16File = parseFloat((parameterSizeNum * 2.0).toFixed(1));
    formats.push({
      quant: "FP16",
      name: "16-bit Full Precision (Original)",
      fileSizeGb: fp16File === 0 ? 3.0 : fp16File,
      vramRequiredGb: parseFloat((fp16File + 2.2).toFixed(1)),
      ramRequiredGb: parseFloat((fp16File + 4.0).toFixed(1)),
      qualityScore: 100
    });
  }

  const lastUpdatedRaw = hfModel.lastModified || new Date().toISOString();
  const lastUpdated = lastUpdatedRaw.slice(0, 7);

  return {
    id: fullId,
    name: cleanDisplayName,
    creator,
    parameters,
    type,
    description,
    popularCommand,
    ollamaName,
    formats,
    lastUpdated,
    useCase,
    hfDownloads: hfModel.downloads,
    hfLikes: hfModel.likes,
    hfTrendingScore: hfModel.trendingScore
  };
}

let inFlightTopModelsFetch: Promise<{ source: string; lastUpdated: number; models: any[] }> | null = null;

async function fetchLiveTopModels(): Promise<{ source: string; lastUpdated: number; models: any[] }> {
  console.log("Fetching live top trending text and multimodal models from Hugging Face...");
  const [tgRes, imgRes] = await Promise.all([
    fetch("https://huggingface.co/api/models?limit=100&sort=trendingScore&direction=-1&filter=text-generation", {
      headers: { "User-Agent": "LLMHostChecker-AIAgent/1.0" },
      signal: AbortSignal.timeout(8000)
    }),
    fetch("https://huggingface.co/api/models?limit=100&sort=trendingScore&direction=-1&filter=image-text-to-text", {
      headers: { "User-Agent": "LLMHostChecker-AIAgent/1.0" },
      signal: AbortSignal.timeout(8000)
    })
  ]).catch((err) => {
    throw new Error(`Failed to execute parallel fetch to Hugging Face API: ${err.message}`);
  });

  let combinedList: any[] = [];

  if (tgRes && tgRes.ok) {
    const tgList = await tgRes.json().catch(() => []);
    if (Array.isArray(tgList)) combinedList.push(...tgList);
  } else if (tgRes) {
    console.warn(`Text-generation fetch returned status ${tgRes.status}`);
  }

  if (imgRes && imgRes.ok) {
    const imgList = await imgRes.json().catch(() => []);
    if (Array.isArray(imgList)) combinedList.push(...imgList);
  } else if (imgRes) {
    console.warn(`Image-text-to-text fetch returned status ${imgRes.status}`);
  }

  if (combinedList.length === 0) {
    throw new Error("Hugging Face API queries returned empty results or failed");
  }

  // Deduplicate by ID prioritizing higher trending score or downloads
  const uniqueMap = new Map();
  for (const model of combinedList) {
    if (model && model.id) {
      const existing = uniqueMap.get(model.id);
      const score = model.trendingScore || model.downloads || 0;
      const existingScore = existing ? existing.trendingScore || existing.downloads || 0 : -1;
      if (!existing || score > existingScore) {
        uniqueMap.set(model.id, model);
      }
    }
  }

  const sortedList = Array.from(uniqueMap.values()).sort((a: any, b: any) => {
    const scoreA = a.trendingScore || a.downloads || 0;
    const scoreB = b.trendingScore || b.downloads || 0;
    return scoreB - scoreA;
  });

  // Map models and filter nulls
  const mapped: any[] = sortedList
    .map((m) => parseHuggingFaceModel(m))
    .filter((m) => m !== null && m.formats && m.formats.length > 0);

  // Filter down to the best 50 items (e.g. valid parameter weights etc.)
  const top50 = mapped.slice(0, 50);

  if (top50.length === 0) {
    throw new Error("No Hugging Face models could be successfully parsed");
  }

  const cacheData = {
    lastUpdatedTime: Date.now(),
    models: top50
  };
  try {
    await writeFileAtomicAsync(TOP_MODELS_CACHE_FILE, JSON.stringify(cacheData, null, 2));
  } catch (e) {
    console.warn("Could not write cache file to disk:", e);
  }

  return {
    source: "live",
    lastUpdated: cacheData.lastUpdatedTime,
    models: top50
  };
}

// RESTful endpoint with 7-day disk cache for automatic weekly updates
app.get("/api/top-models", async (req, res) => {
  recordApiUsage("/api/top-models", res.locals.clientIp || getClientIp(req), 200);
  const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

  let useCache = false;
  if (fs.existsSync(TOP_MODELS_CACHE_FILE)) {
    try {
      const stats = fs.statSync(TOP_MODELS_CACHE_FILE);
      const age = Date.now() - stats.mtimeMs;
      if (age < ONE_WEEK_MS) {
        useCache = true;
      }
    } catch (e) {
      console.error("Cache verification error:", e);
    }
  }

  if (useCache) {
    try {
      const cacheRaw = fs.readFileSync(TOP_MODELS_CACHE_FILE, "utf-8");
      const cacheObj = JSON.parse(cacheRaw);
      if (cacheObj && Array.isArray(cacheObj.models) && cacheObj.models.length > 0) {
        const top50 = cacheObj.models.slice(0, 50);
        return res.json({
          source: "cache",
          lastUpdated: cacheObj.lastUpdatedTime,
          models: top50
        });
      }
    } catch (e) {
      console.error("Cache read failed, fallback to live query:", e);
    }
  }

  // Query live HF API with single-flight deduplication
  try {
    if (!inFlightTopModelsFetch) {
      inFlightTopModelsFetch = fetchLiveTopModels().finally(() => {
        inFlightTopModelsFetch = null;
      });
    }
    const payload = await inFlightTopModelsFetch;
    return res.json(payload);
  } catch (error: any) {
    console.error("Hugging Face live fetch error:", error);

    // In case of error (e.g. rate-limit/offline), return existing cache (even if old) OR fallback array!
    if (fs.existsSync(TOP_MODELS_CACHE_FILE)) {
      try {
        const cacheRaw = fs.readFileSync(TOP_MODELS_CACHE_FILE, "utf-8");
        const cacheObj = JSON.parse(cacheRaw);
        const top50 = (cacheObj.models || []).slice(0, 50);
        return res.json({
          source: "fallback-cache-stale",
          lastUpdated: cacheObj.lastUpdatedTime,
          models: top50
        });
      } catch (e) {}
    }

    // Absolute fallback: static highly-optimized base list
    return res.json({
      source: "fallback-static",
      lastUpdated: Date.now(),
      models: FALLBACK_MODELS
    });
  }
});

// JSON error handler for malformed/oversized payloads and unexpected server errors
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err && typeof err === "object") {
    const errObj = err as { type?: string; status?: number; statusCode?: number };
    const status = errObj.status || errObj.statusCode;
    if (errObj.type === "entity.too.large" || status === 413) {
      return res.status(413).json({ error: "Request payload too large (max 16 KB)." });
    }
    if (err instanceof SyntaxError && status === 400) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
  }
  console.error("Unhandled server error:", err);
  return res.status(500).json({ error: "Internal server error." });
});

// Serve Vite in development, static in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
