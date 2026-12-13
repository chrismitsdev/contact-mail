import {describe, expect, it} from 'vitest'
import {
  botSignal,
  HONEYPOT_FIELD,
  isBotSubmission,
  STARTED_AT_FIELD
} from './bot'

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries(fields)) data.set(name, value)
  return data
}

const now = 1_800_000_000_000

describe('isBotSubmission', () => {
  it('flags a filled honeypot', () => {
    expect(isBotSubmission(form({[HONEYPOT_FIELD]: 'x.com'}), now)).toBe(true)
  })

  it('flags a form sent within 3 seconds', () => {
    const data = form({[STARTED_AT_FIELD]: String(now - 1500)})
    expect(isBotSubmission(data, now)).toBe(true)
  })

  it('accepts a form filled at human speed', () => {
    const data = form({[STARTED_AT_FIELD]: String(now - 20_000)})
    expect(isBotSubmission(data, now)).toBe(false)
  })

  it('accepts a missing start time (no JavaScript)', () => {
    expect(isBotSubmission(form({[HONEYPOT_FIELD]: ''}), now)).toBe(false)
  })
})

describe('botSignal', () => {
  it('names a filled honeypot', () => {
    expect(botSignal(form({[HONEYPOT_FIELD]: 'x.com'}), now)).toBe('honeypot')
  })

  it('names the honeypot first when both traps are hit', () => {
    const data = form({
      [HONEYPOT_FIELD]: 'x.com',
      [STARTED_AT_FIELD]: String(now - 1500)
    })
    expect(botSignal(data, now)).toBe('honeypot')
  })

  it('names a form sent within 3 seconds', () => {
    const data = form({[STARTED_AT_FIELD]: String(now - 1500)})
    expect(botSignal(data, now)).toBe('too-fast')
  })

  it('accepts a form sent at exactly 3 seconds', () => {
    const data = form({[STARTED_AT_FIELD]: String(now - 3000)})
    expect(botSignal(data, now)).toBeNull()
  })

  it('accepts a whitespace-only honeypot and a missing start time', () => {
    expect(botSignal(form({[HONEYPOT_FIELD]: '  '}), now)).toBeNull()
  })
})
