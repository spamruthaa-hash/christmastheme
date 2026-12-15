import { useEffect, useRef, useState } from 'react'
import {
  getFlowById,
  getPagesForVariation,
  getVariationById,
  navConfig,
} from './navConfig'
import PageSidePanel from './PageSidePanel'
import PaletteMenu from './PaletteMenu'
import type { DotPalette } from './palette'
import { loaderVersionOptions, type LoaderVersion } from './loaderVersion'

type PrototypeNavProps = {
  activeFlowId: string
  activeVariationId: string
  activePageId: string
  onFlowChange: (flowId: string) => void
  onVariationChange: (variationId: string) => void
  onPageChange: (pageId: string) => void
  dotPalette: DotPalette
  onDotPaletteChange: (palette: DotPalette) => void
  dotGradient: boolean
  onDotGradientChange: (gradient: boolean) => void
  loaderVersion: LoaderVersion
  onLoaderVersionChange: (version: LoaderVersion) => void
}

// Pages with Dot Matrix artwork that follows the chosen colour
const PALETTE_PAGES = new Set(['signup', 'loader', 'note', 'dashboard'])

function readBrowserZoom() {
  if (window.outerWidth <= 0 || window.innerWidth <= 0) return 1
  const ratio = window.outerWidth / window.innerWidth
  if (!Number.isFinite(ratio) || ratio < 0.75 || ratio > 4) return 1
  return ratio
}

export default function PrototypeNav({
  activeFlowId,
  activeVariationId,
  activePageId,
  onFlowChange,
  onVariationChange,
  onPageChange,
  dotPalette,
  onDotPaletteChange,
  dotGradient,
  onDotGradientChange,
  loaderVersion,
  onLoaderVersionChange,
}: PrototypeNavProps) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [spacerHeight, setSpacerHeight] = useState(56)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const navRef = useRef<HTMLElement>(null)

  const activeFlow = getFlowById(activeFlowId)
  const pages = getPagesForVariation(activeFlowId, activeVariationId)
  // Theme versions only apply on the Note page
  const showVariations =
    activePageId === 'note' && (activeFlow?.variations.length ?? 0) > 1
  const showPalette =
    activeFlowId === 'flow-a' && PALETTE_PAGES.has(activePageId)
  const showLoaderVersion = activeFlowId === 'flow-a' && activePageId === 'loader'

  useEffect(() => {
    if (!panelOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPanelOpen(false)
        menuButtonRef.current?.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [panelOpen])

  // Close panel when switching flow/variation so context stays clear
  useEffect(() => {
    setPanelOpen(false)
  }, [activeFlowId, activeVariationId])

  // Keep the review header fixed and visually unscaled when the page zooms.
  useEffect(() => {
    const nav = navRef.current
    if (!nav) return

    const sync = () => {
      const zoom = readBrowserZoom()
      nav.style.setProperty('--pn-zoom', String(zoom))

      const viewport = window.visualViewport
      if (viewport) {
        nav.style.top = `${viewport.offsetTop}px`
        nav.style.left = `${viewport.offsetLeft}px`
      } else {
        nav.style.top = '0px'
        nav.style.left = '0px'
      }

      setSpacerHeight(nav.offsetHeight / zoom)
    }

    sync()
    window.addEventListener('resize', sync)

    const viewport = window.visualViewport
    viewport?.addEventListener('resize', sync)
    viewport?.addEventListener('scroll', sync)

    return () => {
      window.removeEventListener('resize', sync)
      viewport?.removeEventListener('resize', sync)
      viewport?.removeEventListener('scroll', sync)
    }
  }, [showVariations])

  return (
    <>
      <div
        className="prototype-nav-spacer"
        style={{ height: spacerHeight }}
        aria-hidden="true"
      />

      <header
        ref={navRef}
        className="prototype-nav"
        aria-label="Prototype review navigation"
      >
        <div className="prototype-nav__actions">
          <button
            ref={menuButtonRef}
            type="button"
            className={`prototype-nav__menu-btn${panelOpen ? ' is-active' : ''}`}
            aria-label="Open page navigation"
            aria-haspopup="dialog"
            aria-expanded={panelOpen}
            onClick={() => setPanelOpen((open) => !open)}
          >
            <svg
              className="prototype-nav__menu-icon"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M4 7h16M4 12h16M4 17h16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="prototype-nav__brand">
          <span className="prototype-nav__eyebrow">Theme</span>
          <span className="prototype-nav__title">
            {getVariationById(activeFlowId, activeVariationId)?.label ??
              activeFlow?.label ??
              'Theme'}
          </span>
        </div>

        <nav className="prototype-nav__flows" aria-label="Flows">
          <div className="prototype-nav__toggle" role="group" aria-label="Select flow">
            {navConfig.map((flow) => {
              const isActive = flow.id === activeFlowId
              return (
                <button
                  key={flow.id}
                  type="button"
                  className={`prototype-nav__toggle-btn${isActive ? ' is-active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => onFlowChange(flow.id)}
                >
                  {flow.label}
                </button>
              )
            })}
          </div>
        </nav>

        <div className="prototype-nav__end">
          {showVariations && activeFlow ? (
            <div className="prototype-nav__variations">
              <label className="prototype-nav__sr-only" htmlFor="variation-select">
                Variation
              </label>
              <select
                id="variation-select"
                className="prototype-nav__select"
                value={activeVariationId}
                aria-label="Select variation"
                onChange={(event) => onVariationChange(event.target.value)}
              >
                {activeFlow.variations.map((variation) => (
                  <option key={variation.id} value={variation.id}>
                    {variation.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {showPalette ? (
            <>
              <PaletteMenu value={dotPalette} onChange={onDotPaletteChange} />
              <button
                type="button"
                role="switch"
                aria-checked={dotGradient}
                className={`prototype-nav__switch${dotGradient ? ' is-on' : ''}`}
                onClick={() => onDotGradientChange(!dotGradient)}
              >
                <span className="prototype-nav__switch-track" aria-hidden="true">
                  <span className="prototype-nav__switch-thumb" />
                </span>
                <span>Gradient</span>
              </button>
            </>
          ) : null}

          {showLoaderVersion ? (
            <select
              className="prototype-nav__select"
              value={loaderVersion}
              aria-label="Loader version"
              onChange={(event) =>
                onLoaderVersionChange(event.target.value as LoaderVersion)
              }
            >
              {loaderVersionOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </header>

      <PageSidePanel
        open={panelOpen}
        pages={pages}
        activePageId={activePageId}
        onClose={() => setPanelOpen(false)}
        onPageChange={onPageChange}
      />
    </>
  )
}
