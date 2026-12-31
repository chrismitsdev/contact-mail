import {describe, expect, it} from 'vitest'
import {isValidPhone, normalizePhone} from './phone'

describe('normalizePhone', () => {
  it.each([
    ['697 123 4567', '6971234567'],
    ['25510-29428', '2551029428'],
    ['(+30) 697.123.4567', '+306971234567'],
    ['0030 6971234567', '+306971234567'],
    ['306971234567', '+306971234567'],
    ['00359 88 812 3456', '+359888123456'],
    // Pasted from a phone's contacts: invisible direction marks, wide dash
    ['\u202a+30 697 123–4567\u202c', '+306971234567'],
    // Not a Greek number with its code: left alone
    ['3012345678', '3012345678']
  ])('%s → %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected)
  })
})

describe('isValidPhone', () => {
  it.each([
    '6971234567',
    '697 123 4567',
    '2551029428',
    '+30 6971234567',
    '0030 2551029428',
    '306971234567',
    '+359 88 812 3456',
    '0090 532 123 45 67',
    '+49 1512 3456789',
    '+1 703-939-2618',
    '+46 70 123 45 67'
  ])('accepts %s', (phone) => {
    expect(isValidPhone(phone)).toBe(true)
  })

  it.each([
    // From pitches received through magnus-bnb, 2026-12
    '7039392618',
    '3757262457',
    '1000000000',
    // Too short or too long
    '697123456',
    '69712345678',
    '+30 697123456',
    '+1234567',
    '+1234567890123456',
    // Greek code with a number that isn't Greek
    '+30 1000000000',
    '+0000000000',
    '6971234567a',
    ''
  ])('rejects %s', (phone) => {
    expect(isValidPhone(phone)).toBe(false)
  })
})
