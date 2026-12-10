import { useEffect, useMemo, useRef } from 'react'
import type { CSSProperties } from 'react'
import { paletteColor, useDotPalette } from '../../../prototype/palette'
import sleighData from '../../../assets/dot-matrix/loader/sleigh-dots.json'
import './SantaSleigh.css'

type Track = { t: number[]; v: number[] }
type Motion = { periodMs: number; x?: Track; y?: Track; rotate?: Track }
type SleighDot = {
  x: number
  y: number
  rx: number
  ry: number
  fill: string
  o: number
  node?: string
}

const data = sleighData as {
  width: number
  height: number
  flight: Motion
  motions: Record<string, Motion>
  dots: SleighDot[]
}

function sample(track: Track | undefined, phase: number): number {
  if (!track) return 0
  const { t, v } = track
  let i = 1
  while (i < t.length - 1 && t[i] < phase) i += 1
  const span = t[i] - t[i - 1]
  if (span <= 0) return v[i]
  const k = Math.min(1, Math.max(0, (phase - t[i - 1]) / span))
  return v[i - 1] + (v[i] - v[i - 1]) * k
}

type SantaSleighProps = {
  /** 0 = just off the left edge, 1 = just past the right edge */
  progress: number
}

export default function SantaSleigh({ progress }: SantaSleighProps) {
  const palette = useDotPalette()
  const flightRef = useRef<SVGGElement>(null)
  const dotRefs = useRef(new Map<string, SVGEllipseElement>())

  const fills = useMemo(
    () => data.dots.map((dot) => paletteColor(dot.fill, palette)),
    [palette],
  )

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const cx = data.width / 2
    const cy = data.height / 2
    let frame = 0
    const startedAt = performance.now()

    const tick = (now: number) => {
      const elapsed = now - startedAt
      const { flight } = data
      const flightPhase = (elapsed % flight.periodMs) / flight.periodMs
      flightRef.current?.setAttribute(
        'transform',
        `translate(0 ${sample(flight.y, flightPhase)}) rotate(${sample(flight.rotate, flightPhase)} ${cx} ${cy})`,
      )

      dotRefs.current.forEach((el, node) => {
        const motion = data.motions[node]
        const phase = (elapsed % motion.periodMs) / motion.periodMs
        el.setAttribute(
          'transform',
          `translate(${sample(motion.x, phase)} ${sample(motion.y, phase)})`,
        )
      })

      frame = window.requestAnimationFrame(tick)
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [])

  return (
    <div
      className="santa-sleigh"
      style={{ '--sleigh-p': String(progress) } as CSSProperties}
      aria-hidden="true"
    >
      <svg
        className="santa-sleigh__art"
        width={data.width}
        height={data.height}
        viewBox={`0 0 ${data.width} ${data.height}`}
      >
        <g ref={flightRef}>
          {data.dots.map((dot, index) => (
            <ellipse
              key={index}
              ref={
                dot.node
                  ? (el) => {
                      if (el) dotRefs.current.set(dot.node!, el)
                      else dotRefs.current.delete(dot.node!)
                    }
                  : undefined
              }
              cx={dot.x}
              cy={dot.y}
              rx={dot.rx}
              ry={dot.ry}
              fill={fills[index]}
              opacity={dot.o < 1 ? dot.o : undefined}
            />
          ))}
        </g>
      </svg>
    </div>
  )
}
