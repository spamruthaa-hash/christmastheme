import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import treeDots from '../../../assets/dot-matrix/note/tree-dots.json'
import {
  dotColor,
  dotOpacity,
  paletteColor,
  useDotGradient,
  useDotPalette,
  type DotPalette,
} from '../../../prototype/palette'
import './ContinuousTree.css'

/** Slow, soft continuous pulse — gentle breathe rather than a hard flash */
const LOOP_MS = 9600
const OPACITY_MIN = 0.7
const OPACITY_MAX = 1

// Shared with the login trees: hover brushes toward a deeper shade
const DEEP_HEX = '#132A8F'

// Brushing hover: soft Gaussian falloff, no hard edge, staggered response
const BRUSH_SIGMA = 10
const BRUSH_CUTOFF = 28
const BRUSH_STRENGTH = 0.95
const BRUSH_IN_MS = 170
const BRUSH_OUT_MS = 650

// Click: darken the dot, ripple 2–3 dots outward
const PULSE_DOTS = 2.6
const PULSE_BAND_DOTS = 1.1
const PULSE_MS = 640
const PULSE_STRENGTH = 0.6
const CENTER_MS = 900
const CENTER_STRENGTH = 0.9
const HIT_DOTS = 2.2

// Click: a few dots shake loose and fall like snow, then fade back in
const SHAKE_DOTS = 1.9
const SHAKE_MAX_DOTS = 7
const SHAKE_HIDE_MS = 2600
const SHAKE_LIFETIME_MS = 2000
const REAPPEAR_MS = 1600
const REAPPEAR_STAGGER_MS = 500

// Drag: knock snow off every ~2 dots travelled
const DRAG_HIT_DOTS = 2

/** Sparks ripple outward from each burst centre, with a quick random glint */
const SPARK_PERIOD_MS = 1500
const SPARK_WAVELENGTH = 22
const SPARK_MIN = 0.55
const SPARK_CORE = 14
const GLINT_PERIOD_MS = 2300
const GLINT_WINDOW = 0.07

type Rgb = { r: number; g: number; b: number }
type PointerPoint = { x: number; y: number }

export type DotArtwork = {
  width: number
  height: number
  radius: number
  dots: { x: number; y: number; r: number; g: number; b: number; a: number; phase: number }[]
}

type ContinuousTreeProps = {
  artwork?: DotArtwork
  className?: string
  /** Burst origins for the sparkle motion; sparks travel outward from these */
  sparkCenters?: PointerPoint[]
  /** Hold every dot at its own tone instead of the slow breathing pulse */
  steady?: boolean
}

type ArtDot = Rgb & {
  x: number
  y: number
  alpha: number
  phase: number
  seed: number
  brush: number
  hiddenUntil: number
  reappearDelay: number
}

type Pulse = {
  startedAt: number
  center: ArtDot
  neighbors: { dot: ArtDot; dist: number }[]
}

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

function toHex(rgb: Rgb): string {
  return `#${[rgb.r, rgb.g, rgb.b]
    .map((value) => Math.round(value).toString(16).padStart(2, '0'))
    .join('')}`
}

function toPaletteRgb(rgb: Rgb, palette: DotPalette): Rgb {
  return hexToRgb(paletteColor(toHex(rgb), palette))
}

function hexToRgb(hex: string): Rgb {
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  }
}

function sampleOpacity(phase: number, loopT: number) {
  const local = (loopT - phase * 0.75 + 1) % 1
  const wave = 0.5 - 0.5 * Math.cos(local * Math.PI * 2)
  return OPACITY_MIN + (OPACITY_MAX - OPACITY_MIN) * wave
}

function sampleSparkOpacity(dist: number, phase: number, now: number) {
  if (dist <= SPARK_CORE) {
    return 0.82 + 0.18 * Math.sin(now / 90 + phase * 12)
  }
  const travel = dist / SPARK_WAVELENGTH - now / SPARK_PERIOD_MS + phase * 0.35
  const wave = 0.5 + 0.5 * Math.cos(travel * Math.PI * 2)
  let opacity = SPARK_MIN + (1 - SPARK_MIN) * wave * wave
  const glint = (now / GLINT_PERIOD_MS + phase * 7.31) % 1
  if (glint < GLINT_WINDOW) {
    opacity = Math.max(opacity, 1 - glint / GLINT_WINDOW)
  }
  return opacity
}

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
}

function getCanvasPoint(
  event: ReactPointerEvent<HTMLCanvasElement>,
  canvas: HTMLCanvasElement,
  artwork: DotArtwork,
): PointerPoint {
  const rect = canvas.getBoundingClientRect()
  return {
    x: ((event.clientX - rect.left) * artwork.width) / rect.width,
    y: ((event.clientY - rect.top) * artwork.height) / rect.height,
  }
}

export default function ContinuousTree({
  artwork = treeDots,
  className = 'dm-note__tree',
  sparkCenters,
  steady = false,
}: ContinuousTreeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hoverRef = useRef<PointerPoint | null>(null)
  const dotsRef = useRef<ArtDot[]>([])
  const pulsesRef = useRef<Pulse[]>([])
  const draggingRef = useRef(false)
  const lastDragHitRef = useRef<PointerPoint | null>(null)
  const fallingIdRef = useRef(0)
  const timersRef = useRef<number[]>([])
  const [fallingDots, setFallingDots] = useState<FallingDot[]>([])
  const palette = useDotPalette()
  const gradient = useDotGradient()
  const spacing = artwork.radius * 2.7

  useEffect(
    () => () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer))
      timersRef.current = []
    },
    [],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { width, height, dots, radius } = artwork
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const deep = toPaletteRgb(hexToRgb(DEEP_HEX), palette)

    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    dotsRef.current = dots.map((dot) => ({
      ...hexToRgb(dotColor(toHex(dot), palette, gradient)),
      x: dot.x,
      y: dot.y,
      alpha: dotOpacity(dot.a, gradient),
      phase: dot.phase,
      seed: (Math.sin(dot.x * 12.989 + dot.y * 78.233) + 1) / 2,
      brush: 0,
      hiddenUntil: 0,
      reappearDelay: 0,
    }))
    pulsesRef.current = []

    const sparkDist = sparkCenters?.length
      ? dots.map((dot) =>
          Math.min(...sparkCenters.map((c) => Math.hypot(dot.x - c.x, dot.y - c.y))),
        )
      : []

    const pulseLevels = (now: number) => {
      const levels = new Map<ArtDot, number>()
      pulsesRef.current = pulsesRef.current.filter(
        (pulse) => now - pulse.startedAt < Math.max(PULSE_MS, CENTER_MS),
      )
      const ringMax = PULSE_DOTS * spacing
      const band = PULSE_BAND_DOTS * spacing
      for (const pulse of pulsesRef.current) {
        const elapsed = now - pulse.startedAt
        const t = Math.min(1, elapsed / PULSE_MS)
        const ring = t * ringMax
        const fade = Math.pow(1 - t, 1.2)
        for (const { dot, dist } of pulse.neighbors) {
          const wave =
            Math.max(0, 1 - Math.abs(dist - ring) / band) * fade * PULSE_STRENGTH
          if (wave > (levels.get(dot) ?? 0)) levels.set(dot, wave)
        }
        const centerT = Math.min(1, elapsed / CENTER_MS)
        const centerLevel = CENTER_STRENGTH * (1 - centerT * centerT)
        if (centerLevel > (levels.get(pulse.center) ?? 0)) {
          levels.set(pulse.center, centerLevel)
        }
      }
      return levels
    }

    let lastNow = performance.now()

    const draw = (now: number, loopT: number) => {
      const dt = Math.min(64, now - lastNow)
      lastNow = now
      const hover = hoverRef.current
      const levels = pulseLevels(now)
      const sigma2 = 2 * BRUSH_SIGMA * BRUSH_SIGMA
      const cutoffSq = BRUSH_CUTOFF * BRUSH_CUTOFF

      ctx.clearRect(0, 0, width, height)

      const artDots = dotsRef.current
      for (let i = 0; i < artDots.length; i += 1) {
        const dot = artDots[i]

        let reveal = 1
        if (dot.hiddenUntil) {
          const since = now - dot.hiddenUntil - dot.reappearDelay
          if (since < 0) continue
          reveal = easeInOut(Math.min(1, since / REAPPEAR_MS))
          if (reveal >= 1) dot.hiddenUntil = 0
        }

        let target = 0
        if (hover) {
          const dx = dot.x - hover.x
          const dy = dot.y - hover.y
          const distSq = dx * dx + dy * dy
          if (distSq <= cutoffSq) target = Math.exp(-distSq / sigma2)
        }
        if (target !== dot.brush) {
          const rising = target > dot.brush
          const tau = (rising ? BRUSH_IN_MS : BRUSH_OUT_MS) * (0.7 + dot.seed * 0.6)
          dot.brush += (target - dot.brush) * Math.min(1, dt / tau)
          if (Math.abs(target - dot.brush) < 0.005) dot.brush = target
        }

        const mix = Math.min(
          1,
          Math.max(dot.brush * BRUSH_STRENGTH, levels.get(dot) ?? 0),
        )
        const r = Math.round(dot.r + (deep.r - dot.r) * mix)
        const g = Math.round(dot.g + (deep.g - dot.g) * mix)
        const b = Math.round(dot.b + (deep.b - dot.b) * mix)

        let opacity = steady
          ? 1
          : reducedMotion
            ? (OPACITY_MIN + OPACITY_MAX) / 2
            : sparkDist.length
              ? sampleSparkOpacity(sparkDist[i], dot.phase, now)
              : sampleOpacity(dot.phase, loopT)
        opacity = Math.min(1, opacity + mix * 0.3)

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${opacity * dot.alpha * reveal})`
        ctx.beginPath()
        ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    if (reducedMotion) {
      draw(performance.now(), 0.5)
      return
    }

    let frame = 0
    const startedAt = performance.now()

    const tick = (now: number) => {
      draw(now, ((now - startedAt) % LOOP_MS) / LOOP_MS)
      frame = window.requestAnimationFrame(tick)
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [artwork, sparkCenters, palette, gradient, spacing, steady])

  const later = (fn: () => void, ms: number) => {
    const timer = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== timer)
      fn()
    }, ms)
    timersRef.current.push(timer)
  }

  const shakeLooseSnow = (center: ArtDot) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const scale = canvas.getBoundingClientRect().width / artwork.width
    const now = performance.now()
    const reach = (SHAKE_DOTS * spacing) ** 2

    const cluster = dotsRef.current
      .filter((dot) => {
        if (dot.hiddenUntil) return false
        const dx = dot.x - center.x
        const dy = dot.y - center.y
        return dx * dx + dy * dy <= reach
      })
      .sort(() => Math.random() - 0.5)
      .slice(0, SHAKE_MAX_DOTS)
    if (cluster.length === 0) return

    const falling: FallingDot[] = cluster.map((dot, index) => {
      dot.hiddenUntil = now + SHAKE_HIDE_MS
      dot.reappearDelay = Math.random() * REAPPEAR_STAGGER_MS
      return {
        id: fallingIdRef.current++,
        x: dot.x * scale,
        y: dot.y * scale,
        size: Math.max(1.4, artwork.radius * 2 * scale),
        color: `rgba(${dot.r}, ${dot.g}, ${dot.b}, ${dot.alpha})`,
        fall: 35 + Math.random() * 45,
        drift: -8 + Math.random() * 16,
        duration: 1000 + Math.random() * 600,
        delay: index * 35 + Math.random() * 60,
      }
    })

    const ids = new Set(falling.map((dot) => dot.id))
    setFallingDots((prev) => [...prev, ...falling])
    later(() => {
      setFallingDots((prev) => prev.filter((dot) => !ids.has(dot.id)))
    }, SHAKE_LIFETIME_MS)
  }

  const knockSnowAt = (point: PointerPoint) => {
    let center: ArtDot | null = null
    let bestSq = (HIT_DOTS * spacing) ** 2
    for (const dot of dotsRef.current) {
      if (dot.hiddenUntil) continue
      const dx = dot.x - point.x
      const dy = dot.y - point.y
      const distSq = dx * dx + dy * dy
      if (distSq <= bestSq) {
        bestSq = distSq
        center = dot
      }
    }
    if (!center) return false

    const reach = (PULSE_DOTS + PULSE_BAND_DOTS) * spacing
    const neighbors = dotsRef.current
      .map((dot) => ({ dot, dist: Math.hypot(dot.x - center.x, dot.y - center.y) }))
      .filter(({ dot, dist }) => dot !== center && dist <= reach)

    pulsesRef.current.push({ startedAt: performance.now(), center, neighbors })
    shakeLooseSnow(center)
    return true
  }

  const endDrag = () => {
    draggingRef.current = false
    lastDragHitRef.current = null
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const point = getCanvasPoint(event, canvas, artwork)
    hoverRef.current = point

    if (!draggingRef.current) return
    if (!(event.buttons & 1)) {
      endDrag()
      return
    }
    const last = lastDragHitRef.current
    if (last && (point.x - last.x) ** 2 + (point.y - last.y) ** 2 < (DRAG_HIT_DOTS * spacing) ** 2) {
      return
    }
    if (knockSnowAt(point)) lastDragHitRef.current = point
  }

  const handlePointerLeave = () => {
    hoverRef.current = null
    endDrag()
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0) return
    const canvas = canvasRef.current
    if (!canvas) return
    draggingRef.current = true
    lastDragHitRef.current = null
    const point = getCanvasPoint(event, canvas, artwork)
    if (knockSnowAt(point)) lastDragHitRef.current = point
  }

  return (
    <div className="dot-art">
      <canvas
        ref={canvasRef}
        className={className}
        width={artwork.width}
        height={artwork.height}
        aria-hidden="true"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      />
      {fallingDots.length > 0 ? (
        <div className="dot-art__falling" aria-hidden="true">
          {fallingDots.map((dot) => (
            <span
              key={dot.id}
              className="dot-art__falling-dot"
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
      ) : null}
    </div>
  )
}
