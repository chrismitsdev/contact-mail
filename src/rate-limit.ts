import {createHmac} from 'node:crypto'

/** The one Redis operation rate limiting needs */
export interface CounterStore {
  /**
   * Increment a counter and return its new value. A new counter expires
   * after ttlSeconds (fixed window); later increments keep that expiry
   */
  incr(key: string, ttlSeconds: number): Promise<number>
}

export type Limit = {name: string; max: number; windowSeconds: number}

const MINUTE = 60
const DAY = 24 * 60 * MINUTE

/** Sent enquiries per IP */
export const SEND_LIMITS: Limit[] = [
  {name: 'ip:10m', max: 3, windowSeconds: 10 * MINUTE},
  {name: 'ip:day', max: 10, windowSeconds: DAY}
]

/** Confirmation emails to the visitor, stricter: they go to whatever address
 * was typed in, so they could be aimed at someone else */
export const CONFIRMATION_LIMITS = {
  perIp: {name: 'confirm:ip:day', max: 3, windowSeconds: DAY},
  perRecipient: {name: 'confirm:to:day', max: 2, windowSeconds: DAY}
} satisfies Record<string, Limit>

/** Keyed hash, so Redis never holds raw IP or email addresses */
export function hashId(value: string, secret: string): string {
  return createHmac('sha256', secret)
    .update(value.trim().toLowerCase())
    .digest('base64url')
    .slice(0, 22)
}

/** In-memory store for tests and local development */
export function createMemoryCounterStore(
  now: () => number = Date.now
): CounterStore {
  const counters = new Map<string, {count: number; expiresAt: number}>()
  return {
    async incr(key, ttlSeconds) {
      const current = counters.get(key)
      const live = current && current.expiresAt > now() ? current : undefined
      const next = {
        count: (live?.count ?? 0) + 1,
        expiresAt: live?.expiresAt ?? now() + ttlSeconds * 1000
      }
      counters.set(key, next)
      return next.count
    }
  }
}
