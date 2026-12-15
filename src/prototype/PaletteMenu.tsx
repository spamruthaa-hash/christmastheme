import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  dotPaletteOptions,
  getPaletteOption,
  isCustomPalette,
  paletteSwatch,
  type DotPalette,
} from './palette'

type PaletteMenuProps = {
  value: DotPalette
  onChange: (palette: DotPalette) => void
}

type Hsv = { h: number; s: number; v: number }

const MIN_BRIGHTNESS = 0.15
// Recolouring every dot is heavy, so live drag updates are spaced out
const LIVE_UPDATE_MS = 90
const PANEL_WIDTH_PX = 216

export default function PaletteMenu({ value, onChange }: PaletteMenuProps) {
  const [open, setOpen] = useState(false)
  const [alignStart, setAlignStart] = useState(false)
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(paletteSwatch(value)))
  const [hexDraft, setHexDraft] = useState(() => paletteSwatch(value).toUpperCase())
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const wheelRef = useRef<HTMLDivElement>(null)
  const lastSentRef = useRef(0)
  const pendingRef = useRef<number | null>(null)
  const panelId = useId()
  const current = getPaletteOption(value)
  const custom = isCustomPalette(value)
  const pickedHex = hsvToHex(hsv)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (open) panelRef.current?.focus()
  }, [open])

  useEffect(
    () => () => {
      if (pendingRef.current !== null) window.clearTimeout(pendingRef.current)
    },
    [],
  )

  const syncFrom = (palette: DotPalette) => {
    const swatch = paletteSwatch(palette)
    setHsv(hexToHsv(swatch))
    setHexDraft(swatch.toUpperCase())
  }

  const openMenu = () => {
    syncFrom(value)
    const rect = buttonRef.current?.getBoundingClientRect()
    setAlignStart(rect ? rect.right < PANEL_WIDTH_PX + 8 : false)
    setOpen(true)
  }

  const close = () => {
    setOpen(false)
    buttonRef.current?.focus()
  }

  const choosePreset = (palette: DotPalette) => {
    onChange(palette)
    syncFrom(palette)
  }

  const sendCustom = (next: Hsv, immediate: boolean) => {
    const hex = hsvToHex(next) as `#${string}`
    if (pendingRef.current !== null) {
      window.clearTimeout(pendingRef.current)
      pendingRef.current = null
    }
    const wait = LIVE_UPDATE_MS - (performance.now() - lastSentRef.current)
    if (immediate || wait <= 0) {
      lastSentRef.current = performance.now()
      onChange(hex)
    } else {
      pendingRef.current = window.setTimeout(() => {
        pendingRef.current = null
        lastSentRef.current = performance.now()
        onChange(hex)
      }, wait)
    }
  }

  const updateHsv = (next: Hsv, immediate = false) => {
    setHsv(next)
    setHexDraft(hsvToHex(next).toUpperCase())
    sendCustom(next, immediate)
  }

  const pickFromPointer = (event: ReactPointerEvent<HTMLDivElement>, immediate: boolean) => {
    const rect = wheelRef.current?.getBoundingClientRect()
    if (!rect) return
    const radius = rect.width / 2
    const dx = event.clientX - (rect.left + radius)
    const dy = event.clientY - (rect.top + radius)
    const h = (Math.atan2(dx, -dy) * 180) / Math.PI
    updateHsv(
      {
        h: (h + 360) % 360,
        s: Math.min(1, Math.hypot(dx, dy) / radius),
        v: hsv.v,
      },
      immediate,
    )
  }

  const onWheelPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    pickFromPointer(event, false)
  }

  const onWheelPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) pickFromPointer(event, false)
  }

  const onWheelPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    event.currentTarget.releasePointerCapture(event.pointerId)
    pickFromPointer(event, true)
  }

  const onWheelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 15 : 5
    let next: Hsv | null = null
    if (event.key === 'ArrowRight') next = { ...hsv, h: (hsv.h + step) % 360 }
    else if (event.key === 'ArrowLeft') next = { ...hsv, h: (hsv.h - step + 360) % 360 }
    else if (event.key === 'ArrowUp') next = { ...hsv, s: Math.min(1, hsv.s + step / 100) }
    else if (event.key === 'ArrowDown') next = { ...hsv, s: Math.max(0, hsv.s - step / 100) }
    if (!next) return
    event.preventDefault()
    updateHsv(next)
  }

  const onHexCommit = () => {
    const normalised = normaliseHex(hexDraft)
    if (!normalised) {
      setHexDraft(pickedHex.toUpperCase())
      return
    }
    const next = hexToHsv(normalised)
    next.v = Math.max(MIN_BRIGHTNESS, next.v)
    updateHsv(next, true)
  }

  const onButtonKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      openMenu()
    }
  }

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }

  const markerAngle = (hsv.h * Math.PI) / 180
  const markerStyle = {
    left: `${50 + Math.sin(markerAngle) * hsv.s * 50}%`,
    top: `${50 - Math.cos(markerAngle) * hsv.s * 50}%`,
    background: pickedHex,
  }

  return (
    <div ref={rootRef} className="palette-menu">
      <button
        ref={buttonRef}
        type="button"
        className={`palette-menu__trigger${open ? ' is-open' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Artwork colour: ${current.label}`}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onButtonKeyDown}
      >
        <span
          className="palette-menu__swatch"
          style={{ background: current.swatch }}
          aria-hidden="true"
        />
        <span className="palette-menu__label">{custom ? 'Custom' : current.label}</span>
        <svg
          className="palette-menu__chevron"
          viewBox="0 0 12 8"
          width="12"
          height="8"
          aria-hidden="true"
          focusable="false"
        >
          <path
            d="M1 1.5L6 6.5L11 1.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          className={`palette-menu__panel${alignStart ? ' palette-menu__panel--start' : ''}`}
          role="dialog"
          aria-label="Artwork colour"
          tabIndex={-1}
          onKeyDown={onPanelKeyDown}
        >
          <div className="palette-menu__presets" role="group" aria-label="Default colours">
            {dotPaletteOptions.map((option) => {
              const selected = option.id === value
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`palette-menu__option${selected ? ' is-selected' : ''}`}
                  aria-pressed={selected}
                  onClick={() => choosePreset(option.id)}
                >
                  <span
                    className="palette-menu__swatch"
                    style={{ background: option.swatch }}
                    aria-hidden="true"
                  />
                  <span className="palette-menu__label">{option.label}</span>
                  {selected ? <CheckIcon /> : null}
                </button>
              )
            })}
          </div>

          <div className="palette-menu__divider">
            <span>Custom colour</span>
          </div>

          <div
            ref={wheelRef}
            className={`palette-menu__wheel${custom ? ' is-selected' : ''}`}
            role="slider"
            tabIndex={0}
            aria-label="Colour wheel. Left and right change hue, up and down change intensity"
            aria-valuemin={0}
            aria-valuemax={359}
            aria-valuenow={Math.round(hsv.h)}
            aria-valuetext={pickedHex.toUpperCase()}
            onPointerDown={onWheelPointerDown}
            onPointerMove={onWheelPointerMove}
            onPointerUp={onWheelPointerUp}
            onPointerCancel={onWheelPointerUp}
            onKeyDown={onWheelKeyDown}
          >
            <span
              className="palette-menu__wheel-shade"
              style={{ opacity: 1 - hsv.v }}
              aria-hidden="true"
            />
            <span className="palette-menu__wheel-marker" style={markerStyle} aria-hidden="true" />
          </div>

          <label className="palette-menu__brightness">
            <span>Brightness</span>
            <input
              type="range"
              min={MIN_BRIGHTNESS * 100}
              max={100}
              value={Math.round(hsv.v * 100)}
              style={{
                background: `linear-gradient(to right, #000, ${hsvToHex({ ...hsv, v: 1 })})`,
              }}
              onChange={(event) => updateHsv({ ...hsv, v: Number(event.target.value) / 100 })}
            />
          </label>

          <div className="palette-menu__hex">
            <span
              className="palette-menu__swatch palette-menu__swatch--large"
              style={{ background: pickedHex }}
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Hex colour code"
              value={hexDraft}
              spellCheck={false}
              maxLength={7}
              onChange={(event) => setHexDraft(event.target.value)}
              onBlur={onHexCommit}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  onHexCommit()
                }
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}

function CheckIcon() {
  return (
    <svg
      className="palette-menu__check"
      viewBox="0 0 16 16"
      width="14"
      height="14"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M3 8.5L6.5 12L13 4.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function normaliseHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, '')
  if (/^[0-9a-f]{3}$/i.test(raw)) {
    return `#${raw
      .split('')
      .map((c) => c + c)
      .join('')}`.toLowerCase()
  }
  if (/^[0-9a-f]{6}$/i.test(raw)) return `#${raw}`.toLowerCase()
  return null
}

function hexToHsv(hex: string): Hsv {
  const r = Number.parseInt(hex.slice(1, 3), 16) / 255
  const g = Number.parseInt(hex.slice(3, 5), 16) / 255
  const b = Number.parseInt(hex.slice(5, 7), 16) / 255
  const max = Math.max(r, g, b)
  const delta = max - Math.min(r, g, b)
  let h = 0
  if (delta > 0) {
    if (max === r) h = ((g - b) / delta) % 6
    else if (max === g) h = (b - r) / delta + 2
    else h = (r - g) / delta + 4
  }
  return { h: (h * 60 + 360) % 360, s: max === 0 ? 0 : delta / max, v: max }
}

function hsvToHex({ h, s, v }: Hsv): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    const value = v - v * s * Math.max(0, Math.min(k, 4 - k, 1))
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(5)}${f(3)}${f(1)}`
}
