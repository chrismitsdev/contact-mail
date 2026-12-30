// Content filter for the message field. Use it in the site's schema, e.g.
// Valibot `check((text) => !isSpamLike(text), <localized message>)`, so the
// visitor sees why and can rephrase.
//
// Only phrases that a guest or customer wouldn't write. Single everyday words
// ("service", "offer", "instagram", "content") are left out on purpose: they
// appear in real enquiries ("Is breakfast service included?")
//
// Pitches also arrive machine-translated into Greek, so there are Greek
// patterns too. They're matched against the text without accents (see
// `plain`) and written without accents. JavaScript's `\b` only knows ASCII
// letters, so Greek patterns use `greek()` for word boundaries instead.

/** Case-insensitive pattern with word boundaries that work for Greek */
function greek(source: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${source})(?![\\p{L}\\p{N}])`, 'iu')
}

/** Lowercase, without accents (ή → η, ϊ → ι), so patterns needn't list them */
function plain(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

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
  /\bwebsite(['’]s)? rankings?\b/i,
  /\bbacklinks?\b/i,
  /\blink[- ]building\b/i,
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
  // Mailing-list wording. "Reply yes" is left out: guests write it too
  /\bunsubscribe\b/i,
  /\b(take|remove) you (off|from) (my|our|the) (\w+ )?list\b/i,
  // Link shorteners
  /\b(ow|cutt|t|bit)\.ly\b/i,
  /\btinyurl\b/i,
  // Bulk-mail tracking link with the recipient's domain: "?site=example.com"
  /[?&](site|domain|website)=[\w-]+(\.[\w-]+)+/i,
  // Misc
  /\bweight loss\b/i,
  /\bcrypto(currency)? (investment|trading)\b/i,
  // Greek: "more / new customers", "first page of Google", "your website's
  // ranking"
  greek('(περισσοτερους|νεους) πελατες'),
  greek('(πρωτη σελιδα|πρωτες θεσεις) (στο|του) google'),
  greek('καταταξη (της ιστοσελιδας|του ιστοτοπου|του site) σας')
]

/** Weak signals, each harmless alone. Politeness (greeting, "interested
 * in", "regards") is common in real enquiries, so it only counts together
 * with something being sold or linked */
const POLITE_SIGNALS: RegExp[] = [
  /^\s*(hi|hello|hey|dear)\b/i, // generic greeting at the start
  /\b(let me know|mind if i|interested in|send you|show you|quick call)\b/i,
  /\b(kind |best )?regards\b/i, // email sign-off
  // Greek greeting at the start, sign-off, "contact us (directly)"
  /^\s*(χαιρετε|καλησπερα|καλημερα|γεια σας|αγαπητ\p{L}*)(?![\p{L}\p{N}])/iu,
  greek('με εκτιμηση|με φιλικους χαιρετισμους'),
  greek('επικοινωνηστε (απευθειας )?μαζι (μας|μου)')
]
const SALES_SIGNALS: RegExp[] = [
  /\b(grow|boost|advertis\w*|promot\w*|followers|traffic|seo|leads)\b/i,
  /https?:\/\//i, // a link
  /\bwa\.me\//i, // a WhatsApp "chat with me" link
  // "For a business like yours", "when customers ask AI"
  /\bfor (a business|businesses) like yours\b/i,
  /\b(customers|clients|people) (ask|asking|use|using) ai\b/i,
  // AI visibility pitches; "Google" alone is left out ("found you on Google")
  greek(
    'chatgpt|τεχνητ\\p{L}* νοημοσυν\\p{L}*|ai (search|platforms?|visibility)'
  ),
  // Greek: "your business / customers / sales", promotion, ads, "visit our
  // website". About *your* business: a guest writes about their own visit
  greek(
    '(επιχειρηση|επιχειρησεις|πελατες|πωλησεις) σας|προβολ\\p{L}*|διαφημισ\\p{L}*|επισκε(φ|π)θειτε την ιστοσελιδα μας'
  )
]

const SIGNAL_THRESHOLD = 3
/** More links than this is spam regardless of wording */
const MAX_LINKS = 2

export function isSpamLike(input: string): boolean {
  const text = plain(input)
  if (SPAM_PHRASES.some((phrase) => phrase.test(text))) return true

  const links = text.match(/https?:\/\//gi)?.length ?? 0
  if (links > MAX_LINKS) return true

  const count = (signals: RegExp[]) =>
    signals.filter((signal) => signal.test(text)).length
  const sales = count(SALES_SIGNALS)
  return sales > 0 && sales + count(POLITE_SIGNALS) >= SIGNAL_THRESHOLD
}
