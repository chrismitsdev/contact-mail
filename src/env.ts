/** Where the code runs, from VERCEL_ENV. NODE_ENV is 'production' on Vercel
 * previews too, so it can't tell the live site apart */
export type Environment = 'production' | 'preview' | 'development'

export function environment(
  env: Record<string, string | undefined> = process.env
): Environment {
  const value = env.VERCEL_ENV
  return value === 'production' || value === 'preview' ? value : 'development'
}

/** Marks test emails in the subject: '' on the live site */
export function subjectTag(environment: Environment): string {
  switch (environment) {
    case 'production':
      return ''
    case 'preview':
      return ' (Preview)'
    default:
      return ' (Dev mode)'
  }
}

/** Comma-separated env value to a list of addresses */
export function splitAddresses(value: string): string[] {
  return value
    .split(',')
    .map((address) => address.trim())
    .filter(Boolean)
}

export type ContactAddresses = {from: string; to: string[]; cc?: string[]}

/** CONTACT_EMAIL_FROM / _TO (required) and _CC (optional), or null */
export function contactAddresses(
  env: Record<string, string | undefined> = process.env
): ContactAddresses | null {
  const from = env.CONTACT_EMAIL_FROM?.trim()
  const to = splitAddresses(env.CONTACT_EMAIL_TO ?? '')
  const cc = splitAddresses(env.CONTACT_EMAIL_CC ?? '')
  if (!from || to.length === 0) return null
  return {from, to, cc: cc.length > 0 ? cc : undefined}
}
