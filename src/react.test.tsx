import {renderToStaticMarkup} from 'react-dom/server'
import {describe, expect, it} from 'vitest'
import {HONEYPOT_FIELD, isBotSubmission, STARTED_AT_FIELD} from './bot'
import {ContactHoneypot} from './react'

function fieldsOf(html: string): FormData {
  const formData = new FormData()
  for (const [, name, value] of html.matchAll(
    /<input[^>]*name="([^"]+)"(?:[^>]*value="([^"]*)")?/g
  )) {
    formData.set(name ?? '', value ?? '')
  }
  return formData
}

describe('ContactHoneypot', () => {
  const html = renderToStaticMarkup(<ContactHoneypot />)

  it('renders the fields isBotSubmission reads', () => {
    const fields = fieldsOf(html)
    expect([...fields.keys()].sort()).toEqual(
      [HONEYPOT_FIELD, STARTED_AT_FIELD].sort()
    )
  })

  it('lets the untouched form through (no start time before the effect)', () => {
    expect(isBotSubmission(fieldsOf(html))).toBe(false)
  })

  it('hides the honeypot from people and password managers', () => {
    expect(html).toContain('inert')
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('tabindex="-1"')
    expect(html).toMatch(/autocomplete="off"/i)
    expect(html).toContain('data-1p-ignore')
  })
})
