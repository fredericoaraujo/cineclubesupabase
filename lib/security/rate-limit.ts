import 'server-only';

interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

// Fallback em memória (apenas para desenvolvimento local)
const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (upstashUrl && upstashToken) {
    try {
      const res = await fetch(`${upstashUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${upstashToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', key],
          ['EXPIRE', key, windowSeconds, 'NX'],
          ['TTL', key],
        ]),
      });

      if (res.ok) {
        const data = (await res.json()) as Array<{ result: number }>;
        const count = data[0]?.result ?? 0;
        const ttl = Math.max(data[2]?.result ?? windowSeconds, 1);
        return {
          allowed: count <= limit,
          retryAfterSeconds: ttl,
        };
      }
    } catch {
      // Se o Redis falhar momentaneamente, cai no fallback local
    }
  }

  const now = Date.now();
  const bucket = memoryBuckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    memoryBuckets.set(key, {
      count: 1,
      resetAt: now + windowSeconds * 1000,
    });
    return { allowed: true, retryAfterSeconds: windowSeconds };
  }

  bucket.count += 1;
  const retryAfterSeconds = Math.max(Math.ceil((bucket.resetAt - now) / 1000), 1);

  return {
    allowed: bucket.count <= limit,
    retryAfterSeconds,
  };
}