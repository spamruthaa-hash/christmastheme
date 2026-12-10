import { useCallback, useEffect, useRef, useState } from 'react'
import type { PageProps } from '../../../prototype/registry'
import closeIcon from '../../../assets/dot-matrix/note/close.svg'
import sparklerDots from '../../../assets/dot-matrix/note/sparkler-dots.json'
import ContinuousTree from './ContinuousTree'
import DashboardShell from './DashboardShell'
import './NotePage.css'

const DISMISS_MS = 480
const SIGNOFF_TEXT = '- The Publisher Central Team'
const TYPE_START_DELAY_MS = 1100
const TYPE_CHAR_MS = 68

const SPARK_CENTERS = [
  { x: 62, y: 92 },
  { x: 156, y: 50 },
  { x: 185, y: 135 },
]

export default function NewYearNotePage({ onNavigate }: PageProps) {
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

  const stateClass = leaving ? ' is-leaving' : ready ? ' is-ready' : ' is-entering'

  return (
    <div className={`dm-note${stateClass}`}>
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
        aria-labelledby="dm-ny-note-title"
      >
        <header className="dm-note__header">
          <h1 id="dm-ny-note-title" className="dm-note__title">
            Happy New Year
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

        <div className="dm-note__body">
          <ContinuousTree
            artwork={sparklerDots}
            className="dm-note__sparkler"
            sparkCenters={SPARK_CENTERS}
          />

          <div className="dm-note__copy">
            <p className="dm-note__greeting">Here&apos;s to new beginnings!</p>
            <div className="dm-note__message">
              <p>Thank you for being a part of our journey.</p>
              <p>
                Wishing you a wonderful 2027 filled with new possibilities and
                shared success.
              </p>
            </div>
            <p
              className={`dm-note__signoff${typingDone ? ' is-typed' : ''}`}
              aria-label={SIGNOFF_TEXT}
            >
              <span aria-hidden="true">{typedSignoff}</span>
              <span
                className="dm-note__cursor"
                aria-hidden="true"
              />
            </p>
          </div>
        </div>

        <footer className="dm-note__footer" aria-hidden="true" />
      </div>
    </div>
  )
}
