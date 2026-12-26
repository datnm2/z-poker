import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { GoogleGenerativeAI, ResponseSchema } from "@google/generative-ai";

export interface GenerateOptions {
  model?: string;
  systemInstruction?: string;
  // Sampling params. Left undefined => Gemini model defaults (~temp 1.0).
  temperature?: number;
  topP?: number;
  topK?: number;
  // Try this slower, higher-quality model once (key1, no retries, own timeout)
  // before the regular fast chain.
  premiumModel?: { model: string; timeoutMs: number };
}

export const PREMIUM_RECAP_MODEL = { model: "gemini-4-hydrogen", timeoutMs: 150_000 };

export interface GenerateJsonOptions<T> extends GenerateOptions {
  schema: ResponseSchema;
}

export interface GenerateJsonResult<T> {
  data: T;
  model: string; // model that actually produced the response (may be a fallback)
}

interface KeyClient {
  label: string; // "key1" | "key2" — used in logs to trace which key was used
  client: GoogleGenerativeAI;
}

// One step in the fallback chain: which key + which model to try.
interface Attempt {
  key: KeyClient;
  model: string;
  isFallback: boolean; // true if not the very first (primary key + primary model)
  timeoutMs: number;
  retries: number;
}

const DEFAULT_TIMEOUT_MS = 60_000;

@Injectable()
export class AiService implements OnModuleInit {
  private readonly logger = new Logger(AiService.name);
  private keys: KeyClient[] = [];
  private defaultModel = "gemini-3-flash-preview";
  private fallbackModels: string[] = [];

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const key1 = this.config.getOrThrow<string>("GEMINI_API_KEY");
    this.keys.push({ label: "key1", client: new GoogleGenerativeAI(key1) });

    const key2 = this.config.get<string>("GEMINI_API_KEY_2");
    if (key2) {
      this.keys.push({ label: "key2", client: new GoogleGenerativeAI(key2) });
    }
    this.logger.log(`AiService initialized with ${this.keys.length} Gemini key(s)`);
  }

  getDefaultModel(): string {
    return this.defaultModel;
  }

  // Only include sampling keys the caller actually set, so unset params keep
  // the Gemini model defaults.
  private samplingConfig(opts?: GenerateOptions): {
    temperature?: number;
    topP?: number;
    topK?: number;
  } {
    const cfg: { temperature?: number; topP?: number; topK?: number } = {};
    if (opts?.temperature != null) cfg.temperature = opts.temperature;
    if (opts?.topP != null) cfg.topP = opts.topP;
    if (opts?.topK != null) cfg.topK = opts.topK;
    return cfg;
  }

  /**
   * Builds the ordered fallback chain:
   *   1. key1 + requested/default model
   *   2. key1 + each fallback model   (only when caller didn't pin a model)
   *   3. same model order for key2 (if key2 exists)
   * Stops at step 1 if the caller pinned an explicit model — but still tries
   * other keys, since quota is per-key.
   */
  private buildChain(requestedModel?: string, premium?: GenerateOptions["premiumModel"]): Attempt[] {
    const primaryModel = requestedModel ?? this.defaultModel;
    const models = requestedModel
      ? [requestedModel]
      : [this.defaultModel, ...this.fallbackModels];

    const chain: Attempt[] = [];
    if (premium && !requestedModel) {
      chain.push({
        key: this.keys[0],
        model: premium.model,
        isFallback: false,
        timeoutMs: premium.timeoutMs,
        retries: 1,
      });
    }
    for (const key of this.keys) {
      for (const model of models) {
        chain.push({
          key,
          model,
          isFallback:
            chain.length > 0 || !(key.label === this.keys[0].label && model === primaryModel),
          timeoutMs: DEFAULT_TIMEOUT_MS,
          retries: 3,
        });
      }
    }
    return chain;
  }

  async generateText(prompt: string, opts?: GenerateOptions): Promise<string> {
    const { out } = await this.runChain(
      "generateText",
      opts,
      (attempt) =>
        attempt.key.client
          .getGenerativeModel(
            {
              model: attempt.model,
              systemInstruction: opts?.systemInstruction,
              generationConfig: this.samplingConfig(opts),
            },
            { timeout: attempt.timeoutMs },
          )
          .generateContent(prompt),
      (res) => res.response.text(),
    );
    return out;
  }

  async generateJson<T>(
    prompt: string,
    opts: GenerateJsonOptions<T>,
  ): Promise<GenerateJsonResult<T>> {
    const { out, model } = await this.runChain(
      "generateJson",
      opts,
      (attempt) =>
        attempt.key.client
          .getGenerativeModel(
            {
              model: attempt.model,
              systemInstruction: opts.systemInstruction,
              generationConfig: {
                responseMimeType: "application/json",
                responseSchema: opts.schema,
                ...this.samplingConfig(opts),
              },
            },
            { timeout: attempt.timeoutMs },
          )
          .generateContent(prompt),
      (res) => JSON.parse(res.response.text()) as T,
    );
    return { data: out, model };
  }

  // Walks the fallback chain. Each attempt gets per-call retries (withRetry)
  // for transient errors; when an attempt is exhausted we move to the next
  // (key, model) combo as long as the error is fallback-worthy (5xx or 429).
  private async runChain<R, Out>(
    op: string,
    opts: GenerateOptions | undefined,
    run: (attempt: Attempt) => Promise<R>,
    extract: (res: R) => Out,
  ): Promise<{ out: Out; model: string }> {
    const chain = this.buildChain(opts?.model, opts?.premiumModel);
    const premiumCount = opts?.premiumModel && !opts?.model ? 1 : 0;
    let lastErr: unknown;

    for (let i = 0; i < chain.length; i++) {
      const attempt = chain[i];
      const tag = `[key=${attempt.key.label} model=${attempt.model}]${attempt.isFallback ? " (fallback)" : ""}`;
      try {
        const started = Date.now();
        const res = await this.withRetry(() => run(attempt), attempt.retries);
        const out = extract(res);
        this.logger.log(`Gemini ${op} OK ${tag} in ${Date.now() - started}ms`);
        return { out, model: attempt.model };
      } catch (err) {
        lastErr = err;
        const isLast = i === chain.length - 1;
        if ((i < premiumCount || this.shouldFallback(err)) && !isLast) {
          this.logger.warn(`Gemini ${op} failed ${tag}, trying next: ${(err as Error).message}`);
          continue;
        }
        this.logger.error(`Gemini ${op} FAILED ${tag}: ${(err as Error).message}`);
        throw err;
      }
    }
    throw lastErr;
  }

  // Gemini preview models return 503 ("high demand") fairly often; the server
  // usually recovers within seconds. 429 and 5xx are also worth retrying.
  private async withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
    let lastErr: unknown;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (err) {
        lastErr = err;
        if (!this.isRetryable(err) || attempt === maxAttempts - 1) throw err;
        const base = 1000 * 2 ** attempt;
        const delay = base * (0.7 + Math.random() * 0.6);
        this.logger.warn(
          `AI call failed (attempt ${attempt + 1}/${maxAttempts}), retrying in ${Math.round(delay)}ms: ${(err as Error).message}`,
        );
        await new Promise((r) => setTimeout(r, delay));
      }
    }
    throw lastErr;
  }

  private isRetryable(err: unknown): boolean {
    const msg = (err as Error)?.message ?? "";
    return (
      /\b(429|500|502|503|504)\b/.test(msg) ||
      /high demand|overloaded|unavailable/i.test(msg) ||
      this.isNetworkError(msg)
    );
  }

  // Worth moving to the next (key, model) in the chain: server errors, quota
  // (429), or a transient network failure (the current key's endpoint is
  // unreachable — another key/model may resolve fine).
  private shouldFallback(err: unknown): boolean {
    const msg = (err as Error)?.message ?? "";
    return (
      /\b(429|500|502|503|504)\b/.test(msg) ||
      /high demand|overloaded|unavailable|quota|exhausted/i.test(msg) ||
      this.isNetworkError(msg)
    );
  }

  // undici/node network failures: connection reset, timeout, DNS, or the
  // generic "fetch failed" wrapper Gemini's SDK surfaces for all of these.
  private isNetworkError(msg: string): boolean {
    return /fetch failed|ECONNRESET|ETIMEDOUT|ECONNREFUSED|EAI_AGAIN|ENOTFOUND|socket hang up|network|abort|timed? ?out/i.test(
      msg,
    );
  }
}
