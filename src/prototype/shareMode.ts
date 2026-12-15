import {
  defaultPageId,
  getVariationById,
} from './navConfig'

/** Clean share link: Dot Matrix Christmas, blue artwork only, no prototype header. */
export const CHRISTMAS_BLUE_SHARE = 'christmas-blue' as const

export type ShareMode = typeof CHRISTMAS_BLUE_SHARE | null

const SHARE_FLOW_ID = 'flow-a'
const SHARE_VARIATION_ID = 'christmas'
const SHARE_PALETTE = 'blue' as const

function readSearchParams(): URLSearchParams {
  return new URLSearchParams(window.location.search)
}

export function getShareMode(): ShareMode {
  const share = readSearchParams().get('share')
  if (share === CHRISTMAS_BLUE_SHARE) return CHRISTMAS_BLUE_SHARE
  return null
}

export function isShareModeActive(): boolean {
  return getShareMode() !== null
}

export function getShareDefaults(share: ShareMode = getShareMode()) {
  if (share !== CHRISTMAS_BLUE_SHARE) {
    return null
  }

  const pageParam = readSearchParams().get('page')
  const variation = getVariationById(SHARE_FLOW_ID, SHARE_VARIATION_ID)
  const pageOk = variation?.pages.some((page) => page.id === pageParam)
  const pageId = pageOk && pageParam ? pageParam : defaultPageId

  return {
    flowId: SHARE_FLOW_ID,
    variationId: SHARE_VARIATION_ID,
    pageId,
    palette: SHARE_PALETTE,
    gradient: true,
  }
}

/** Keep the share URL in sync when the visitor moves through pages. */
export function syncSharePage(pageId: string) {
  if (!isShareModeActive()) return

  const url = new URL(window.location.href)
  url.searchParams.set('share', CHRISTMAS_BLUE_SHARE)
  url.searchParams.set('page', pageId)
  window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`)
}

export function christmasBlueSharePath(pageId = defaultPageId): string {
  const params = new URLSearchParams({
    share: CHRISTMAS_BLUE_SHARE,
    page: pageId,
  })
  return `/?${params.toString()}`
}
