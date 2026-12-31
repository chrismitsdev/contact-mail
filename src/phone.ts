// Phone check for the contact form. Use it in the site's schema, e.g. Valibot
// `transform(normalizePhone), check(isValidPhone, <localized message>)`. The
// message should mention the country code, so visitors from abroad know what
// to add.
//
// Bots fill in 10 random digits. Greek numbers start with 2 (landline) or 69
// (mobile), so other numbers must say which country they're from.

const GREEK = /^(\+30)?(2\d{9}|69\d{8})$/
/** Any other country: + and 8-15 digits (E.164), none starting with 0 */
const INTERNATIONAL = /^\+(?!30)[1-9]\d{7,14}$/

/**
 * Drops spaces, dashes, dots, slashes, brackets and the invisible characters
 * phones add when a contact is pasted. A leading 00 becomes +, and a Greek
 * number typed as 30… gets its +
 */
export function normalizePhone(input: string): string {
  return input
    .replace(/[\s\p{Cf}\p{Pd}./()]/gu, '')
    .replace(/^00/, '+')
    .replace(/^30(?=(2\d{9}|69\d{8})$)/, '+30')
}

/** A Greek number, or any number with its country code */
export function isValidPhone(input: string): boolean {
  const phone = normalizePhone(input)
  return GREEK.test(phone) || INTERNATIONAL.test(phone)
}
