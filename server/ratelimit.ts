type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/** Small fixed-window limiter for authentication and coupon endpoints. */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
  message = "Too many attempts. Please wait a moment and try again.",
) {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    throw new RateLimitError(message);
  }
}

export class RateLimitError extends Error {
  status = 429;
  constructor(message: string) {
    super(message);
  }
}

// Keep the map from growing without bound on a long-running process.
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt < now) buckets.delete(key);
  }
}, 60_000).unref?.();
