import { useCallback, useEffect, useRef, useState } from 'react'
import type { PageProps } from '../../../prototype/registry'
import closeIcon from '../../../assets/dot-matrix/note/close.svg'
import DashboardShell from './DashboardShell'
import './NotePage.css'
import './ThanksNotePage.css'

const DISMISS_MS = 480
const FEEDBACK_URL = 'https://www.tnqtech.com/contact'
const SIGNOFF_TEXT = 'The Publisher Central Team'
const TYPE_START_DELAY_MS = 980
const TYPE_CHAR_MS = 68

export default function ThanksNotePage({ onNavigate }: PageProps) {
  const [ready, setReady] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [typedSignoff, setTypedSignoff] = useState('')
  const [typingDone, setTypingDone] = useState(false)
  const leaveTimerRef = useRef<number | null>(null)
  const reducedMotionRef = useRef(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotionRef.current = media.matches
    const sync = () => {
      reducedMotionRef.current = media.matches
    }
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (reducedMotionRef.current) {
      setReady(true)
      return
    }

    let frame2 = 0
    const frame1 = window.requestAnimationFrame(() => {
      frame2 = window.requestAnimationFrame(() => setReady(true))
    })

    return () => {
      window.cancelAnimationFrame(frame1)
      window.cancelAnimationFrame(frame2)
    }
  }, [])

  useEffect(() => {
    if (!ready) return

    if (reducedMotionRef.current) {
      setTypedSignoff(SIGNOFF_TEXT)
      setTypingDone(true)
      return
    }

    let charIndex = 0
    let intervalId = 0

    const startId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        charIndex += 1
        setTypedSignoff(SIGNOFF_TEXT.slice(0, charIndex))
        if (charIndex >= SIGNOFF_TEXT.length) {
          window.clearInterval(intervalId)
          setTypingDone(true)
        }
      }, TYPE_CHAR_MS)
    }, TYPE_START_DELAY_MS)

    return () => {
      window.clearTimeout(startId)
      window.clearInterval(intervalId)
    }
  }, [ready])

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current)
      }
    }
  }, [])

  const dismiss = useCallback(() => {
    if (leaving) return

    if (reducedMotionRef.current) {
      onNavigate('dashboard')
      return
    }

    setLeaving(true)
    leaveTimerRef.current = window.setTimeout(() => {
      onNavigate('dashboard')
    }, DISMISS_MS)
  }, [leaving, onNavigate])

  const openFeedback = useCallback(() => {
    window.open(FEEDBACK_URL, '_blank', 'noopener,noreferrer')
    dismiss()
  }, [dismiss])

  const stateClass = leaving ? ' is-leaving' : ready ? ' is-ready' : ' is-entering'

  return (
    <div className={`dm-note dm-note--thanks${stateClass}`}>
      <div className="dm-note__underlay" aria-hidden={true}>
        <DashboardShell />
      </div>

      <div
        className="dm-note__scrim"
        onClick={dismiss}
        aria-hidden="true"
      />

      <div
        className="dm-note__modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dm-thanks-note-title"
      >
        <header className="dm-note__header">
          <h1 id="dm-thanks-note-title" className="dm-note__title">
            A little note of thanks
          </h1>
          <button
            type="button"
            className="dm-note__close"
            aria-label="Close"
            onClick={dismiss}
          >
            <img src={closeIcon} alt="" width={16} height={16} />
          </button>
        </header>

        <div className="dm-note__body dm-note__body--thanks">
          <div className="dm-note__copy">
            <p className="dm-note__greeting">Dear Jane Doe,</p>
            <div className="dm-note__message">
              <p>
                As the year comes to a close, we wanted to take a moment to say
                thank you!
              </p>
              <p>
                We know that behind every article are countless decisions,
                deadlines and people working together to make things happen.
                We&apos;re grateful that you&apos;ve made Publisher Central part
                of your everyday work.
              </p>
              <p>
                We&apos;re always looking for ways to make your experience
                better, and who better to guide us than you?
              </p>
              <button
                type="button"
                className="dm-note__feedback"
                onClick={openFeedback}
              >
                Share your Feedback
              </button>
              <p>
                Here&apos;s to a new year of making publishing a little easier,
                together.
              </p>
              <p className="dm-note__closing">
                With gratitude,
                <br />
                <span
                  className={`dm-note__signoff dm-note__signoff--team${typingDone ? ' is-typed' : ''}`}
                  aria-label={SIGNOFF_TEXT}
                >
                  <strong aria-hidden="true">{typedSignoff}</strong>
                  <span className="dm-note__cursor" aria-hidden="true" />
                </span>
              </p>
            </div>
          </div>
        </div>

        <footer className="dm-note__footer" aria-hidden="true" />
      </div>
    </div>
  )
}
