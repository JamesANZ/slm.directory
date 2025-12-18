import { Redis } from "@upstash/redis";

// Initialize Redis client - uses UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN from environment
// If these are not set, Redis.fromEnv() will throw, so we handle that gracefully
let redis: Redis | null = null;

try {
  if (
    process.env.UPSTASH_REDIS_REST_URL &&
    process.env.UPSTASH_REDIS_REST_TOKEN
  ) {
    redis = Redis.fromEnv();
  }
} catch (error) {
  console.warn("Redis not configured, caching will be disabled:", error);
}

// Cache keys
const CACHE_KEYS = {
  MODELS_APPROVED: "models:approved",
  JOBS_APPROVED: "jobs:approved",
} as const;

// Default TTL: 15 minutes (900 seconds)
const DEFAULT_TTL = 900;

/**
 * Get cached data by key
 * @param key Cache key
 * @returns Cached data or null if not found or Redis unavailable
 */
export async function get<T = any>(key: string): Promise<T | null> {
  if (!redis) {
    return null;
  }

  try {
    const data = await redis.get(key);
    if (data === null) {
      return null;
    }
    // Parse JSON string back to object
    if (typeof data === "string") {
      return JSON.parse(data) as T;
    }
    return data as T;
  } catch (error) {
    console.error("Redis get error:", error);
    return null;
  }
}

/**
 * Set cached data with optional TTL
 * @param key Cache key
 * @param value Data to cache (will be JSON stringified)
 * @param ttl Time to live in seconds (default: 15 minutes)
 */
export async function set(
  key: string,
  value: any,
  ttl: number = DEFAULT_TTL,
): Promise<boolean> {
  if (!redis) {
    return false;
  }

  try {
    // Upstash Redis set with expiration option
    await redis.set(key, JSON.stringify(value), { ex: ttl });
    return true;
  } catch (error) {
    console.error("Redis set error:", error);
    return false;
  }
}

/**
 * Delete cache entry
 * @param key Cache key
 */
export async function del(key: string): Promise<boolean> {
  if (!redis) {
    return false;
  }

  try {
    await redis.del(key);
    return true;
  } catch (error) {
    console.error("Redis del error:", error);
    return false;
  }
}

/**
 * Invalidate models cache
 */
export async function invalidateModelsCache(): Promise<void> {
  await del(CACHE_KEYS.MODELS_APPROVED);
}

/**
 * Invalidate jobs cache
 */
export async function invalidateJobsCache(): Promise<void> {
  await del(CACHE_KEYS.JOBS_APPROVED);
}

// Export cache keys for use in other modules if needed
export { CACHE_KEYS };

