import { createContext, useContext } from 'react'

export const loaderVersionOptions = [
  { id: 'v1', label: 'Version 1' },
  { id: 'v2', label: 'Version 2' },
] as const

export type LoaderVersion = (typeof loaderVersionOptions)[number]['id']

export const LoaderVersionContext = createContext<LoaderVersion>('v1')

export function useLoaderVersion(): LoaderVersion {
  return useContext(LoaderVersionContext)
}
