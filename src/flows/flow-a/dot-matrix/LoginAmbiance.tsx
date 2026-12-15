import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import winterSvg from '../../../assets/dot-matrix/login/winter-vector.svg?raw'
import starsSvg from '../../../assets/dot-matrix/login/stars.svg?raw'
import {
  dotColor,
  dotOpacity,
  paletteColor,
  useDotGradient,
  useDotPalette,
} from '../../../prototype/palette'

const HEX_FILL = /^#[0-9a-f]{6}$/i
const SNOW_DOT_FILL = '#B3C3FE'
const CANVAS_DOT_FILL = '#EBEEFF'
const DEEP_FILL = '#132A8F'
const ILLUSTRATION_DOT_SIZE_SVG = 1.63
const TREE_DOT_DIAMETER_SVG = 1.76
const DOT_SPACING = 4.8

// Hover: crisp dark circle ~8 dots across
const BRUSH_CUTOFF = DOT_SPACING * 4
const BRUSH_CUTOFF_SQ = BRUSH_CUTOFF * BRUSH_CUTOFF
const BRUSH_STRENGTH = 1
const BRUSH_IN_MS = 160
const BRUSH_OUT_MS = 700
const BRUSH_STAGGER_MS = 30
const NEAR_TREES_SQ = 20 * 20

// Click: darken the dot, ripple 2–3 dots outward
const CLICK_HIT_SQ = (DOT_SPACING * 1.6) ** 2
const PULSE_RADIUS = DOT_SPACING * 2.6
const PULSE_BAND = DOT_SPACING * 1.1
const PULSE_MS = 640
const PULSE_STRENGTH = 0.6
const CENTER_MS = 900
const CENTER_STRENGTH = 0.9

// Click: a few dots shake loose and fall like snow
const SHAKE_RADIUS_SQ = (DOT_SPACING * 1.9) ** 2
const SHAKE_MAX_DOTS = 7
const SHAKE_HIDE_MS = 2600
const SHAKE_LIFETIME_MS = 2000
const REAPPEAR_MS = 1600
const REAPPEAR_STAGGER_MS = 500

// Drag: knock snow off every ~2 dots travelled across the foliage
const DRAG_HIT_SPACING_SQ = (DOT_SPACING * 2) ** 2

const TRAIL_SPACING_PX = 7
const TRAIL_LIFETIME_MS = 1400
const TRAIL_MAX_POINTS = 80
const SNOWFLAKE_COUNT = 150
// Share of flakes drawn in the deeper blue so the snowfall reads clearly on the pale background
const DEEP_FLAKE_SHARE = 0.4
const DEEP_FLAKE_FILL = '#8DA2F5'

type Snowflake = {
  id: number
  left: number
  size: number
  duration: number
  delay: number
  drift: number
  endAt: number
  opacity: number
  deep: boolean
}

type DotIndex = {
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

type Pulse = {
  startedAt: number
  center: DotIndex
  neighbors: { dot: DotIndex; dist: number }[]
}

type PointerSvgPoint = {
  x: number
  y: number
}

type TrailPoint = {
  id: number
  x: number
  y: number
  bornAt: number
}

type CanvasCursorState = {
  visible: boolean
  x: number
  y: number
  dotSize: number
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

function createSnowflakes(count: number): Snowflake[] {
  return Array.from({ length: count }, (_, id) => ({
    id,
    left: Math.random() * 100,
    size: 2.2 + Math.random() * 3,
    duration: 12 + Math.random() * 10,
    delay: Math.random() * -22,
    drift: -24 + Math.random() * 48,
    endAt: 55 + Math.random() * 25,
    opacity: 0.5 + Math.random() * 0.4,
    deep: Math.random() < DEEP_FLAKE_SHARE,
  }))
}

function pathCenter(d: string): { x: number; y: number } | null {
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
  if (!count) return null
  return { x: sx / count, y: sy / count }
}

function withPreserveAspectRatio(svgMarkup: string): string {
  if (svgMarkup.includes('preserveAspectRatio=')) return svgMarkup
  return svgMarkup.replace(
    '<svg',
    '<svg preserveAspectRatio="xMidYMax slice"',
  )
}

function fillTransition(durationMs: number, delayMs: number): string {
  return `fill ${durationMs}ms ease ${delayMs}ms, opacity ${REAPPEAR_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`
}

export default function LoginAmbiance() {
  const palette = useDotPalette()
  const gradient = useDotGradient()
  const layerRef = useRef<HTMLDivElement>(null)
  const winterRef = useRef<HTMLDivElement>(null)
  const starsRef = useRef<HTMLDivElement>(null)
  const dotsRef = useRef<DotIndex[]>([])
  const brushedRef = useRef<Set<DotIndex>>(new Set())
  const pulsesRef = useRef<Pulse[]>([])
  const pulsedRef = useRef<Set<DotIndex>>(new Set())
  const pulseFrameRef = useRef<number | null>(null)
  const brushFrameRef = useRef<number | null>(null)
  const brushPointRef = useRef<PointerSvgPoint | null>(null)
  const deepFillRef = useRef(DEEP_FILL)
  const trailRef = useRef<TrailPoint[]>([])
  const trailIdRef = useRef(0)
  const lastTrailScreenRef = useRef<{ x: number; y: number } | null>(null)
  const trailRafRef = useRef<number | null>(null)
  const fallingIdRef = useRef(0)
  const timersRef = useRef<number[]>([])
  const draggingRef = useRef(false)
  const lastDragHitRef = useRef<PointerSvgPoint | null>(null)
  const [fallingDots, setFallingDots] = useState<FallingDot[]>([])
  const [reducedMotion, setReducedMotion] = useState(false)
  const [nowMs, setNowMs] = useState(() => performance.now())
  const [canvasCursor, setCanvasCursor] = useState<CanvasCursorState>({
    visible: false,
    x: 0,
    y: 0,
    dotSize: ILLUSTRATION_DOT_SIZE_SVG,
  })
  const snowflakes = useMemo(() => createSnowflakes(SNOWFLAKE_COUNT), [])
  const winterMarkup = useMemo(() => withPreserveAspectRatio(winterSvg), [])
  const starsMarkup = useMemo(() => withPreserveAspectRatio(starsSvg), [])

  const later = (fn: () => void, ms: number) => {
    const timer = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== timer)
      fn()
    }, ms)
    timersRef.current.push(timer)
  }

  const restingFill = (dot: DotIndex) =>
    dot.brush > 0
      ? mixHex(dot.baseFill, deepFillRef.current, dot.brush * BRUSH_STRENGTH)
      : dot.baseFill

  const getRenderedDotSize = () => {
    const svg = winterRef.current?.querySelector('svg')
    const ctm = svg?.getScreenCTM()
    if (!ctm) return ILLUSTRATION_DOT_SIZE_SVG
    const scale = (Math.abs(ctm.a) + Math.abs(ctm.d)) / 2
    return Math.max(1.4, ILLUSTRATION_DOT_SIZE_SVG * scale)
  }

  const clearCanvasTrail = () => {
    trailRef.current = []
    lastTrailScreenRef.current = null
    setCanvasCursor((prev) =>
      prev.visible ? { ...prev, visible: false } : prev,
    )
  }

  useEffect(() => {
    if (reducedMotion) {
      clearCanvasTrail()
      return
    }

    const tick = (time: number) => {
      const cutoff = time - TRAIL_LIFETIME_MS
      const before = trailRef.current.length
      trailRef.current = trailRef.current.filter((point) => point.bornAt >= cutoff)
      if (trailRef.current.length !== before || canvasCursor.visible) {
        setNowMs(time)
      }
      trailRafRef.current = requestAnimationFrame(tick)
    }

    trailRafRef.current = requestAnimationFrame(tick)
    return () => {
      if (trailRafRef.current !== null) {
        cancelAnimationFrame(trailRafRef.current)
      }
    }
  }, [reducedMotion, canvasCursor.visible])

  useEffect(
    () => () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer))
      timersRef.current = []
      if (pulseFrameRef.current !== null) cancelAnimationFrame(pulseFrameRef.current)
      if (brushFrameRef.current !== null) cancelAnimationFrame(brushFrameRef.current)
    },
    [],
  )

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const svg = winterRef.current?.querySelector('svg')
    if (!svg) return

    const indexed: DotIndex[] = []
    svg.querySelectorAll('path').forEach((path) => {
      const origFill = path.getAttribute('fill') ?? ''
      if (!HEX_FILL.test(origFill)) return
      const d = path.getAttribute('d')
      if (!d) return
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
  }, [winterMarkup])

  // Recolour every artwork layer when the palette or gradient style changes
  useEffect(() => {
    deepFillRef.current = paletteColor(DEEP_FILL, palette)

    for (const dot of dotsRef.current) {
      dot.baseFill = dotColor(dot.origFill, palette, gradient)
      dot.el.setAttribute('opacity', String(dotOpacity(dot.opacity, gradient)))
      dot.el.style.transition = fillTransition(400, 0)
      dot.el.style.fill = restingFill(dot)
    }

    starsRef.current?.querySelectorAll('path').forEach((path) => {
      const orig = path.dataset.origFill ?? path.getAttribute('fill') ?? ''
      if (!HEX_FILL.test(orig)) return
      path.dataset.origFill = orig
      path.dataset.origOpacity ??= path.getAttribute('opacity') ?? '1'
      path.setAttribute('fill', dotColor(orig, palette, gradient))
      path.setAttribute(
        'opacity',
        String(dotOpacity(Number(path.dataset.origOpacity), gradient)),
      )
    })
  }, [palette, gradient, winterMarkup, starsMarkup])

  const getSvgPoint = (
    event: ReactPointerEvent<HTMLDivElement>,
  ): PointerSvgPoint | null => {
    const svg = winterRef.current?.querySelector('svg')
    if (!svg) return null
    const ctm = svg.getScreenCTM()
    if (!ctm) return null
    const point = svg.createSVGPoint()
    point.x = event.clientX
    point.y = event.clientY
    const cursor = point.matrixTransform(ctm.inverse())
    return { x: cursor.x, y: cursor.y }
  }

  const applyBrush = (cursor: PointerSvgPoint | null) => {
    const next = new Set<DotIndex>()

    if (cursor) {
      for (const dot of dotsRef.current) {
        const dx = dot.x - cursor.x
        const dy = dot.y - cursor.y
        const distSq = dx * dx + dy * dy
        if (distSq > BRUSH_CUTOFF_SQ) continue

        const level = 1
        next.add(dot)
        if (level === dot.brush) continue

        const rising = level > dot.brush
        dot.brush = level
        if (dot.pulse > 0) continue
        const delay = Math.round(
          (Math.sqrt(distSq) / BRUSH_CUTOFF) * BRUSH_STAGGER_MS,
        )
        dot.el.style.transition = fillTransition(
          rising ? BRUSH_IN_MS : BRUSH_OUT_MS,
          delay,
        )
        dot.el.style.fill = restingFill(dot)
      }
    }

    brushedRef.current.forEach((dot) => {
      if (next.has(dot)) return
      dot.brush = 0
      if (dot.pulse > 0) return
      dot.el.style.transition = fillTransition(
        BRUSH_OUT_MS,
        Math.round(dot.seed * 120),
      )
      dot.el.style.fill = restingFill(dot)
    })
    brushedRef.current = next
  }

  const scheduleBrush = (cursor: PointerSvgPoint | null) => {
    brushPointRef.current = cursor
    if (brushFrameRef.current !== null) return
    brushFrameRef.current = requestAnimationFrame(() => {
      brushFrameRef.current = null
      applyBrush(brushPointRef.current)
    })
  }

  const nearestTreeDot = (cursor: PointerSvgPoint) => {
    let best: DotIndex | null = null
    let bestSq = Infinity
    for (const dot of dotsRef.current) {
      const dx = dot.x - cursor.x
      const dy = dot.y - cursor.y
      const distSq = dx * dx + dy * dy
      if (distSq < bestSq) {
        bestSq = distSq
        best = dot
      }
    }
    return { dot: best, distSq: bestSq }
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return
    const cursor = getSvgPoint(event)
    scheduleBrush(cursor)

    if (draggingRef.current && cursor) {
      if (event.buttons & 1) {
        dragAcrossTrees(cursor)
      } else {
        endDrag()
      }
    }

    const layer = layerRef.current
    if (!layer || !cursor) {
      clearCanvasTrail()
      return
    }

    if (nearestTreeDot(cursor).distSq <= NEAR_TREES_SQ) {
      clearCanvasTrail()
      return
    }

    const rect = layer.getBoundingClientRect()
    const xPct = ((event.clientX - rect.left) / rect.width) * 100
    const yPct = ((event.clientY - rect.top) / rect.height) * 100
    const screenX = event.clientX - rect.left
    const screenY = event.clientY - rect.top
    const dotSize = getRenderedDotSize()
    const now = performance.now()

    setCanvasCursor({
      visible: true,
      x: xPct,
      y: yPct,
      dotSize,
    })

    const last = lastTrailScreenRef.current
    if (!last) {
      lastTrailScreenRef.current = { x: screenX, y: screenY }
      trailRef.current = [
        ...trailRef.current,
        { id: trailIdRef.current++, x: xPct, y: yPct, bornAt: now },
      ].slice(-TRAIL_MAX_POINTS)
      setNowMs(now)
      return
    }

    const dx = screenX - last.x
    const dy = screenY - last.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < TRAIL_SPACING_PX) return

    const steps = Math.min(6, Math.floor(dist / TRAIL_SPACING_PX))
    const nextPoints: TrailPoint[] = []
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps
      nextPoints.push({
        id: trailIdRef.current++,
        x: ((last.x + dx * t) / rect.width) * 100,
        y: ((last.y + dy * t) / rect.height) * 100,
        bornAt: now,
      })
    }

    lastTrailScreenRef.current = { x: screenX, y: screenY }
    trailRef.current = [...trailRef.current, ...nextPoints].slice(-TRAIL_MAX_POINTS)
    setNowMs(now)
  }

  const handlePointerLeave = () => {
    clearCanvasTrail()
    scheduleBrush(null)
    endDrag()
  }

  const runPulses = () => {
    if (pulseFrameRef.current !== null) return

    const tick = (now: number) => {
      const levels = new Map<DotIndex, number>()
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
            Math.max(0, 1 - Math.abs(dist - ring) / PULSE_BAND) *
            fade *
            PULSE_STRENGTH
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
        const resting = restingFill(dot)
        dot.el.style.fill = mixHex(resting, deepFillRef.current, level)
        pulsedRef.current.add(dot)
      })

      pulsedRef.current.forEach((dot) => {
        if (levels.has(dot)) return
        dot.pulse = 0
        dot.el.style.transition = fillTransition(260, 0)
        dot.el.style.fill = restingFill(dot)
        pulsedRef.current.delete(dot)
      })

      if (pulsesRef.current.length > 0 || pulsedRef.current.size > 0) {
        pulseFrameRef.current = requestAnimationFrame(tick)
      } else {
        pulseFrameRef.current = null
      }
    }

    pulseFrameRef.current = requestAnimationFrame(tick)
  }

  const shakeLooseSnow = (center: DotIndex) => {
    const svg = winterRef.current?.querySelector('svg')
    const layer = layerRef.current
    const ctm = svg?.getScreenCTM()
    if (!svg || !layer || !ctm) return
    const rect = layer.getBoundingClientRect()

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

    const size = Math.max(1.4, TREE_DOT_DIAMETER_SVG * Math.abs(ctm.a))
    const falling: FallingDot[] = cluster.map((dot, index) => {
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
        dot.el.style.opacity = ''
      }
    }, SHAKE_HIDE_MS)
  }

  const knockSnowAt = (cursor: PointerSvgPoint) => {
    const { dot: center, distSq } = nearestTreeDot(cursor)
    if (!center || distSq > CLICK_HIT_SQ) return false

    const neighbors = dotsRef.current
      .map((dot) => ({
        dot,
        dist: Math.hypot(dot.x - center.x, dot.y - center.y),
      }))
      .filter(({ dot, dist }) => dot !== center && dist <= PULSE_RADIUS + PULSE_BAND)

    pulsesRef.current.push({ startedAt: performance.now(), center, neighbors })
    runPulses()
    shakeLooseSnow(center)
    return true
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return
    if (event.button !== 0) return

    draggingRef.current = true
    lastDragHitRef.current = null
    const cursor = getSvgPoint(event)
    if (cursor && knockSnowAt(cursor)) {
      lastDragHitRef.current = cursor
    }
  }

  const endDrag = () => {
    draggingRef.current = false
    lastDragHitRef.current = null
  }

  const dragAcrossTrees = (cursor: PointerSvgPoint) => {
    const last = lastDragHitRef.current
    if (last) {
      const dx = cursor.x - last.x
      const dy = cursor.y - last.y
      if (dx * dx + dy * dy < DRAG_HIT_SPACING_SQ) return
    }
    if (knockSnowAt(cursor)) {
      lastDragHitRef.current = cursor
    }
  }

  return (
    <div
      ref={layerRef}
      className={`login-ambiance${reducedMotion ? ' login-ambiance--static' : ''}`}
      style={
        {
          '--login-dot': paletteColor(SNOW_DOT_FILL, palette),
          '--login-dot-deep': paletteColor(DEEP_FLAKE_FILL, palette),
        } as CSSProperties
      }
      aria-hidden="true"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <div
        ref={winterRef}
        className="login-ambiance__winter"
        dangerouslySetInnerHTML={{ __html: winterMarkup }}
      />

      <div
        ref={starsRef}
        className="login-ambiance__stars"
        dangerouslySetInnerHTML={{ __html: starsMarkup }}
      />

      {!reducedMotion ? (
        <div className="login-ambiance__snow">
          {snowflakes.map((flake) => (
            <span
              key={flake.id}
              className={`login-ambiance__flake${flake.deep ? ' login-ambiance__flake--deep' : ''}`}
              style={
                {
                  left: `${flake.left}%`,
                  width: `${flake.size}px`,
                  height: `${flake.size}px`,
                  '--flake-duration': `${flake.duration}s`,
                  '--flake-delay': `${flake.delay}s`,
                  '--flake-drift': `${flake.drift}px`,
                  '--flake-end': `${flake.endAt}vh`,
                  '--flake-opacity': flake.opacity,
                } as CSSProperties
              }
            />
          ))}
        </div>
      ) : null}

      {!reducedMotion && fallingDots.length > 0 ? (
        <div className="login-ambiance__falling-layer">
          {fallingDots.map((dot) => (
            <span
              key={dot.id}
              className="login-ambiance__falling-dot"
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

      {!reducedMotion ? (
        <div
          className="login-ambiance__canvas-layer"
          style={
            { '--brush-color': paletteColor(CANVAS_DOT_FILL, palette) } as CSSProperties
          }
        >
          {trailRef.current.map((point) => {
            const age = nowMs - point.bornAt
            const life = Math.max(0, 1 - age / TRAIL_LIFETIME_MS)
            if (life <= 0) return null
            return (
              <span
                key={point.id}
                className="login-ambiance__canvas-dot login-ambiance__canvas-dot--trail"
                style={{
                  left: `${point.x}%`,
                  top: `${point.y}%`,
                  width: `${canvasCursor.dotSize}px`,
                  height: `${canvasCursor.dotSize}px`,
                  opacity: 0.2 + life * 0.75,
                }}
              />
            )
          })}

          {canvasCursor.visible ? (
            <div
              className="login-ambiance__canvas-cursor"
              style={
                {
                  left: `${canvasCursor.x}%`,
                  top: `${canvasCursor.y}%`,
                  '--dot-size': `${canvasCursor.dotSize}px`,
                  '--dot-gap': `${canvasCursor.dotSize * 2.9}px`,
                } as CSSProperties
              }
            >
              {/* Plus-shaped tip matching the illustration star language */}
              <span className="login-ambiance__canvas-dot login-ambiance__canvas-dot--tip" />
              <span className="login-ambiance__canvas-dot login-ambiance__canvas-dot--tip login-ambiance__canvas-dot--n" />
              <span className="login-ambiance__canvas-dot login-ambiance__canvas-dot--tip login-ambiance__canvas-dot--s" />
              <span className="login-ambiance__canvas-dot login-ambiance__canvas-dot--tip login-ambiance__canvas-dot--e" />
              <span className="login-ambiance__canvas-dot login-ambiance__canvas-dot--tip login-ambiance__canvas-dot--w" />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function mixHex(a: string, b: string, t: number): string {
  const clamp = Math.min(1, Math.max(0, t))
  const ar = Number.parseInt(a.slice(1, 3), 16)
  const ag = Number.parseInt(a.slice(3, 5), 16)
  const ab = Number.parseInt(a.slice(5, 7), 16)
  const br = Number.parseInt(b.slice(1, 3), 16)
  const bg = Number.parseInt(b.slice(3, 5), 16)
  const bb = Number.parseInt(b.slice(5, 7), 16)
  const r = Math.round(ar + (br - ar) * clamp)
  const g = Math.round(ag + (bg - ag) * clamp)
  const bl = Math.round(ab + (bb - ab) * clamp)
  return `#${toHex(r)}${toHex(g)}${toHex(bl)}`
}

function toHex(value: number): string {
  return value.toString(16).padStart(2, '0')
}
