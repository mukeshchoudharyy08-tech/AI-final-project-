import type { Request, Response, NextFunction } from 'express';

const buckets = new Map<string, number[]>();

export function rateLimit(options: { windowMs: number; max: number; keyPrefix: string; message?: string }) {
  return (req: Request, res: Response, next: NextFunction) => {
    const identity = req.user?.id || req.ip || 'anon';
    const key = `${options.keyPrefix}:${identity}`;
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const hits = (buckets.get(key) || []).filter((ts) => ts > cutoff);

    if (hits.length >= options.max) {
      res.status(429).json({
        error: options.message || 'Too many requests. Please slow down and try again shortly.',
      });
      return;
    }

    hits.push(now);
    buckets.set(key, hits);
    next();
  };
}
