import forestData from '../../../assets/dot-matrix/loader/forest-dots.json'
import ContinuousTree, { type DotArtwork } from './ContinuousTree'
import './ForestBackdrop.css'

// Each dot is 8 base-36 chars: column, row, palette index, opacity (0–100)
function decodeForest(): DotArtwork {
  const { width, height, radius, x0, y0, step, palette, dots: encoded } = forestData
  const rgb = palette.map((hex) => ({
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  }))
  const dots: DotArtwork['dots'] = []
  for (let i = 0; i < encoded.length; i += 8) {
    const col = Number.parseInt(encoded.slice(i, i + 2), 36)
    const row = Number.parseInt(encoded.slice(i + 2, i + 4), 36)
    const color = rgb[Number.parseInt(encoded.slice(i + 4, i + 6), 36)]
    const opacity = Number.parseInt(encoded.slice(i + 6, i + 8), 36) / 100
    dots.push({ x: x0 + col * step, y: y0 + row * step, ...color, a: opacity, phase: 0 })
  }
  return { width, height, radius, dots }
}

const forestArtwork = decodeForest()

export default function ForestBackdrop() {
  return (
    <div className="forest-backdrop">
      <div className="forest-backdrop__frame">
        <ContinuousTree artwork={forestArtwork} className="forest-backdrop__art" steady />
      </div>
    </div>
  )
}
