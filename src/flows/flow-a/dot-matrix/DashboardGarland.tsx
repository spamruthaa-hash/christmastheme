import type { CSSProperties } from 'react'
import { dotColor, useDotGradient, useDotPalette } from '../../../prototype/palette'
import InteractiveGarland from './InteractiveGarland'

const FLAKE_CORE = '#3E60E1'
const FLAKE_ARM = '#6985EA'
const BAND_WIDTH = 1068
const FALL_MS = 12000

type Flake = { x: number; y: number; opacity: number; flake?: boolean }

// Figma 1183:19083 snowfall, main-relative x / start y / opacity; 'flake' = 7-dot snowflake
const FLAKES: Flake[] = [
  { x: 11, y: 63, opacity: 0.49, flake: true },
  { x: 78, y: 33, opacity: 0.33 },
  { x: 81, y: 84, opacity: 0.36 },
  { x: 97, y: 29, opacity: 0.18, flake: true },
  { x: 118, y: 34, opacity: 0.22 },
  { x: 150, y: 76, opacity: 0.51 },
  { x: 195, y: 22, opacity: 0.15 },
  { x: 220, y: 26, opacity: 0.46, flake: true },
  { x: 235, y: 28, opacity: 0.15 },
  { x: 263, y: 0, opacity: 0.15, flake: true },
  { x: 308, y: 35, opacity: 0.47 },
  { x: 321, y: 33, opacity: 0.24 },
  { x: 388, y: 66, opacity: 0.53 },
  { x: 416, y: 36, opacity: 0.3 },
  { x: 428, y: 17, opacity: 0.37, flake: true },
  { x: 430, y: 88, opacity: 0.22, flake: true },
  { x: 480, y: 95, opacity: 0.21 },
  { x: 534, y: 37, opacity: 0.47 },
  { x: 550, y: 33, opacity: 0.24 },
  { x: 585, y: 72, opacity: 0.53 },
  { x: 623, y: 36, opacity: 0.23 },
  { x: 628, y: 29, opacity: 0.39 },
  { x: 647, y: 41, opacity: 0.33, flake: true },
  { x: 702, y: 15, opacity: 0.38, flake: true },
  { x: 744, y: 24, opacity: 0.47, flake: true },
  { x: 755, y: 60, opacity: 0.56 },
  { x: 772, y: 82, opacity: 0.38 },
  { x: 799, y: 91, opacity: 0.32 },
  { x: 849, y: 38, opacity: 0.32 },
  { x: 854, y: 46, opacity: 0.34, flake: true },
  { x: 935, y: 45, opacity: 0.48 },
  { x: 947, y: 32, opacity: 0.15 },
  { x: 970, y: 51, opacity: 0.45 },
  { x: 981, y: 37, opacity: 0.39 },
  { x: 1031, y: 56, opacity: 0.43 },
]

const EXTRA_FLAKES = 55

// Fixed pseudo-random spread so the extra flakes land in the same places every visit
const DENSE_FLAKES: Flake[] = [
  ...FLAKES,
  ...Array.from({ length: EXTRA_FLAKES }, (_, i): Flake => {
    const rand = (n: number) => {
      const v = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453
      return v - Math.floor(v)
    }
    return {
      x: Math.round(((i + rand(1)) / EXTRA_FLAKES) * BAND_WIDTH),
      y: Math.round(rand(2) * 95),
      opacity: Math.round((0.15 + rand(3) * 0.4) * 100) / 100,
      flake: rand(4) < 0.3,
    }
  }),
]

// Seven-dot snowflake: centre plus six arms (Figma 1183:19085)
const FLAKE_DOTS = [
  { x: 3.15, y: 6.32, core: true },
  { x: 3.15, y: 0 },
  { x: 3.15, y: 12.63 },
  { x: 0, y: 3.16 },
  { x: 6.3, y: 3.16 },
  { x: 0, y: 9.47 },
  { x: 6.3, y: 9.47 },
]

export default function DashboardGarland() {
  return (
    <div className="dm-dash__garland-band" aria-hidden="true">
      <HeaderSnowfall />
      <InteractiveGarland />
    </div>
  )
}

/** Light dot snowfall across the top band of the Dashboard / Insights pages */
export function DashboardSnowfall() {
  return (
    <div className="dm-dash__garland-band" aria-hidden="true">
      <HeaderSnowfall />
    </div>
  )
}

function HeaderSnowfall() {
  const palette = useDotPalette()
  const gradient = useDotGradient()
  const core = dotColor(FLAKE_CORE, palette, gradient)
  const arm = dotColor(FLAKE_ARM, palette, gradient)

  return (
      <div className="dm-dash__snowfall">
        {DENSE_FLAKES.map((flake, index) => (
          <span
            key={index}
            className={`dm-dash__fall${flake.flake ? ' dm-dash__fall--flake' : ''}`}
            style={
              {
                left: `${(flake.x / BAND_WIDTH) * 100}%`,
                '--fall-opacity': flake.opacity,
                '--fall-start': `${flake.y}px`,
                '--fall-drift': `${index % 2 ? 6 : -6}px`,
                animationDelay: `${-((flake.y + 16) / 116) * FALL_MS}ms`,
              } as CSSProperties
            }
          >
            {flake.flake ? (
              FLAKE_DOTS.map((dot, dotIndex) => (
                <i
                  key={dotIndex}
                  style={{
                    left: `${dot.x}px`,
                    top: `${dot.y}px`,
                    background: dot.core ? core : arm,
                  }}
                />
              ))
            ) : (
              <i style={{ left: 0, top: 0, background: core }} />
            )}
          </span>
        ))}
      </div>
  )
}
