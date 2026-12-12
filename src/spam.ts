// Content filter for the message field. Use it in the site's schema, e.g.
// Valibot `check((text) => !isSpamLike(text), <localized message>)`, so the
// visitor sees why and can rephrase.
//
// Only phrases that a guest or customer wouldn't write. Single everyday words
// ("service", "offer", "instagram", "content") are left out on purpose: they
// appear in real enquiries ("Is breakfast service included?")

/** Any one of these marks a message as spam */
const SPAM_PHRASES: RegExp[] = [
  // Traffic and lead generation
  /\bmaximi[sz]e (your )?reach\b/i,
  /\bturn visitors into (opportunities|customers|leads)\b/i,
  /\btargeted (visitors|traffic)\b/i,
  /\bboost your (traffic|sales|ranking|visibility)\b/i,
  /\blet['’]s boost\b/i,
  /\bgenerate (more )?leads\b/i,
  /\b(low|more) website leads\b/i,
  /\blead gen(eration)?\b/i,
  /\bget increased leads\b/i,
  // Trials and packages
  /\bno-cost trial\b/i,
  /\bfree trial\b/i,
  /\bmonth-by-month\b/i,
  /\bscale up your\b/i,
  // SEO, content and social pitches
  /\bseo (services|agency|expert|package)\b/i,
  /\bsearch (engine )?ranking\b/i,
  /\b(author|write) blog posts\b/i,
  /\bsocial channels\b/i,
  /\bmore followers\b/i,
  /\bhire me\b/i,
  // Calls to action
  /\bclick here\b/i,
  /\bwatch this\b/i,
  /\bsee the results\b/i,
  /\bact now\b/i,
  /\brisk-free\b/i,
  // Link shorteners
  /\b(ow|cutt|t|bit)\.ly\b/i,
  /\btinyurl\b/i,
  // Misc
  /\bweight loss\b/i,
  /\bcrypto(currency)? (investment|trading)\b/i
]

/** Weak signals, each harmless alone. Politeness (greeting, "interested
 * in", "regards") is common in real enquiries, so it only counts together
 * with something being sold or linked */
const POLITE_SIGNALS: RegExp[] = [
  /^\s*(hi|hello|hey|dear)\b/i, // generic greeting at the start
  /\b(let me know|mind if i|interested in|send you|show you|quick call)\b/i,
  /\b(kind |best )?regards\b/i // email sign-off
]
const SALES_SIGNALS: RegExp[] = [
  /\b(grow|boost|advertis\w*|promot\w*|followers|traffic|seo|leads)\b/i,
  /https?:\/\//i // a link
]

const SIGNAL_THRESHOLD = 3
/** More links than this is spam regardless of wording */
const MAX_LINKS = 2

export function isSpamLike(text: string): boolean {
  if (SPAM_PHRASES.some((phrase) => phrase.test(text))) return true

  const links = text.match(/https?:\/\//gi)?.length ?? 0
  if (links > MAX_LINKS) return true

  const count = (signals: RegExp[]) =>
    signals.filter((signal) => signal.test(text)).length
  const sales = count(SALES_SIGNALS)
  return sales > 0 && sales + count(POLITE_SIGNALS) >= SIGNAL_THRESHOLD
}
