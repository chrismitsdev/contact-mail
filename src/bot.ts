/**
 * Hidden form field that people never see, so only bots fill it in. Render it
 * off-screen (not `display: none`, which some bots skip), with
 * `tabIndex={-1}` and `autoComplete='off'`
 */
export const HONEYPOT_FIELD = 'website'

/**
 * Hidden field the form fills with `Date.now()` once it's on screen (in an
 * effect, not during render). Submissions faster than MIN_FILL_SECONDS are
 * flagged 'too-fast'
 */
export const STARTED_AT_FIELD = 'startedAt'

export const MIN_FILL_SECONDS = 3

/** Which bot trap a submission hit */
export type BotSignal = 'honeypot' | 'too-fast'

/**
 * The bot trap a submission hit, or null:
 *
 * - 'honeypot': the hidden field is filled in. Only bots do that, so answer
 *   with a fake success and the bot learns nothing.
 * - 'too-fast': sent within a few seconds of the form appearing. Usually a
 *   bot, but a person using autofill can be this quick, so validate first and
 *   then ask them to try again (never a fake success, which would silently
 *   drop a real enquiry).
 *
 * A missing start time is not counted: without JavaScript the field stays
 * empty, and a real visitor's message must never be dropped silently
 */
export function botSignal(
  formData: FormData,
  now: number = Date.now()
): BotSignal | null {
  const honeypot = formData.get(HONEYPOT_FIELD)
  if (typeof honeypot === 'string' && honeypot.trim() !== '') return 'honeypot'

  const startedAt = Number(formData.get(STARTED_AT_FIELD))
  if (
    Number.isFinite(startedAt) &&
    startedAt > 0 &&
    now - startedAt < MIN_FILL_SECONDS * 1000
  ) {
    return 'too-fast'
  }
  return null
}

/**
 * True if the submission hit either bot trap. Prefer botSignal, which tells
 * the two apart: a fast send can be a person using autofill
 */
export function isBotSubmission(
  formData: FormData,
  now: number = Date.now()
): boolean {
  return botSignal(formData, now) !== null
}
