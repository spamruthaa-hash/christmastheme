import {
  useEffect,
  useState,
  type CSSProperties,
} from 'react'
import productLogo from '../../../assets/dot-matrix/login/product-logo-frost.png'
import productLogoBlank from '../../../assets/dot-matrix/login/product-logo-frost-blank.png'
import LogoTowerGlyph from './LogoTowerGlyph'
import './PublisherLogo.css'

const NATIVE_WIDTH = 170

const SNOWFLAKES = [
  { id: 1, left: 4, top: 3, size: 0.45, delay: 0.13, midX: -0.585, midY: 4.05, endX: -1.3, endY: 9 },
  { id: 2, left: 17.7, top: 11.3, size: 0.58, delay: 0.146, midX: 0.81, midY: 5.4, endX: 1.8, endY: 12 },
  { id: 3, left: 31.4, top: 19.6, size: 0.71, delay: 0.162, midX: -0.585, midY: 6.75, endX: -1.3, endY: 15 },
  { id: 4, left: 9.1, top: 27.9, size: 0.84, delay: 0.178, midX: 0.81, midY: 4.05, endX: 1.8, endY: 9 },
  { id: 5, left: 22.8, top: 10.2, size: 0.45, delay: 0.194, midX: -0.585, midY: 5.4, endX: -1.3, endY: 12 },
  { id: 6, left: 36.5, top: 18.5, size: 0.58, delay: 0.13, midX: 0.81, midY: 6.75, endX: 1.8, endY: 15 },
  { id: 7, left: 14.2, top: 26.8, size: 0.71, delay: 0.146, midX: -0.585, midY: 4.05, endX: -1.3, endY: 9 },
  { id: 8, left: 27.9, top: 9.1, size: 0.84, delay: 0.162, midX: 0.81, midY: 5.4, endX: 1.8, endY: 12 },
  { id: 9, left: 5.6, top: 17.4, size: 0.45, delay: 0.178, midX: -0.585, midY: 6.75, endX: -1.3, endY: 15 },
  { id: 10, left: 19.3, top: 25.7, size: 0.58, delay: 0.194, midX: 0.81, midY: 4.05, endX: 1.8, endY: 9 },
] as const

type PublisherLogoProps = {
  width?: number
  className?: string
  /** Icon lines start as a Christmas tree and settle into the tower */
  treeIntro?: boolean
}

export default function PublisherLogo({
  width = NATIVE_WIDTH,
  className,
  treeIntro = false,
}: PublisherLogoProps) {
  // Start at 1 so the animation plays as soon as this page mounts.
  const [playKey, setPlayKey] = useState(1)
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  const replay = () => {
    if (reducedMotion) return
    setPlayKey((key) => key + 1)
  }

  return (
    <div
      className={`login-logo${reducedMotion ? ' login-logo--static' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--logo-scale': String(width / NATIVE_WIDTH) } as CSSProperties}
      role="img"
      aria-label="Publisher Central"
      onMouseEnter={replay}
      onFocus={replay}
      tabIndex={0}
    >
      <div className="login-logo__box">
        <img
          className="login-logo__image"
          src={treeIntro ? productLogoBlank : productLogo}
          alt=""
          width={170}
          height={49}
          draggable={false}
        />

        {treeIntro ? <LogoTowerGlyph animate={!reducedMotion} /> : null}

        <div
          key={playKey}
          className={`login-logo__fx${reducedMotion ? '' : ' login-logo__fx--play'}`}
          aria-hidden="true"
        >
          <span className="login-logo__shimmer" />

          <div className="login-logo__snow">
            {SNOWFLAKES.map((flake) => (
              <span
                key={flake.id}
                className="login-logo__snowflake"
                style={
                  {
                    left: `${flake.left}px`,
                    top: `${flake.top}px`,
                    width: `${flake.size * 2}px`,
                    height: `${flake.size * 2}px`,
                    '--snow-delay': String(flake.delay),
                    '--snow-mid-x': `${flake.midX}px`,
                    '--snow-mid-y': `${flake.midY}px`,
                    '--snow-end-x': `${flake.endX}px`,
                    '--snow-end-y': `${flake.endY}px`,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
