'use client'

import {useEffect, useState} from 'react'
import {HONEYPOT_FIELD, STARTED_AT_FIELD} from './bot'

/**
 * The bot traps isBotSubmission checks, for any React app: an off-screen
 * field only bots fill in, and the time the form appeared on screen. Render
 * it once inside the contact form.
 *
 * The start time is set in an effect, so it stays empty without JavaScript
 * and on the server, which isBotSubmission lets through
 */
function ContactHoneypot() {
  const [startedAt, setStartedAt] = useState('')

  useEffect(() => {
    setStartedAt(String(Date.now()))
  }, [])

  return (
    <>
      {/* Off-screen, not display: none, which some bots skip */}
      <div
        inert
        aria-hidden='true'
        style={{
          position: 'absolute',
          left: '-9999px',
          width: '1px',
          height: '1px',
          overflow: 'hidden'
        }}
      >
        <label htmlFor={HONEYPOT_FIELD}>Website</label>
        <input
          id={HONEYPOT_FIELD}
          name={HONEYPOT_FIELD}
          type='text'
          tabIndex={-1}
          autoComplete='off'
          data-1p-ignore
          data-lpignore='true'
        />
      </div>
      <input
        type='hidden'
        name={STARTED_AT_FIELD}
        value={startedAt}
      />
    </>
  )
}

export {ContactHoneypot}
