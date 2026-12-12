import {describe, expect, it} from 'vitest'
import {contactAddresses, environment, subjectTag} from './env'

describe('environment', () => {
  it('uses VERCEL_ENV, not NODE_ENV', () => {
    expect(environment({VERCEL_ENV: 'production'})).toBe('production')
    expect(environment({VERCEL_ENV: 'preview', NODE_ENV: 'production'})).toBe(
      'preview'
    )
    expect(environment({NODE_ENV: 'production'})).toBe('development')
  })

  it('tags subjects off production', () => {
    expect(subjectTag('production')).toBe('')
    expect(subjectTag('preview')).toBe(' (Preview)')
    expect(subjectTag('development')).toBe(' (Dev mode)')
  })
})

describe('contactAddresses', () => {
  it('reads comma-separated recipients', () => {
    expect(
      contactAddresses({
        CONTACT_EMAIL_FROM: 'Site <info@example.com>',
        CONTACT_EMAIL_TO: 'a@example.com, b@example.com',
        CONTACT_EMAIL_CC: ' '
      })
    ).toEqual({
      from: 'Site <info@example.com>',
      to: ['a@example.com', 'b@example.com'],
      cc: undefined
    })
  })

  it('is null without a sender or recipient', () => {
    expect(contactAddresses({CONTACT_EMAIL_TO: 'a@example.com'})).toBeNull()
    expect(contactAddresses({CONTACT_EMAIL_FROM: 'x@example.com'})).toBeNull()
  })
})
