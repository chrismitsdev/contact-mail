import {describe, expect, it} from 'vitest'
import {isSpamLike} from './spam'

describe('isSpamLike', () => {
  it.each([
    'We can boost your traffic with targeted visitors. Free trial!',
    'Struggling with low website leads? Our lead generation team can help.',
    'Hello, I noticed your site. Mind if I send you a proposal to grow your followers? Best regards, Tom',
    'Check https://a.example https://b.example https://c.example',
    'Great deals here: bit.ly/xyz',
    'Click here to see the results'
  ])('flags pitches: %s', (text) => {
    expect(isSpamLike(text)).toBe(true)
  })

  it.each([
    'Is breakfast service included? Do you offer parking?',
    'I found you on Instagram, is the apartment free 10-14 July for 2 adults?',
    'Hello, we would like to book for 4 people in August. Best regards, Maria',
    "Hello, I'm interested in booking the apartment for August. Kind regards, Maria",
    'Καλησπέρα, υπάρχει διαθεσιμότητα για το Σαββατοκύριακο;',
    'Can we pay by card? The listing on https://www.booking.com says cash only.',
    'Θα θέλαμε να κλείσουμε πάρτι γενεθλίων για 15 παιδιά, τι πακέτα προσφέρετε;'
  ])('lets real enquiries through: %s', (text) => {
    expect(isSpamLike(text)).toBe(false)
  })
})
