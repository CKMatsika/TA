import type { RateLimitConfig } from "./types.js";

interface BucketState {
  tokens: number;
  lastRefill: number;
}

interface RequestCount {
  count: number;
  date: string;
}

export class RateLimiter {
  private tokenBuckets = new Map<string, BucketState>();
  private requestCounts = new Map<string, RequestCount>();

  constructor(private configs: Record<string, RateLimitConfig>) {}

  private getConfigKey(provider: string): string {
    return this.configs[provider] ? provider : "openai";
  }

  async checkRateLimit(provider: string): Promise<void> {
    const config = this.configs[this.getConfigKey(provider)];
    const now = Date.now();
    const today = new Date().toISOString().slice(0, 10);

    const dayKey = `${provider}:day`;
    const minuteKey = `${provider}:minute`;

    const dayCount = this.requestCounts.get(dayKey);
    if (dayCount && dayCount.date === today && dayCount.count >= config.requestsPerDay) {
      throw Object.assign(new Error(`Daily rate limit exceeded for ${provider}`), {
        code: "RATE_LIMITED",
        provider,
        retryable: true,
      });
    }

    const bucket = this.tokenBuckets.get(minuteKey) ?? {
      tokens: config.requestsPerMinute,
      lastRefill: now,
    };

    const elapsed = now - bucket.lastRefill;
    const refill = (elapsed / 60000) * config.requestsPerMinute;
    bucket.tokens = Math.min(config.requestsPerMinute, bucket.tokens + refill);
    bucket.lastRefill = now;

    if (bucket.tokens < 1) {
      throw Object.assign(
        new Error(`Minute rate limit exceeded for ${provider}. Try again shortly.`),
        { code: "RATE_LIMITED", provider, retryable: true }
      );
    }

    bucket.tokens -= 1;
    this.tokenBuckets.set(minuteKey, bucket);

    if (dayCount && dayCount.date === today) {
      dayCount.count += 1;
    } else {
      this.requestCounts.set(dayKey, { count: 1, date: today });
    }
  }
}

export const defaultRateLimiter = new RateLimiter({
  deepseek: { requestsPerMinute: 30, requestsPerDay: 5000, tokensPerMinute: 100000 },
  openai: { requestsPerMinute: 60, requestsPerDay: 10000, tokensPerMinute: 200000 },
  gemini: { requestsPerMinute: 60, requestsPerDay: 10000, tokensPerMinute: 200000 },
  anthropic: { requestsPerMinute: 50, requestsPerDay: 5000, tokensPerMinute: 150000 },
  groq: { requestsPerMinute: 30, requestsPerDay: 3000, tokensPerMinute: 50000 },
  mock: { requestsPerMinute: 1000, requestsPerDay: 100000, tokensPerMinute: 999999 },
});
