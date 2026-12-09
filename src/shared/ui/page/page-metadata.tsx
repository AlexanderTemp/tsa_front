import { type ReactNode, useEffect } from 'react'
import { useLocation, useMatches } from 'react-router-dom'
import { appConfig } from '@/shared/config/app-config'

type RouteMetadataHandle = {
  title?: string
  description?: string
  noIndex?: boolean
}

export type PageMetadataProps = {
  children?: ReactNode
  title?: string
  description?: string
  keywords?: string[]
  canonical?: string
  noIndex?: boolean
}

function isRouteMetadataHandle(value: unknown): value is RouteMetadataHandle {
  if (!value || typeof value !== 'object') {
    return false
  }

  return 'title' in value || 'description' in value || 'noIndex' in value
}

function getCurrentRouteMetadata(matches: ReturnType<typeof useMatches>) {
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const handle = matches[index]?.handle

    if (isRouteMetadataHandle(handle)) {
      return handle
    }
  }

  return undefined
}

function resolveTitle(title: string | undefined, siteName: string) {
  if (!title) {
    return siteName
  }

  return title.includes(siteName) ? title : `${title} | ${siteName}`
}

function resolveCanonicalUrl(canonical: string | undefined, pathname: string, search: string, hash: string) {
  if (canonical) {
    return canonical
  }

  if (typeof window === 'undefined') {
    return undefined
  }

  return new URL(`${pathname}${search}${hash}`, window.location.origin).toString()
}

export function PageMetadata({ children, title, description, keywords, canonical, noIndex }: PageMetadataProps) {
  const location = useLocation()
  const matches = useMatches()
  const routeMetadata = getCurrentRouteMetadata(matches)
  const siteName = appConfig.app.name
  const resolvedTitle = resolveTitle(title ?? routeMetadata?.title, siteName)
  const resolvedDescription = description ?? routeMetadata?.description ?? appConfig.app.description
  const resolvedNoIndex = noIndex ?? routeMetadata?.noIndex ?? false
  const robots = resolvedNoIndex ? 'noindex,nofollow' : 'index,follow'
  const canonicalUrl = resolveCanonicalUrl(canonical, location.pathname, location.search, location.hash)

  // index.html declara estas etiquetas para las vistas previas sin JavaScript: se actualizan en
  // lugar de renderizar copias. El resto las eleva React 19 al <head>.
  useEffect(() => {
    document.title = resolvedTitle
    setMetaContent('name', 'description', resolvedDescription)
    setMetaContent('property', 'og:title', resolvedTitle)
    setMetaContent('property', 'og:description', resolvedDescription)
    setMetaContent('name', 'twitter:title', resolvedTitle)
    setMetaContent('name', 'twitter:description', resolvedDescription)
  }, [resolvedTitle, resolvedDescription])

  return (
    <>
      {keywords?.length ? <meta name="keywords" content={keywords.join(', ')} /> : null}
      <meta name="robots" content={robots} />
      {canonicalUrl ? <link rel="canonical" href={canonicalUrl} /> : null}
      {canonicalUrl ? <meta property="og:url" content={canonicalUrl} /> : null}
      {children}
    </>
  )
}

function setMetaContent(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)

  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.append(element)
  }

  element.content = content
}
