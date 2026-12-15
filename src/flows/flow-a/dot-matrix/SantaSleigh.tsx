import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  dotColor,
  paletteColor,
  useDotGradient,
  useDotPalette,
} from '../../../prototype/palette'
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

// Flight path traced from the design: [across, down] as fractions of the stage,
// sharp climb off the left edge that levels into a flat glide about a quarter down
const PATH: [number, number][] = [
  [0, 0.545],
  [0.016, 0.478],
  [0.04, 0.415],
  [0.075, 0.367],
  [0.11, 0.333],
  [0.158, 0.297],
  [0.205, 0.277],
  [0.25, 0.263],
  [0.3, 0.254],
  [0.38, 0.245],
  [0.5, 0.238],
  [0.6, 0.236],
  [1, 0.236],
]
// Share of the true path angle the sleigh leans into, and the steepest lean
const TILT_FOLLOW = 0.75
const MAX_TILT_DEG = 38
// Stretch of the path (fraction of the stage width) the lean is averaged over
const TILT_WINDOW = 0.16
// Keeps the sleigh's top clear of the stage edge on the high glide
const TOP_MARGIN = 6

// Hover / click feel matches the header garland (InteractiveGarland), scaled to the sleigh's 2.4-unit grid
const DEEP_FILL = '#132A8F'
const DOT_SPACING = 2.4
const BRUSH_RADIUS_SQ = (DOT_SPACING * 4) ** 2
const BRUSH_IN_MS = 160
const BRUSH_OUT_MS = 700
const CLICK_HIT_SQ = (DOT_SPACING * 2.5) ** 2
const PULSE_RADIUS = DOT_SPACING * 6
const PULSE_STAGGER_MS = 260
const PULSE_HOLD_MS = 180
const SHAKE_RADIUS_SQ = (DOT_SPACING * 2.2) ** 2
const SHAKE_MAX_DOTS = 7
const SHAKE_HIDE_MS = 2600
const SHAKE_LIFETIME_MS = 2000
const REAPPEAR_MS = 1600

type FallingDot = {
  id: number
  x: number
  y: number
  size: number
  color: string
  fall: number
  drift: number
  duration: number
  delay: number
}

/** Monotone cubic (Fritsch–Carlson) tangents, so the curve never overshoots. */
const PATH_TANGENTS = (() => {
  const n = PATH.length
  const secants = PATH.slice(1).map(
    ([x, y], i) => (y - PATH[i][1]) / (x - PATH[i][0]),
  )
  const tangents = PATH.map((_, i) => {
    if (i === 0) return secants[0]
    if (i === n - 1) return secants[n - 2]
    const a = secants[i - 1]
    const b = secants[i]
    return a * b <= 0 ? 0 : (a + b) / 2
  })
  secants.forEach((s, i) => {
    if (s === 0) {
      tangents[i] = 0
      tangents[i + 1] = 0
      return
    }
    const a = tangents[i] / s
    const b = tangents[i + 1] / s
    const h = Math.hypot(a, b)
    if (h > 3) {
      tangents[i] = (3 * a * s) / h
      tangents[i + 1] = (3 * b * s) / h
    }
  })
  return tangents
})()

/** Height of the path, as a fraction of the stage, at `across`. */
function pathHeight(across: number): number {
  const [firstX, firstY] = PATH[0]
  if (across <= firstX) return firstY + PATH_TANGENTS[0] * (across - firstX)
  const last = PATH.length - 1
  if (across >= PATH[last][0]) return PATH[last][1]
  let i = 0
  while (PATH[i + 1][0] < across) i += 1
  const [x0, y0] = PATH[i]
  const [x1, y1] = PATH[i + 1]
  const h = x1 - x0
  const t = (across - x0) / h
  const m0 = PATH_TANGENTS[i] * h
  const m1 = PATH_TANGENTS[i + 1] * h
  const t2 = t * t
  const t3 = t2 * t
  return (
    (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * m1
  )
}

/** Where the sleigh's centre sits on the path, and its lean along it. */
function flightPose(progress: number, width: number, height: number) {
  const sleighWidth = width <= 640 ? 171 : 244
  const sleighHeight = (sleighWidth / data.width) * data.height
  const minTop = sleighHeight / 2 + TOP_MARGIN
  const across = (progress * (width + sleighWidth) - sleighWidth / 2) / width
  const heightAt = (u: number) => Math.max(pathHeight(u) * height, minTop)
  // Lean follows the path averaged over a short stretch, so it doesn't wobble between traced points
  const rise = heightAt(across + TILT_WINDOW / 2) - heightAt(across - TILT_WINDOW / 2)
  const angle = (Math.atan2(rise, TILT_WINDOW * width) * 180) / Math.PI
  const top = heightAt(across)
  const tilt = Math.max(-MAX_TILT_DEG, Math.min(MAX_TILT_DEG, angle * TILT_FOLLOW))
  return { top, tilt }
}

type SantaSleighProps = {
  /** 0 = just off the left edge, 1 = just past the right edge */
  progress: number
}

export default function SantaSleigh({ progress }: SantaSleighProps) {
  const palette = useDotPalette()
  const gradient = useDotGradient()
  const rootRef = useRef<HTMLDivElement>(null)
  const flightRef = useRef<SVGGElement>(null)
  const dotRefs = useRef(new Map<string, SVGEllipseElement>())
  const [stage, setStage] = useState({ width: 1440, height: 900 })
  const [fallingDots, setFallingDots] = useState<FallingDot[]>([])
  const fillsRef = useRef<string[]>([])
  const deepFillRef = useRef(DEEP_FILL)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setStage({ width, height })
    })
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  const pose = flightPose(progress, stage.width, stage.height)

  const fills = useMemo(
    () => data.dots.map((dot) => dotColor(dot.fill, palette, gradient)),
    [palette, gradient],
  )
  useEffect(() => {
    fillsRef.current = fills
    deepFillRef.current = paletteColor(DEEP_FILL, palette)
  }, [fills, palette])

  useEffect(() => {
    const root = rootRef.current
    const host = root?.parentElement
    const group = flightRef.current
    if (!root || !host || !group) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const els = Array.from(group.querySelectorAll('ellipse'))
    const brushed = new Set<number>()
    const pulsing = new Set<number>()
    const hidden = new Set<number>()
    const timers: number[] = []
    let cursor: { x: number; y: number } | null = null
    let frame: number | null = null
    let fallingId = 0

    const later = (fn: () => void, ms: number) => {
      const timer = window.setTimeout(() => {
        timers.splice(timers.indexOf(timer), 1)
        fn()
      }, ms)
      timers.push(timer)
    }

    const paint = (i: number, transition: string) => {
      const el = els[i]
      el.style.transition = transition
      const deep = brushed.has(i) || pulsing.has(i)
      el.style.fill = deep ? deepFillRef.current : ''
      if (!hidden.has(i)) el.style.opacity = deep ? '1' : ''
    }

    // The sleigh keeps flying, so the cursor is mapped into its (moving, tilted) dot space every frame
    const toLocal = (clientX: number, clientY: number) => {
      const ctm = group.getScreenCTM()
      if (!ctm) return null
      const point = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse())
      return { x: point.x, y: point.y }
    }

    const nearest = (local: { x: number; y: number }) => {
      let best = -1
      let bestSq = Infinity
      data.dots.forEach((dot, i) => {
        if (hidden.has(i)) return
        const distSq = (dot.x - local.x) ** 2 + (dot.y - local.y) ** 2
        if (distSq < bestSq) {
          bestSq = distSq
          best = i
        }
      })
      return { index: best, distSq: bestSq }
    }

    const brushTick = () => {
      frame = null
      const local = cursor ? toLocal(cursor.x, cursor.y) : null
      const next = new Set<number>()
      if (local) {
        data.dots.forEach((dot, i) => {
          if ((dot.x - local.x) ** 2 + (dot.y - local.y) ** 2 <= BRUSH_RADIUS_SQ) next.add(i)
        })
      }
      next.forEach((i) => {
        if (brushed.has(i)) return
        brushed.add(i)
        paint(i, `fill ${BRUSH_IN_MS}ms ease, opacity ${BRUSH_IN_MS}ms ease`)
      })
      brushed.forEach((i) => {
        if (next.has(i)) return
        brushed.delete(i)
        paint(i, `fill ${BRUSH_OUT_MS}ms ease, opacity ${BRUSH_OUT_MS}ms ease`)
      })
      if (cursor || brushed.size > 0) frame = requestAnimationFrame(brushTick)
    }

    const startBrush = () => {
      if (frame === null) frame = requestAnimationFrame(brushTick)
    }

    const pulseFrom = (center: number) => {
      const { x, y } = data.dots[center]
      data.dots.forEach((dot, i) => {
        const dist = Math.hypot(dot.x - x, dot.y - y)
        if (dist > PULSE_RADIUS) return
        const delay = (dist / PULSE_RADIUS) * PULSE_STAGGER_MS
        later(() => {
          pulsing.add(i)
          paint(i, 'fill 120ms ease, opacity 120ms ease')
        }, delay)
        later(() => {
          pulsing.delete(i)
          paint(i, 'fill 500ms ease, opacity 500ms ease')
        }, delay + PULSE_HOLD_MS + (1 - dist / PULSE_RADIUS) * 200)
      })
    }

    const shakeLoose = (center: number) => {
      const { x, y } = data.dots[center]
      const rootRect = root.getBoundingClientRect()
      const cluster = data.dots
        .map((dot, i) => ({ dot, i }))
        .filter(({ dot, i }) => !hidden.has(i) && (dot.x - x) ** 2 + (dot.y - y) ** 2 <= SHAKE_RADIUS_SQ)
        .sort(() => Math.random() - 0.5)
        .slice(0, SHAKE_MAX_DOTS)

      const falling = cluster.map(({ i }, order): FallingDot => {
        const rect = els[i].getBoundingClientRect()
        hidden.add(i)
        els[i].style.transition = 'opacity 60ms linear'
        els[i].style.opacity = '0'
        return {
          id: fallingId++,
          x: rect.left + rect.width / 2 - rootRect.left,
          y: rect.top + rect.height / 2 - rootRect.top,
          size: Math.max(1.4, rect.width),
          color: fillsRef.current[i],
          fall: 45 + Math.random() * 55,
          drift: -10 + Math.random() * 20,
          duration: 1000 + Math.random() * 600,
          delay: order * 35 + Math.random() * 60,
        }
      })
      if (falling.length === 0) return
      const ids = new Set(falling.map((dot) => dot.id))
      setFallingDots((prev) => [...prev, ...falling])
      later(() => setFallingDots((prev) => prev.filter((dot) => !ids.has(dot.id))), SHAKE_LIFETIME_MS)
      later(() => {
        cluster.forEach(({ i }) => {
          hidden.delete(i)
          paint(i, `fill 260ms ease, opacity ${REAPPEAR_MS}ms cubic-bezier(0.4, 0, 0.2, 1) ${Math.round(Math.random() * 500)}ms`)
        })
      }, SHAKE_HIDE_MS)
    }

    const onMove = (event: PointerEvent) => {
      cursor = { x: event.clientX, y: event.clientY }
      startBrush()
    }
    const onLeave = () => {
      cursor = null
    }
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      const local = toLocal(event.clientX, event.clientY)
      if (!local) return
      const hit = nearest(local)
      if (hit.index < 0 || hit.distSq > CLICK_HIT_SQ) return
      pulseFrom(hit.index)
      shakeLoose(hit.index)
    }

    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerleave', onLeave)
    host.addEventListener('pointerdown', onDown)
    return () => {
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      host.removeEventListener('pointerdown', onDown)
      timers.forEach((timer) => window.clearTimeout(timer))
      if (frame !== null) cancelAnimationFrame(frame)
    }
  }, [])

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
      ref={rootRef}
      className="santa-sleigh"
      style={
        {
          '--sleigh-p': String(progress),
          '--sleigh-top': `${pose.top}px`,
          '--sleigh-tilt': `${pose.tilt}deg`,
        } as CSSProperties
      }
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
              opacity={gradient && dot.o < 1 ? dot.o : undefined}
            />
          ))}
        </g>
      </svg>
      {fallingDots.map((dot) => (
        <span
          key={dot.id}
          className="santa-sleigh__fall"
          style={
            {
              left: `${dot.x}px`,
              top: `${dot.y}px`,
              width: `${dot.size}px`,
              height: `${dot.size}px`,
              background: dot.color,
              '--fall-distance': `${dot.fall}px`,
              '--fall-drift': `${dot.drift}px`,
              animationDuration: `${dot.duration}ms`,
              animationDelay: `${dot.delay}ms`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
