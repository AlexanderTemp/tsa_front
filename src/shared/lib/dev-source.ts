import * as React from 'react'
import { readStorage, removeStorage, writeStorage } from '@/shared/lib/browser-storage'

const storageKey = 'dev_source_links_v1'
const listeners = new Set<() => void>()
let isEnabled = import.meta.env.DEV && readStorage(storageKey) === '1'

export const devSourceActions = {
  toggle() {
    isEnabled = !isEnabled
    if (isEnabled) writeStorage(storageKey, '1')
    else removeStorage(storageKey)
    for (const listener of listeners) listener()
  },
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useDevSourceLinks() {
  return React.useSyncExternalStore(
    subscribe,
    () => isEnabled,
    () => false
  )
}

const sourcePattern = /\/(src\/[^\s?:)"']+\.[jt]sx?)/g
const frameworkPrefixes = ['src/shared/', 'src/app/']

export function sourceFromStack(stack: string | null | undefined) {
  for (const [, file] of stack?.matchAll(sourcePattern) ?? []) {
    if (file && !frameworkPrefixes.some(prefix => file.startsWith(prefix))) return file
  }
  return undefined
}

/** En desarrollo, Vite reescribe `import('./pages/x')` como `import("/src/.../x.tsx")`. */
export function sourceFromLoader(loader: () => unknown) {
  return sourceFromStack(loader.toString())
}

export function useOwnerSource() {
  // #v-ifdef DEV
  const isVisible = useDevSourceLinks()
  if (isVisible) return sourceFromStack(React.captureOwnerStack?.())
  // #v-endif
  return undefined
}

export function openInEditor(file: string) {
  return fetch(`/__open-in-editor?file=${encodeURIComponent(file)}`)
}

const generatedFormPattern = /^src\/features\/([^/]+)\/components\/(.+)-form\.tsx$/
const formEditorUrls = new Map<string, Promise<string | undefined>>()

/** Solo los formularios con un spec válido se pueden abrir en el editor de formularios. */
function findFormEditorUrl(file: string) {
  const [, feature = '', name = ''] = generatedFormPattern.exec(file) ?? []
  if (!feature) return Promise.resolve(undefined)

  const key = `${feature}/${name}`
  let url = formEditorUrls.get(key)
  if (!url) {
    url = fetch(`/__form-builder/spec?${new URLSearchParams({ feature, name })}`)
      .then(response => (response.ok ? `/__dev/formularios?${new URLSearchParams({ editar: key })}` : undefined))
      .catch(() => undefined)
    formEditorUrls.set(key, url)
  }
  return url
}

export function useFormEditorUrl(file: string | undefined) {
  const [url, setUrl] = React.useState<{ file: string; url: string | undefined }>()

  React.useEffect(() => {
    if (!file) return
    let isCurrent = true
    void findFormEditorUrl(file).then(next => {
      if (isCurrent) setUrl({ file, url: next })
    })
    return () => {
      isCurrent = false
    }
  }, [file])

  return url?.file === file ? url?.url : undefined
}
