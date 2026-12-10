import type { ComponentType } from 'react'
import DashboardPage from '../flows/flow-a/dot-matrix/DashboardPage'
import LoaderPage from '../flows/flow-a/dot-matrix/LoaderPage'
import NotePage from '../flows/flow-a/dot-matrix/NotePage'
import NewYearNotePage from '../flows/flow-a/dot-matrix/NewYearNotePage'
import SignupPage from '../flows/flow-a/dot-matrix/SignupPage'
import ThanksNotePage from '../flows/flow-a/dot-matrix/ThanksNotePage'
import PixelArtSignupPage from '../flows/flow-b/pixel-art/SignupPage'
import PixelArtLoaderPage from '../flows/flow-b/pixel-art/LoaderPage'
import PixelArtNotePage from '../flows/flow-b/pixel-art/NotePage'
import PixelArtNewYearNotePage from '../flows/flow-b/pixel-art/NewYearNotePage'
import PixelArtDashboardPage from '../flows/flow-b/pixel-art/DashboardPage'
import PixelArtMyTasksEmptyPage from '../flows/flow-b/pixel-art/MyTasksEmptyPage'
import PixelArtMyTasksNoResultsPage from '../flows/flow-b/pixel-art/MyTasksNoResultsPage'
import PlaceholderPage from '../flows/shared/PlaceholderPage'
import { getFlowById, getVariationById } from './navConfig'

export type PageProps = {
  flowLabel: string
  variationLabel: string
  pageLabel: string
  onNavigate: (pageId: string) => void
}

/**
 * Maps flowId → variationId → pageId → component.
 * Unregistered pages fall back to PlaceholderPage.
 */
export const pageRegistry: Record<
  string,
  Record<string, Record<string, ComponentType<PageProps>>>
> = {
  'flow-a': {
    christmas: {
      signup: SignupPage,
      loader: LoaderPage,
      note: NotePage,
      dashboard: DashboardPage,
    },
    'new-year': {
      signup: SignupPage,
      loader: LoaderPage,
      note: NewYearNotePage,
      dashboard: DashboardPage,
    },
    thanks: {
      signup: SignupPage,
      loader: LoaderPage,
      note: ThanksNotePage,
      dashboard: DashboardPage,
    },
  },
  'flow-b': {
    christmas: {
      signup: PixelArtSignupPage,
      loader: PixelArtLoaderPage,
      note: PixelArtNotePage,
      dashboard: PixelArtDashboardPage,
      'tasks-empty': PixelArtMyTasksEmptyPage,
      'tasks-no-results': PixelArtMyTasksNoResultsPage,
    },
    'new-year': {
      signup: PixelArtSignupPage,
      note: PixelArtNewYearNotePage,
      dashboard: DashboardPage,
    },
  },
}

export function resolvePage(
  flowId: string,
  variationId: string,
  pageId: string,
): { Component: ComponentType<PageProps>; meta: Omit<PageProps, 'onNavigate'> } | null {
  const flow = getFlowById(flowId)
  const variation = getVariationById(flowId, variationId)
  const page = variation?.pages.find((entry) => entry.id === pageId)

  if (!flow || !variation || !page) {
    return null
  }

  const meta = {
    flowLabel: flow.label,
    variationLabel: variation.label,
    pageLabel: page.label,
  }

  const Component =
    pageRegistry[flowId]?.[variationId]?.[pageId] ?? PlaceholderPage

  return { Component, meta }
}
