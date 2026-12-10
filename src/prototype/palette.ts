import { createContext, useContext } from 'react'

type PaletteOption = {
  id: string
  label: string
  /** Colour shown next to the option in the header menu */
  swatch: string
  /**
   * Remaps the artwork's blues: lighter blues become tints (base mixed with
   * white), darker blues become tones toward `deep`. Omit to keep the artwork as is.
   */
  remap?: { base: string; deep: string }
}

/** Add an entry here to offer another artwork colour in the header menu. */
export const dotPaletteOptions = [
  { id: 'blue', label: 'Blue', swatch: '#4061DD' },
  {
    id: 'brand',
    label: 'Brand',
    swatch: '#0180A2',
    remap: { base: '#0180A2', deep: '#00475C' },
  },
] as const satisfies readonly PaletteOption[]

export type DotPalette = (typeof dotPaletteOptions)[number]['id']

export const DotPaletteContext = createContext<DotPalette>('blue')

export function useDotPalette(): DotPalette {
  return useContext(DotPaletteContext)
}

export function getPaletteOption(palette: DotPalette): PaletteOption {
  return dotPaletteOptions.find((option) => option.id === palette) ?? dotPaletteOptions[0]
}

const WHITE = '#FFFFFF'
// Lightness of the artwork's core blue (#4061DD); it maps exactly onto the remap base
const CORE_LIGHTNESS = 0.56

const remapCache = new Map<string, string>()

export function paletteColor(hex: string, palette: DotPalette): string {
  const remap = getPaletteOption(palette).remap
  if (!remap) return hex
  const key = `${palette}:${hex.toLowerCase()}`
  const cached = remapCache.get(key)
  if (cached) return cached

  const l = lightness(hex.toLowerCase())
  const mapped =
    l >= CORE_LIGHTNESS
      ? mix(remap.base, WHITE, (l - CORE_LIGHTNESS) / (1 - CORE_LIGHTNESS))
      : mix(remap.base, remap.deep, ((CORE_LIGHTNESS - l) / CORE_LIGHTNESS) * 1.6)
  remapCache.set(key, mapped)
  return mapped
}

function channels(hex: string): [number, number, number] {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ]
}

function lightness(hex: string): number {
  const rgb = channels(hex)
  return (Math.max(...rgb) + Math.min(...rgb)) / 2 / 255
}

export function mix(a: string, b: string, t: number): string {
  const amount = Math.min(1, Math.max(0, t))
  const ca = channels(a)
  const cb = channels(b)
  return `#${ca
    .map((value, i) =>
      Math.round(value + (cb[i] - value) * amount)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}
