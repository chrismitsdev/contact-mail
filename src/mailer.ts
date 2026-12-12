import {createHash} from 'node:crypto'
import type {
  CreateBatchRequestOptions,
  CreateEmailOptions,
  CreateEmailRequestOptions
} from 'resend'
import {contactAddresses, environment, subjectTag} from './env'
import {
  CONFIRMATION_LIMITS,
  type CounterStore,
  hashId,
  type Limit,
  SEND_LIMITS
} from './rate-limit'

/** The parts of the Resend client the mailer uses */
export type ResendLike = {
  emails: {
    send(
      payload: CreateEmailOptions,
      options?: CreateEmailRequestOptions
    ): Promise<{error: unknown}>
  }
  batch: {
    send(
      payload: CreateEmailOptions[],
      options?: CreateBatchRequestOptions
    ): Promise<{error: unknown}>
  }
}

/** Email body: a React Email element and/or HTML, plus plain text */
export type EmailContent = {
  react?: CreateEmailOptions['react']
  html?: string
  text?: string
}

export type ContactMailerOptions = {
  /**
   * Redis key prefix: the site's package.json name plus ':' (e.g.
   * 'yuppii:'). Keys become `<prefix>contact:<environment>:…`
   */
  keyPrefix: string
  /** Owner email subject; '(Preview)' / '(Dev mode)' is added off production */
  subject: string
  resend: ResendLike
  /**
   * Rate-limit counters. null or omitted turns rate limiting off (e.g.
   * locally, where there's no Redis connection)
   */
  store?: CounterStore | null
  /** Secret for hashing IPs and emails in keys; required with a store */
  hashSecret?: string
  /** Defaults to process.env (CONTACT_EMAIL_*, VERCEL_ENV) */
  env?: Record<string, string | undefined>
}

export type SendEnquiry = {
  /** Visitor's IP, for rate limiting (see clientIp) */
  ip: string
  /** Visitor's email: the owner's replies go to it */
  replyTo: string
  /** The submitted fields, to recognise a double submission */
  fields: Record<string, string>
  content: EmailContent
  /**
   * Optional confirmation to the visitor. Skipped (the enquiry still goes
   * out) when its own, stricter limits are reached
   */
  confirmation?: {subject: string} & EmailContent
}

export type SendResult =
  | {ok: true}
  | {ok: false; reason: 'rate-limited' | 'config-error' | 'send-error'}

const LOG = '[contact-mail]'

export function createContactMailer(options: ContactMailerOptions) {
  const {keyPrefix, resend, env = process.env} = options
  const store = options.store ?? null
  const runtime = environment(env)

  if (!/^[a-z0-9-]+:$/.test(keyPrefix)) {
    throw new Error(`${LOG} keyPrefix must look like 'site-name:'`)
  }
  if (store && !options.hashSecret) {
    throw new Error(`${LOG} hashSecret is required with a store`)
  }

  const key = (limit: Limit, id: string) =>
    `${keyPrefix}contact:${runtime}:rateLimit:${limit.name}:${id}`

  /** Counts a hit on every limit; true while all are within. If Redis
   * fails, logs and allows: an outage must not block real enquiries */
  async function allowed(limits: Limit[], value: string): Promise<boolean> {
    if (!store || !options.hashSecret) return true
    const id = hashId(value, options.hashSecret)
    try {
      const counts = await Promise.all(
        limits.map((limit) => store.incr(key(limit, id), limit.windowSeconds))
      )
      return counts.every((count, i) => count <= (limits[i]?.max ?? 0))
    } catch (error) {
      console.error(`${LOG} rate limit check failed, allowing:`, error)
      return true
    }
  }

  async function send(enquiry: SendEnquiry): Promise<SendResult> {
    const addresses = contactAddresses(env)
    if (!addresses) {
      console.error(`${LOG} CONTACT_EMAIL_FROM or CONTACT_EMAIL_TO is not set`)
      return {ok: false, reason: 'config-error'}
    }

    if (!(await allowed(SEND_LIMITS, enquiry.ip))) {
      return {ok: false, reason: 'rate-limited'}
    }

    const owner = {
      from: addresses.from,
      to: addresses.to,
      cc: addresses.cc,
      replyTo: enquiry.replyTo,
      subject: `${options.subject}${subjectTag(runtime)}`,
      ...enquiry.content
    } as CreateEmailOptions

    const confirmation =
      enquiry.confirmation &&
      (await allowed([CONFIRMATION_LIMITS.perIp], enquiry.ip)) &&
      (await allowed([CONFIRMATION_LIMITS.perRecipient], enquiry.replyTo))
        ? ({
            from: addresses.from,
            to: enquiry.replyTo,
            ...enquiry.confirmation
          } as CreateEmailOptions)
        : null

    // Same fields again (double click, resubmit) → Resend sends it once
    const idempotencyKey = `${keyPrefix}contact:${createHash('sha256')
      .update(JSON.stringify(Object.entries(enquiry.fields).sort()))
      .digest('base64url')}`

    try {
      const {error} = confirmation
        ? await resend.batch.send([owner, confirmation], {idempotencyKey})
        : await resend.emails.send(owner, {idempotencyKey})
      if (error) {
        console.error(`${LOG} Resend error:`, error)
        return {ok: false, reason: 'send-error'}
      }
      return {ok: true}
    } catch (error) {
      console.error(`${LOG} send failed:`, error)
      return {ok: false, reason: 'send-error'}
    }
  }

  return {send}
}
