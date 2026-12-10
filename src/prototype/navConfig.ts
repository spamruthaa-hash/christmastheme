export type PageConfig = {
  id: string
  label: string
}

export type VariationConfig = {
  id: string
  label: string
  pages: readonly PageConfig[]
}

export type FlowConfig = {
  id: string
  label: string
  variations: readonly VariationConfig[]
}

/**
 * Prototype review navigation config.
 * Edit labels, add/remove flows, variations, or pages here — the nav updates automatically.
 * Variation-level controls appear only when a flow has more than one variation.
 * Pages for the active variation open from the kebab → side panel.
 */
export const navConfig: readonly FlowConfig[] = [
  {
    id: 'flow-a',
    label: 'Dot Matrix',
    variations: [
      {
        id: 'christmas',
        label: 'Christmas',
        pages: [
          { id: 'signup', label: 'Sign-up' },
          { id: 'loader', label: 'Loader' },
          { id: 'note', label: 'Note' },
          { id: 'dashboard', label: 'Dashboard' },
        ],
      },
      {
        id: 'new-year',
        label: 'New Year',
        pages: [
          { id: 'signup', label: 'Sign-up' },
          { id: 'loader', label: 'Loader' },
          { id: 'note', label: 'Note' },
          { id: 'dashboard', label: 'Dashboard' },
        ],
      },
      {
        id: 'thanks',
        label: 'Note of Thanks',
        pages: [
          { id: 'signup', label: 'Sign-up' },
          { id: 'loader', label: 'Loader' },
          { id: 'note', label: 'Note' },
          { id: 'dashboard', label: 'Dashboard' },
        ],
      },
    ],
  },
  {
    id: 'flow-b',
    label: 'Pixel Art',
    variations: [
      {
        id: 'christmas',
        label: 'Christmas',
        pages: [
          { id: 'signup', label: 'Sign-up' },
          { id: 'loader', label: 'Loader' },
          { id: 'note', label: 'Note' },
          { id: 'dashboard', label: 'Dashboard' },
          { id: 'tasks-empty', label: 'My Task Empty State' },
          { id: 'tasks-no-results', label: 'My Task - No search results' },
        ],
      },
      {
        id: 'new-year',
        label: 'New Year',
        pages: [
          { id: 'signup', label: 'Sign-up' },
          { id: 'loader', label: 'Loader' },
          { id: 'note', label: 'Note' },
          { id: 'dashboard', label: 'Dashboard' },
        ],
      },
    ],
  },
] as const

export const defaultFlowId = navConfig[0].id
export const defaultVariationId = navConfig[0].variations[0].id
export const defaultPageId = navConfig[0].variations[0].pages[0].id

export function getFlowById(flowId: string): FlowConfig | undefined {
  return navConfig.find((flow) => flow.id === flowId)
}

export function getVariationById(
  flowId: string,
  variationId: string,
): VariationConfig | undefined {
  return getFlowById(flowId)?.variations.find(
    (variation) => variation.id === variationId,
  )
}

export function getDefaultVariationId(flowId: string): string | undefined {
  return getFlowById(flowId)?.variations[0]?.id
}

export function getDefaultPageId(
  flowId: string,
  variationId: string,
): string | undefined {
  return getVariationById(flowId, variationId)?.pages[0]?.id
}

export function getPagesForVariation(
  flowId: string,
  variationId: string,
): readonly PageConfig[] {
  return getVariationById(flowId, variationId)?.pages ?? []
}
