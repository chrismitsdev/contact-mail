import {Resend} from 'resend'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {createContactMailer, type ResendLike} from './mailer'
import {type CounterStore, createMemoryCounterStore} from './rate-limit'

// Compile-time check: the real client fits what the mailer needs
const _real: ResendLike = new Resend('re_test')

const env = {
  CONTACT_EMAIL_FROM: 'Site <info@example.com>',
  CONTACT_EMAIL_TO: 'owner@example.com',
  CONTACT_EMAIL_CC: 'dev@example.com',
  VERCEL_ENV: 'production'
}

function fakeResend(error: unknown = null) {
  return {
    emails: {
      send: vi.fn(async (_payload: unknown, _options?: unknown) => ({error}))
    },
    batch: {
      send: vi.fn(async (_payload: unknown, _options?: unknown) => ({error}))
    }
  }
}

const enquiry = (ip = '1.2.3.4', message = 'hi') => ({
  ip,
  replyTo: 'visitor@example.com',
  fields: {email: 'visitor@example.com', message},
  content: {text: message}
})

let resend: ReturnType<typeof fakeResend>
let store: CounterStore
beforeEach(() => {
  resend = fakeResend()
  store = createMemoryCounterStore()
})

const mailer = (overrides = {}) =>
  createContactMailer({
    keyPrefix: 'yuppii:',
    subject: 'Contact - Yuppii',
    resend,
    store,
    hashSecret: 'secret',
    env,
    ...overrides
  })

describe('createContactMailer', () => {
  it('sends the owner email with reply-to, cc and an idempotency key', async () => {
    expect(await mailer().send(enquiry())).toEqual({ok: true})
    const [payload, options] = resend.emails.send.mock.calls[0] as unknown as [
      Record<string, unknown>,
      {idempotencyKey: string}
    ]
    expect(payload).toMatchObject({
      from: 'Site <info@example.com>',
      to: ['owner@example.com'],
      cc: ['dev@example.com'],
      replyTo: 'visitor@example.com',
      subject: 'Contact - Yuppii',
      text: 'hi'
    })
    expect(options.idempotencyKey).toMatch(/^yuppii:contact:/)
  })

  it('tags the subject on previews', async () => {
    await mailer({env: {...env, VERCEL_ENV: 'preview'}}).send(enquiry())
    expect(resend.emails.send.mock.calls[0]?.[0]).toMatchObject({
      subject: 'Contact - Yuppii (Preview)'
    })
  })

  it('rate-limits an IP after 3 sends in 10 minutes', async () => {
    const m = mailer()
    for (let i = 0; i < 3; i++) {
      expect(await m.send(enquiry('1.2.3.4', `m${i}`))).toEqual({ok: true})
    }
    expect(await m.send(enquiry('1.2.3.4', 'm4'))).toEqual({
      ok: false,
      reason: 'rate-limited'
    })
    expect(await m.send(enquiry('5.6.7.8'))).toEqual({ok: true})
    expect(resend.emails.send).toHaveBeenCalledTimes(4)
  })

  it('stores hashed IPs under the site prefix and environment', async () => {
    const keys: string[] = []
    await mailer({
      store: {incr: async (key: string) => (keys.push(key), 1)}
    }).send(enquiry('1.2.3.4'))
    expect(keys).toHaveLength(2)
    for (const key of keys) {
      expect(key).toMatch(/^yuppii:contact:production:rateLimit:ip:(10m|day):/)
      expect(key).not.toContain('1.2.3.4')
    }
  })

  it('sends without rate limiting when there is no store', async () => {
    const m = mailer({store: null})
    for (let i = 0; i < 5; i++) {
      expect(await m.send(enquiry('1.2.3.4', `m${i}`))).toEqual({ok: true})
    }
  })

  it('allows the send when Redis fails', async () => {
    const broken = {
      incr: async () => {
        throw new Error('down')
      }
    }
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await mailer({store: broken}).send(enquiry())).toEqual({ok: true})
  })

  it('sends a confirmation in a batch, then skips it past its limit', async () => {
    const m = mailer()
    const withConfirmation = (i: number) => ({
      ...enquiry(`10.0.0.${i}`, `m${i}`),
      confirmation: {subject: 'Thanks', text: 'We got it'}
    })
    await m.send(withConfirmation(1))
    expect(resend.batch.send.mock.calls[0]?.[0]).toMatchObject([
      {to: ['owner@example.com']},
      {
        to: 'visitor@example.com',
        subject: 'Thanks',
        from: 'Site <info@example.com>'
      }
    ])
    // Same recipient from other IPs: 2 confirmations per day
    await m.send(withConfirmation(2))
    expect(await m.send(withConfirmation(3))).toEqual({ok: true})
    expect(resend.batch.send).toHaveBeenCalledTimes(2)
    expect(resend.emails.send).toHaveBeenCalledTimes(1)
  })

  it('reports missing config without sending', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const result = await mailer({env: {VERCEL_ENV: 'production'}}).send(
      enquiry()
    )
    expect(result).toEqual({ok: false, reason: 'config-error'})
    expect(resend.emails.send).not.toHaveBeenCalled()
  })

  it('reports a Resend error and a thrown error as send-error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    resend = fakeResend({message: 'invalid'})
    expect(await mailer().send(enquiry())).toEqual({
      ok: false,
      reason: 'send-error'
    })
    resend = fakeResend()
    resend.emails.send.mockRejectedValueOnce(new Error('network'))
    expect(await mailer().send(enquiry())).toEqual({
      ok: false,
      reason: 'send-error'
    })
  })

  it('rejects a prefix that is not a package name', () => {
    expect(() => mailer({keyPrefix: 'Yuppii'})).toThrow()
  })
})
