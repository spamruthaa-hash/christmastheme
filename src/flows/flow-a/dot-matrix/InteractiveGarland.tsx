import { useEffect, useRef, useState, type CSSProperties } from 'react'
import garlandSvg from '../../../assets/dot-matrix/dashboard/garland.svg?raw'
import {
  dotColor,
  dotOpacity,
  mix,
  paletteColor,
  useDotGradient,
  useDotPalette,
} from '../../../prototype/palette'

// Same feel as the login trees (LoginAmbiance); distances scale with the artwork's dot grid
const HEX_FILL = /^#[0-9a-f]{6}$/i
const DEEP_FILL = '#132A8F'

const BRUSH_IN_MS = 160
const BRUSH_OUT_MS = 700
const BRUSH_STAGGER_MS = 30

const PULSE_MS = 640
const PULSE_STRENGTH = 0.6
const CENTER_MS = 900
const CENTER_STRENGTH = 0.9

const SHAKE_MAX_DOTS = 7
const SHAKE_HIDE_MS = 2600
const SHAKE_LIFETIME_MS = 2000
const REAPPEAR_MS = 1600
const REAPPEAR_STAGGER_MS = 500

type InteractiveGarlandProps = {
  svg?: string
  className?: string
  artClassName?: string
  /** Distance between neighbouring dots, in the SVG's own units */
  dotSpacing?: number
  dotDiameter?: number
}

type Dot = {
  el: SVGPathElement
  origFill: string
  baseFill: string
  opacity: number
  x: number
  y: number
  seed: number
  brush: number
  pulse: number
  hidden: boolean
}

type Point = { x: number; y: number }

type Pulse = {
  startedAt: number
  center: Dot
  neighbors: { dot: Dot; dist: number }[]
}

type FallingDot = {
  id: number
  x: number
  y: number
  size: number
  color: string
  opacity: number
  fall: number
  drift: number
  duration: number
  delay: number
}

function pathCenter(d: string): Point | null {
  const nums = d.match(/[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/g)
  if (!nums || nums.length < 4) return null
  const values = nums.map(Number)
  let sx = 0
  let sy = 0
  let count = 0
  for (let i = 0; i + 1 < values.length; i += 2) {
    sx += values[i]
    sy += values[i + 1]
    count += 1
  }
  return count ? { x: sx / count, y: sy / count } : null
}

function fillTransition(durationMs: number, delayMs: number): string {
  return `fill ${durationMs}ms ease ${delayMs}ms, opacity ${REAPPEAR_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`
}

// The garland's dots are translucent, so hovered dots also go fully opaque to read as dark
function brushTransition(durationMs: number, delayMs: number): string {
  return `fill ${durationMs}ms ease ${delayMs}ms, opacity ${durationMs}ms ease ${delayMs}ms`
}

export default function InteractiveGarland({
  svg: artSvg = garlandSvg,
  className = 'dm-dash__garland',
  artClassName = 'dm-dash__garland-art',
  dotSpacing = 6.3,
  dotDiameter = 2.31,
}: InteractiveGarlandProps = {}) {
  const BRUSH_CUTOFF = dotSpacing * 4
  const BRUSH_CUTOFF_SQ = BRUSH_CUTOFF * BRUSH_CUTOFF
  const CLICK_HIT_SQ = (dotSpacing * 1.6) ** 2
  const PULSE_RADIUS = dotSpacing * 2.6
  const PULSE_BAND = dotSpacing * 1.1
  const SHAKE_RADIUS_SQ = (dotSpacing * 1.9) ** 2
  const DRAG_HIT_SPACING_SQ = (dotSpacing * 2) ** 2
  const DOT_DIAMETER = dotDiameter

  const palette = useDotPalette()
  const gradient = useDotGradient()
  const wrapRef = useRef<HTMLDivElement>(null)
  const dotsRef = useRef<Dot[]>([])
  const brushedRef = useRef<Set<Dot>>(new Set())
  const brushPointRef = useRef<Point | null>(null)
  const brushFrameRef = useRef<number | null>(null)
  const pulsesRef = useRef<Pulse[]>([])
  const pulsedRef = useRef<Set<Dot>>(new Set())
  const pulseFrameRef = useRef<number | null>(null)
  const deepFillRef = useRef(DEEP_FILL)
  const draggingRef = useRef(false)
  const lastDragHitRef = useRef<Point | null>(null)
  const timersRef = useRef<number[]>([])
  const fallingIdRef = useRef(0)
  const [fallingDots, setFallingDots] = useState<FallingDot[]>([])

  // Index the dots once; colour changes are applied per dot so the index stays valid
  useEffect(() => {
    const svg = wrapRef.current?.querySelector('svg')
    if (!svg) return
    const indexed: Dot[] = []
    svg.querySelectorAll('path').forEach((path) => {
      const origFill = path.getAttribute('fill') ?? ''
      const d = path.getAttribute('d')
      if (!HEX_FILL.test(origFill) || !d) return
      const center = pathCenter(d)
      if (!center) return
      indexed.push({
        el: path,
        origFill,
        baseFill: origFill,
        opacity: Number(path.getAttribute('opacity') ?? 1),
        x: center.x,
        y: center.y,
        seed: (Math.sin(center.x * 12.989 + center.y * 78.233) + 1) / 2,
        brush: 0,
        pulse: 0,
        hidden: false,
      })
    })
    dotsRef.current = indexed
    return () => {
      dotsRef.current = []
    }
  }, [])

  const restingFill = (dot: Dot) =>
    dot.brush > 0 ? deepFillRef.current : dot.baseFill

  useEffect(() => {
    deepFillRef.current = paletteColor(DEEP_FILL, palette)
    for (const dot of dotsRef.current) {
      dot.baseFill = dotColor(dot.origFill, palette, gradient)
      dot.el.setAttribute('opacity', String(dotOpacity(dot.opacity, gradient)))
      dot.el.style.transition = fillTransition(400, 0)
      dot.el.style.fill = restingFill(dot)
    }
  }, [palette, gradient])

  useEffect(() => {
    const wrap = wrapRef.current
    const svg = wrap?.querySelector('svg')
    const host = wrap?.closest<HTMLElement>('.dm-dash__main')
    if (!wrap || !svg || !host) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const later = (fn: () => void, ms: number) => {
      const timer = window.setTimeout(() => {
        timersRef.current = timersRef.current.filter((t) => t !== timer)
        fn()
      }, ms)
      timersRef.current.push(timer)
    }

    const toSvg = (event: PointerEvent): Point | null => {
      const ctm = svg.getScreenCTM()
      if (!ctm) return null
      const point = svg.createSVGPoint()
      point.x = event.clientX
      point.y = event.clientY
      const local = point.matrixTransform(ctm.inverse())
      return { x: local.x, y: local.y }
    }

    const applyBrush = (cursor: Point | null) => {
      const next = new Set<Dot>()
      if (cursor) {
        for (const dot of dotsRef.current) {
          const dx = dot.x - cursor.x
          const dy = dot.y - cursor.y
          const distSq = dx * dx + dy * dy
          if (distSq > BRUSH_CUTOFF_SQ) continue
          next.add(dot)
          if (dot.brush === 1) continue
          dot.brush = 1
          if (dot.pulse > 0) continue
          const delay = Math.round((Math.sqrt(distSq) / BRUSH_CUTOFF) * BRUSH_STAGGER_MS)
          dot.el.style.transition = brushTransition(BRUSH_IN_MS, delay)
          dot.el.style.fill = restingFill(dot)
          if (!dot.hidden) dot.el.style.opacity = '1'
        }
      }
      brushedRef.current.forEach((dot) => {
        if (next.has(dot)) return
        dot.brush = 0
        if (dot.pulse > 0) return
        dot.el.style.transition = brushTransition(BRUSH_OUT_MS, Math.round(dot.seed * 120))
        dot.el.style.fill = restingFill(dot)
        if (!dot.hidden) dot.el.style.opacity = ''
      })
      brushedRef.current = next
    }

    const scheduleBrush = (cursor: Point | null) => {
      brushPointRef.current = cursor
      if (brushFrameRef.current !== null) return
      brushFrameRef.current = requestAnimationFrame(() => {
        brushFrameRef.current = null
        applyBrush(brushPointRef.current)
      })
    }

    const runPulses = () => {
      if (pulseFrameRef.current !== null) return
      const tick = (now: number) => {
        const levels = new Map<Dot, number>()
        pulsesRef.current = pulsesRef.current.filter(
          (pulse) => now - pulse.startedAt < Math.max(PULSE_MS, CENTER_MS),
        )
        for (const pulse of pulsesRef.current) {
          const elapsed = now - pulse.startedAt
          const t = Math.min(1, elapsed / PULSE_MS)
          const ring = t * PULSE_RADIUS
          const fade = Math.pow(1 - t, 1.2)
          for (const { dot, dist } of pulse.neighbors) {
            const wave =
              Math.max(0, 1 - Math.abs(dist - ring) / PULSE_BAND) * fade * PULSE_STRENGTH
            if (wave > (levels.get(dot) ?? 0)) levels.set(dot, wave)
          }
          const centerT = Math.min(1, elapsed / CENTER_MS)
          const centerLevel = CENTER_STRENGTH * (1 - centerT * centerT)
          if (centerLevel > (levels.get(pulse.center) ?? 0)) {
            levels.set(pulse.center, centerLevel)
          }
        }

        levels.forEach((level, dot) => {
          dot.pulse = level
          dot.el.style.transition = `opacity ${REAPPEAR_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`
          dot.el.style.fill = mix(restingFill(dot), deepFillRef.current, level)
          pulsedRef.current.add(dot)
        })
        pulsedRef.current.forEach((dot) => {
          if (levels.has(dot)) return
          dot.pulse = 0
          dot.el.style.transition = fillTransition(260, 0)
          dot.el.style.fill = restingFill(dot)
          pulsedRef.current.delete(dot)
        })

        pulseFrameRef.current =
          pulsesRef.current.length > 0 || pulsedRef.current.size > 0
            ? requestAnimationFrame(tick)
            : null
      }
      pulseFrameRef.current = requestAnimationFrame(tick)
    }

    const shakeLoose = (center: Dot) => {
      const ctm = svg.getScreenCTM()
      if (!ctm) return
      const rect = wrap.getBoundingClientRect()
      const cluster = dotsRef.current
        .filter((dot) => {
          if (dot.hidden) return false
          const dx = dot.x - center.x
          const dy = dot.y - center.y
          return dx * dx + dy * dy <= SHAKE_RADIUS_SQ
        })
        .sort(() => Math.random() - 0.5)
        .slice(0, SHAKE_MAX_DOTS)
      if (cluster.length === 0) return

      const size = Math.max(1.4, DOT_DIAMETER * Math.abs(ctm.a))
      const falling = cluster.map((dot, index): FallingDot => {
        dot.hidden = true
        dot.el.style.transition = 'opacity 60ms linear'
        dot.el.style.opacity = '0'
        return {
          id: fallingIdRef.current++,
          x: ctm.a * dot.x + ctm.e - rect.left,
          y: ctm.d * dot.y + ctm.f - rect.top,
          size,
          color: dot.baseFill,
          opacity: dot.opacity,
          fall: 45 + Math.random() * 55,
          drift: -10 + Math.random() * 20,
          duration: 1000 + Math.random() * 600,
          delay: index * 35 + Math.random() * 60,
        }
      })
      const ids = new Set(falling.map((dot) => dot.id))
      setFallingDots((prev) => [...prev, ...falling])

      later(() => {
        setFallingDots((prev) => prev.filter((dot) => !ids.has(dot.id)))
      }, SHAKE_LIFETIME_MS)

      later(() => {
        for (const dot of cluster) {
          dot.hidden = false
          const delay = Math.round(Math.random() * REAPPEAR_STAGGER_MS)
          dot.el.style.transition = `fill 260ms ease, opacity ${REAPPEAR_MS}ms cubic-bezier(0.4, 0, 0.2, 1) ${delay}ms`
          dot.el.style.opacity = dot.brush > 0 ? '1' : ''
        }
      }, SHAKE_HIDE_MS)
    }

    const knockAt = (cursor: Point) => {
      let center: Dot | null = null
      let bestSq = Infinity
      for (const dot of dotsRef.current) {
        const distSq = (dot.x - cursor.x) ** 2 + (dot.y - cursor.y) ** 2
        if (distSq < bestSq) {
          bestSq = distSq
          center = dot
        }
      }
      if (!center || bestSq > CLICK_HIT_SQ) return false
      const hit = center
      const neighbors = dotsRef.current
        .map((dot) => ({ dot, dist: Math.hypot(dot.x - hit.x, dot.y - hit.y) }))
        .filter(({ dot, dist }) => dot !== hit && dist <= PULSE_RADIUS + PULSE_BAND)
      pulsesRef.current.push({ startedAt: performance.now(), center: hit, neighbors })
      runPulses()
      shakeLoose(hit)
      return true
    }

    const endDrag = () => {
      draggingRef.current = false
      lastDragHitRef.current = null
    }

    const onMove = (event: PointerEvent) => {
      const cursor = toSvg(event)
      scheduleBrush(cursor)
      if (!draggingRef.current || !cursor) return
      if (!(event.buttons & 1)) {
        endDrag()
        return
      }
      const last = lastDragHitRef.current
      if (last && (cursor.x - last.x) ** 2 + (cursor.y - last.y) ** 2 < DRAG_HIT_SPACING_SQ) {
        return
      }
      if (knockAt(cursor)) lastDragHitRef.current = cursor
    }

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      draggingRef.current = true
      lastDragHitRef.current = null
      const cursor = toSvg(event)
      if (cursor && knockAt(cursor)) lastDragHitRef.current = cursor
    }

    const onLeave = () => {
      scheduleBrush(null)
      endDrag()
    }

    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerdown', onDown)
    host.addEventListener('pointerup', endDrag)
    host.addEventListener('pointercancel', endDrag)
    host.addEventListener('pointerleave', onLeave)
    return () => {
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerdown', onDown)
      host.removeEventListener('pointerup', endDrag)
      host.removeEventListener('pointercancel', endDrag)
      host.removeEventListener('pointerleave', onLeave)
      timersRef.current.forEach((timer) => window.clearTimeout(timer))
      timersRef.current = []
      if (pulseFrameRef.current !== null) cancelAnimationFrame(pulseFrameRef.current)
      if (brushFrameRef.current !== null) cancelAnimationFrame(brushFrameRef.current)
      pulseFrameRef.current = null
      brushFrameRef.current = null
    }
  }, [])

  return (
    <div ref={wrapRef} className={className} aria-hidden="true">
      <div className={artClassName} dangerouslySetInnerHTML={{ __html: artSvg }} />
      {fallingDots.length > 0 ? (
        <div className="dm-dash__garland-falling">
          {fallingDots.map((dot) => (
            <span
              key={dot.id}
              className="dm-dash__garland-fall"
              style={
                {
                  left: `${dot.x}px`,
                  top: `${dot.y}px`,
                  width: `${dot.size}px`,
                  height: `${dot.size}px`,
                  background: dot.color,
                  '--fall-opacity': dot.opacity,
                  '--fall-distance': `${dot.fall}px`,
                  '--fall-drift': `${dot.drift}px`,
                  animationDuration: `${dot.duration}ms`,
                  animationDelay: `${dot.delay}ms`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
