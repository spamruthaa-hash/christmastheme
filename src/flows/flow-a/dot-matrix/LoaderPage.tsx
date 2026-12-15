import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { PageProps } from '../../../prototype/registry'
import { useLoaderVersion } from '../../../prototype/loaderVersion'
import ForestBackdrop from './ForestBackdrop'
import LoginAmbiance from './LoginAmbiance'
import PublisherLogo from './PublisherLogo'
import SantaSleigh from './SantaSleigh'
import './LoaderPage.css'

const LOADER_DURATION_MS = 5000
const SLEIGH_MIN_MS = 8000
const EXIT_MS = 560
const TRACK_WIDTH = 224
const FLAKE_STEP_PX = 7
const FLAKE_LIFETIME_MS = 900

type ProgressFlake = {
  id: number
  left: number
  size: number
  driftX: number
  driftY: number
  duration: number
  opacity: number
}

export default function LoaderPage({ onNavigate }: PageProps) {
  const version = useLoaderVersion()
  const [progress, setProgress] = useState(0)
  const [sleighProgress, setSleighProgress] = useState(0)
  const [exiting, setExiting] = useState(false)
  const [flakes, setFlakes] = useState<ProgressFlake[]>([])
  const flakeIdRef = useRef(0)
  const lastSpawnAtRef = useRef(0)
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
    let frame = 0
    let cancelled = false
    let exitBegun = false
    const startedAt = performance.now()

    const beginExit = () => {
      if (cancelled || exitBegun) return
      exitBegun = true

      if (reducedMotionRef.current) {
        onNavigate('note')
        return
      }

      setExiting(true)
    }

    const tick = (now: number) => {
      if (cancelled) return

      const elapsed = now - startedAt
      const next = Math.min(1, elapsed / LOADER_DURATION_MS)
      const sleigh = Math.min(next, elapsed / SLEIGH_MIN_MS)
      setProgress(next)
      setSleighProgress(sleigh)

      if (!reducedMotionRef.current) {
        const fillPx = next * TRACK_WIDTH
        if (fillPx - lastSpawnAtRef.current >= FLAKE_STEP_PX) {
          lastSpawnAtRef.current = fillPx
          const id = ++flakeIdRef.current
          const side = Math.random() > 0.5 ? 1 : -1
          const flake: ProgressFlake = {
            id,
            left: Math.max(2, fillPx - 1),
            size: 1.4 + Math.random() * 1.1,
            driftX: side * (4 + Math.random() * 8),
            driftY: -(6 + Math.random() * 10),
            duration: 700 + Math.random() * 280,
            opacity: 0.22 + Math.random() * 0.18,
          }

          setFlakes((current) => [...current.slice(-14), flake])
          window.setTimeout(() => {
            setFlakes((current) => current.filter((item) => item.id !== id))
          }, FLAKE_LIFETIME_MS)
        }
      }

      if (sleigh < 1) {
        frame = window.requestAnimationFrame(tick)
      } else {
        beginExit()
      }
    }

    frame = window.requestAnimationFrame(tick)

    return () => {
      cancelled = true
      window.cancelAnimationFrame(frame)
    }
  }, [onNavigate])

  useEffect(() => {
    if (!exiting) return

    const timer = window.setTimeout(() => {
      onNavigate('note')
    }, EXIT_MS)

    return () => window.clearTimeout(timer)
  }, [exiting, onNavigate])

  const fillWidth = Math.max(10, progress * TRACK_WIDTH)

  return (
    <div
      className={`loader-screen${exiting ? ' is-exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-busy={progress < 1 || exiting}
    >
      {version === 'v2' ? <ForestBackdrop /> : <LoginAmbiance />}
      <SantaSleigh progress={sleighProgress} />

      <div className="loader-screen__content">
        <div className="loader-screen__stack">
          <PublisherLogo width={168} className="loader-screen__logo" treeIntro />

          <div className="loader-screen__track" aria-hidden="true">
            <div
              className="loader-screen__fill"
              style={{ width: `${fillWidth}px` }}
            />

            <div className="loader-screen__flakes">
              {flakes.map((flake) => (
                <span
                  key={flake.id}
                  className="loader-screen__flake"
                  style={
                    {
                      left: `${flake.left}px`,
                      width: `${flake.size}px`,
                      height: `${flake.size}px`,
                      animationDuration: `${flake.duration}ms`,
                      '--flake-x': `${flake.driftX}px`,
                      '--flake-y': `${flake.driftY}px`,
                      '--flake-opacity': String(flake.opacity),
                    } as CSSProperties
                  }
                />
              ))}
            </div>
          </div>
        </div>

        <span className="loader-screen__sr-only">
          Loading {Math.round(progress * 100)}%
        </span>
      </div>
    </div>
  )
}
