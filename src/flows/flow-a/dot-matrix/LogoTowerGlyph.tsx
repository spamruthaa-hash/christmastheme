import { useEffect, useRef } from 'react'

// Tower glyph from product-logo-loader.svg (40.112-unit icon), scaled onto the 48px icon
const GLYPH_SCALE = 48 / 40.112

const HOLD_MS = 1200
const MORPH_MS = 850
const STAGGER_MS = 70

type Pose = { dy: number; length: number }

type Bar = {
  id: string
  cx: number
  cy: number
  thickness: number
  tower: Pose
  tree: Pose
}

// Tower bars keep their exact thickness; only length and height change for the tree
const BARS: Bar[] = [
  {
    id: 'bar-1',
    cx: 20.0729,
    cy: 18.0646,
    thickness: 1.7449,
    tower: { dy: 0, length: 8.9174 },
    tree: { dy: -0.65, length: 7.5 },
  },
  {
    id: 'bar-2',
    cx: 20.0675,
    cy: 21.8666,
    thickness: 1.745,
    tower: { dy: 0, length: 9.6467 },
    tree: { dy: -0.95, length: 11 },
  },
  {
    id: 'bar-3',
    cx: 20.0949,
    cy: 25.5655,
    thickness: 1.756,
    tower: { dy: 0, length: 10.7347 },
    tree: { dy: -1.15, length: 14.5 },
  },
  {
    id: 'base',
    cx: 20.0724,
    cy: 29.4328,
    thickness: 1.756,
    tower: { dy: 0, length: 12.4845 },
    tree: { dy: -1.15, length: 3 },
  },
]

// Roof arms pull in by this much each side for the tree's top tier
const ROOF_TREE_SHRINK = 3.6
const ROOF_TREE_DY = -0.2

const DOT_D =
  'M20.179 11.4325H19.6743C19.1919 11.4325 18.8105 11.0411 18.8105 10.5713C18.8105 10.1015 19.2032 9.70996 19.6743 9.70996H20.179C20.6614 9.70996 21.0428 10.1015 21.0428 10.5713C21.0428 11.0411 20.6501 11.4325 20.179 11.4325Z'

function barPath(cx: number, cy: number, length: number, thickness: number): string {
  const r = thickness / 2
  const half = Math.max(length / 2 - r, 0)
  const left = cx - half
  const right = cx + half
  const top = cy - r
  const bottom = cy + r
  return `M${left} ${top}H${right}A${r} ${r} 0 0 1 ${right} ${bottom}H${left}A${r} ${r} 0 0 1 ${left} ${top}Z`
}

/** The tower's roof (with its centre bump); `s` pulls both arms inwards. */
function roofPath(s: number, dy: number): string {
  const l = (x: number) => (x + s).toFixed(4)
  const r = (x: number) => (x - s).toFixed(4)
  const y = (v: number) => (v + dy).toFixed(4)
  return [
    `M${r(26.1012)} ${y(15.1899)}H22.119`,
    `C21.547 ${y(15.1899)} 20.975 ${y(14.9885)} 20.5375 ${y(14.6305)}`,
    `C20.2458 ${y(14.3956)} 19.842 ${y(14.3956)} 19.5504 ${y(14.6305)}`,
    `L19.5279 ${y(14.653)}`,
    `C19.0793 ${y(14.9996)} 18.5297 ${y(15.201)} 17.9575 ${y(15.201)}`,
    `H${l(13.998)}`,
    `C${l(13.5157)} ${y(15.201)} ${l(13.123)} ${y(14.8095)} ${l(13.123)} ${y(14.3285)}`,
    `C${l(13.123)} ${y(13.8475)} ${l(13.5157)} ${y(13.4561)} ${l(13.998)} ${y(13.4561)}`,
    `H17.9575`,
    `C18.137 ${y(13.4561)} 18.3053 ${y(13.4001)} 18.4511 ${y(13.2883)}`,
    `L18.4735 ${y(13.2659)}`,
    `C19.4046 ${y(12.5276)} 20.7058 ${y(12.5389)} 21.6256 ${y(13.2771)}`,
    `C21.7601 ${y(13.389)} 21.9396 ${y(13.4561)} 22.119 ${y(13.4561)}`,
    `H${r(26.1012)}`,
    `C${r(26.5835)} ${y(13.4561)} ${r(26.976)} ${y(13.8475)} ${r(26.976)} ${y(14.3285)}`,
    `C${r(26.976)} ${y(14.8095)} ${r(26.5835)} ${y(15.201)} ${r(26.1012)} ${y(15.201)}`,
    'Z',
  ].join('')
}

function barAt(bar: Bar, t: number): string {
  const dy = bar.tree.dy + (bar.tower.dy - bar.tree.dy) * t
  const length = bar.tree.length + (bar.tower.length - bar.tree.length) * t
  return barPath(bar.cx, bar.cy + dy, length, bar.thickness)
}

function roofAt(t: number): string {
  return roofPath(ROOF_TREE_SHRINK * (1 - t), ROOF_TREE_DY * (1 - t))
}

function ease(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
}

type LogoTowerGlyphProps = {
  /** Start as a Christmas tree and settle into the tower */
  animate: boolean
}

/** White tower glyph that can open as a Christmas tree, then settle into the tower. */
export default function LogoTowerGlyph({ animate }: LogoTowerGlyphProps) {
  const roofRef = useRef<SVGPathElement>(null)
  const barRefs = useRef<(SVGPathElement | null)[]>([])
  const start = animate ? 0 : 1

  useEffect(() => {
    if (!animate) return
    let frame = 0
    const startedAt = performance.now()
    const pieces = [
      (t: number) => roofRef.current?.setAttribute('d', roofAt(t)),
      ...BARS.map((bar, index) => (t: number) =>
        barRefs.current[index]?.setAttribute('d', barAt(bar, t)),
      ),
    ]

    const tick = (now: number) => {
      const elapsed = now - startedAt - HOLD_MS
      let done = true
      pieces.forEach((apply, index) => {
        const local = Math.min(1, Math.max(0, (elapsed - index * STAGGER_MS) / MORPH_MS))
        if (local < 1) done = false
        apply(ease(local))
      })
      if (!done) frame = window.requestAnimationFrame(tick)
    }

    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [animate])

  return (
    <svg className="logo-tower" viewBox="0 0 48 48" width={48} height={48} aria-hidden="true">
      <g transform={`scale(${GLYPH_SCALE})`}>
        <path className="logo-tower__piece" d={DOT_D} />
        <path ref={roofRef} className="logo-tower__piece" d={roofAt(start)} />
        {BARS.map((bar, index) => (
          <path
            key={bar.id}
            ref={(el) => {
              barRefs.current[index] = el
            }}
            className="logo-tower__piece"
            d={barAt(bar, start)}
          />
        ))}
      </g>
    </svg>
  )
}
