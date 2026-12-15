import { useCallback, useMemo, useState } from 'react'
import FlowStage from './prototype/FlowStage'
import PrototypeNav from './prototype/PrototypeNav'
import {
  defaultFlowId,
  defaultPageId,
  defaultVariationId,
  getDefaultPageId,
  getDefaultVariationId,
  getVariationById,
} from './prototype/navConfig'
import {
  DotGradientContext,
  DotPaletteContext,
  type DotPalette,
} from './prototype/palette'
import { LoaderVersionContext, type LoaderVersion } from './prototype/loaderVersion'
import {
  getShareDefaults,
  isShareModeActive,
  syncSharePage,
} from './prototype/shareMode'
import './styles/global.css'
import './styles/prototype-nav.css'

export default function App() {
  const shareDefaults = useMemo(() => getShareDefaults(), [])
  const shareMode = Boolean(shareDefaults)

  const [activeFlowId, setActiveFlowId] = useState(
    shareDefaults?.flowId ?? defaultFlowId,
  )
  const [activeVariationId, setActiveVariationId] = useState(
    shareDefaults?.variationId ?? defaultVariationId,
  )
  const [activePageId, setActivePageId] = useState(
    shareDefaults?.pageId ?? defaultPageId,
  )
  const [dotPalette, setDotPalette] = useState<DotPalette>(
    shareDefaults?.palette ?? 'blue',
  )
  const [dotGradient, setDotGradient] = useState(shareDefaults?.gradient ?? true)
  const [loaderVersion, setLoaderVersion] = useState<LoaderVersion>('v1')

  const handleFlowChange = (flowId: string) => {
    if (shareMode || isShareModeActive()) return

    setActiveFlowId(flowId)

    // Keep the same theme + page when swapping Dot Matrix ↔ Pixel Art
    const variationStillExists = Boolean(
      getVariationById(flowId, activeVariationId),
    )
    const nextVariation = variationStillExists
      ? activeVariationId
      : getDefaultVariationId(flowId)
    if (!nextVariation) return

    setActiveVariationId(nextVariation)

    const pageStillExists = getVariationById(flowId, nextVariation)?.pages.some(
      (page) => page.id === activePageId,
    )
    if (!pageStillExists) {
      const fallback = getDefaultPageId(flowId, nextVariation)
      if (fallback) setActivePageId(fallback)
    }
  }

  const handleVariationChange = (variationId: string) => {
    if (shareMode || isShareModeActive()) return

    setActiveVariationId(variationId)

    // Keep the current page — only swap the theme for this screen
    const variation = getVariationById(activeFlowId, variationId)
    const pageStillExists = variation?.pages.some(
      (page) => page.id === activePageId,
    )
    if (!pageStillExists) {
      const fallback = getDefaultPageId(activeFlowId, variationId)
      if (fallback) setActivePageId(fallback)
    }
  }

  const handleNavigate = useCallback((pageId: string) => {
    setActivePageId(pageId)
    syncSharePage(pageId)
  }, [])

  return (
    <div className={`app-shell${shareMode ? ' app-shell--share' : ''}`}>
      {shareMode ? null : (
        <PrototypeNav
          activeFlowId={activeFlowId}
          activeVariationId={activeVariationId}
          activePageId={activePageId}
          onFlowChange={handleFlowChange}
          onVariationChange={handleVariationChange}
          onPageChange={setActivePageId}
          dotPalette={dotPalette}
          onDotPaletteChange={setDotPalette}
          dotGradient={dotGradient}
          onDotGradientChange={setDotGradient}
          loaderVersion={loaderVersion}
          onLoaderVersionChange={setLoaderVersion}
        />
      )}
      <DotPaletteContext.Provider value={dotPalette}>
        <DotGradientContext.Provider value={dotGradient}>
          <LoaderVersionContext.Provider value={loaderVersion}>
            <FlowStage
              flowId={activeFlowId}
              variationId={activeVariationId}
              pageId={activePageId}
              onNavigate={handleNavigate}
            />
          </LoaderVersionContext.Provider>
        </DotGradientContext.Provider>
      </DotPaletteContext.Provider>
    </div>
  )
}
