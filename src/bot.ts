/**
 * Hidden form field that people never see, so only bots fill it in. Render it
 * off-screen (not `display: none`, which some bots skip), with
 * `tabIndex={-1}` and `autoComplete='off'`
 */
export const HONEYPOT_FIELD = 'website'

/**
 * Hidden field the form fills with `Date.now()` once it's on screen (in an
 * effect, not during render). Submissions faster than this are bots
 */
export const STARTED_AT_FIELD = 'startedAt'

export const MIN_FILL_SECONDS = 3

/**
 * True for submissions only a bot makes: the honeypot is filled in, or the
 * form was sent within a few seconds of appearing. Answer these with a fake
 * success, so the bot learns nothing.
 *
 * A missing start time is not counted: without JavaScript the field stays
 * empty, and a real visitor's message must never be dropped silently
 */
export function isBotSubmission(
  formData: FormData,
  now: number = Date.now()
): boolean {
  const honeypot = formData.get(HONEYPOT_FIELD)
  if (typeof honeypot === 'string' && honeypot.trim() !== '') return true

  const startedAt = Number(formData.get(STARTED_AT_FIELD))
  if (Number.isFinite(startedAt) && startedAt > 0) {
    return now - startedAt < MIN_FILL_SECONDS * 1000
  }
  return false
}
