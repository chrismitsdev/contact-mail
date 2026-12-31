# contact-mail

Contact form sending shared by the chrismitsdev sites (yuppii,
christmas-lighthouse, mocca-living, magnus-bnb): Resend, bot and spam checks,
and per-IP rate limiting on the shared Upstash Redis.

Each site keeps its own form, Valibot schema, translations and React Email
templates. This package does what should behave the same everywhere.

## Install

TypeScript source, no build step. Install from git, pinned to a tag:

```json
"@chrismitsdev/contact-mail": "github:chrismitsdev/contact-mail#v1.3.0",
"@upstash/redis": "^1.41.1",
"resend": "^6.43.0"
```

`resend` and `@upstash/redis` are peer dependencies, so the site's Renovate
keeps them current (`react` too, for `ContactHoneypot`). In `next.config.ts`:

```ts
transpilePackages: ['@chrismitsdev/contact-mail']
```

Outside Next.js the mailer needs a server-side runtime that compiles
TypeScript from `node_modules` (e.g. a Vercel Function or a Hono server); it
holds the Resend and Redis secrets, so it never runs in the browser. Off
Vercel there's no `VERCEL_ENV`, so pass `env` to set the environment.

## Environment variables

| Variable                          | Notes                                                   |
| --------------------------------- | ------------------------------------------------------- |
| `RESEND_API_KEY`                  | Resend API key                                          |
| `CONTACT_EMAIL_FROM`              | Sender, on a domain verified in Resend                  |
| `CONTACT_EMAIL_TO`                | Recipient(s), comma-separated                           |
| `CONTACT_EMAIL_CC`                | Optional, comma-separated                               |
| `CONTACT_REDIS_KV_REST_API_URL`   | `shared-redis`; Production and Preview only (Sensitive) |
| `CONTACT_REDIS_KV_REST_API_TOKEN` | Also the secret for hashing IPs and emails              |

`VERCEL_ENV` (set by Vercel) decides the environment: subjects get
`(Preview)` / `(Dev mode)` off production, and rate-limit keys are separate
per environment. Without the Redis variables (locally) rate limiting is off.

## Usage

```ts
// src/lib/contact-mailer.ts
import {createContactMailer} from '@chrismitsdev/contact-mail'
import {createUpstashCounterStore} from '@chrismitsdev/contact-mail/upstash'
import {Resend} from 'resend'

/** Must equal package.json's name plus ':' (see the test below) */
export const CONTACT_KEY_PREFIX = 'yuppii:'

export const contactMailer = createContactMailer({
  keyPrefix: CONTACT_KEY_PREFIX,
  subject: 'Φόρμα επικοινωνίας - Yuppii Luna Park',
  resend: new Resend(process.env.RESEND_API_KEY),
  store: createUpstashCounterStore({
    url: process.env.CONTACT_REDIS_KV_REST_API_URL,
    token: process.env.CONTACT_REDIS_KV_REST_API_TOKEN
  }),
  hashSecret: process.env.CONTACT_REDIS_KV_REST_API_TOKEN
})
```

```ts
// In the server action
import {
  botSignal,
  clientIp,
  isSpamLike,
  isValidPhone,
  normalizePhone
} from '@chrismitsdev/contact-mail'
import {headers} from 'next/headers'

const signal = botSignal(formData)
if (signal === 'honeypot') return successState // fake success: only bots
// …Valibot schema, with check((text) => !isSpamLike(text), <message>) for the
// message and transform(normalizePhone), check(isValidPhone, <message>) for
// the phone …
// Validation errors first, so an empty form sent quickly still shows them
if (signal === 'too-fast') return tooFastState // "wait a moment, try again"
const result = await contactMailer.send({
  ip: clientIp(await headers()),
  replyTo: data.email,
  fields: data,
  content: {react: ContactFormInternal(data)},
  confirmation: {subject: t('subject'), react: ContactFormClient(data)} // optional
})
// result: {ok: true} | {ok: false, reason: 'rate-limited' | 'config-error' | 'send-error'}
```

The form needs the bot traps `botSignal` checks. Render
`ContactHoneypot` once inside the `<form>` (any React 19 app; it's a client
component with no styling dependencies):

```tsx
import {ContactHoneypot} from '@chrismitsdev/contact-mail/react'

function ContactForm() {
  // …useActionState…
  return (
    <form action={formAction}>
      <ContactHoneypot />
      {/* …the form's own fields… */}
    </form>
  )
}
```

It renders two fields:

- `HONEYPOT_FIELD` (`website`): an input placed off-screen, out of the tab
  order and hidden from screen readers and password managers. Only bots fill
  it in.
- `STARTED_AT_FIELD` (`startedAt`): set to `Date.now()` in an effect once the
  form is on screen. Sends under 3 seconds later are `'too-fast'`: usually
  bots, but autofill can be that quick, so the visitor is asked to try again
  rather than given a fake success. Missing (no JavaScript) is allowed.

And a test that the prefix matches the package name:

```ts
import {expect, it} from 'vitest'
import {name} from '@/package.json'
import {CONTACT_KEY_PREFIX} from '@/src/lib/contact-mailer'

it('uses the package name as Redis prefix', () => {
  expect(CONTACT_KEY_PREFIX).toBe(`${name}:`)
})
```

## Behaviour

- **Rate limits** (per IP, counted when an email is sent, so fixing
  validation errors doesn't count): 3 per 10 minutes, 10 per day.
  Confirmation emails to the visitor: 3 per IP and 2 per recipient address
  per day; past that the enquiry still goes out, without the confirmation.
- **Fails open:** if Redis errors, the enquiry is sent. Missing email config,
  a Resend error or a thrown error are returned as results, never thrown, so
  a failed send is never shown as a success.
- **Double submissions:** the same fields within Resend's idempotency window
  are sent once.
- **Keys:** `<site>:contact:<environment>:rateLimit:<limit>:<hash>`. IPs and
  emails are stored as keyed hashes only.
- **Content filter:** specific sales phrases, more than two links, or a
  sales word plus two other signals. Everyday words ("service", "offer",
  "Instagram") never count on their own.
- **Phone numbers:** Greek (10 digits starting with 2 or 69, `+30` optional)
  or any number with its country code (`+` or `00`). Bots tend to enter 10
  random digits. Spaces, dashes and brackets are removed.

## Releasing

Run `pnpm check`, bump `version`, tag `vX.Y.Z` and push the tag. Then update
the tag in each site's package.json.
