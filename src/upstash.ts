import {Redis} from '@upstash/redis'
import type {CounterStore} from './rate-limit'

/**
 * Counter store on Upstash Redis. Separate entry point
 * (`@chrismitsdev/contact-mail/upstash`) so `@upstash/redis` is only needed
 * where it's used. Returns null without credentials (e.g. locally), which
 * turns rate limiting off
 */
export function createUpstashCounterStore(options: {
  url: string | undefined
  token: string | undefined
}): CounterStore | null {
  const {url, token} = options
  if (!url || !token) return null

  const redis = new Redis({url, token, automaticDeserialization: false})
  return {
    async incr(key, ttlSeconds) {
      const [count] = await redis
        .pipeline()
        .incr(key)
        .expire(key, ttlSeconds, 'NX')
        .exec<[number, number]>()
      return Number(count)
    }
  }
}
