import { Button, Modal, Typography } from '@heroui/react'
import { Command } from 'cmdk'
import { matchSorter } from 'match-sorter'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { resolveSearchEntries } from '@/app/search/search-registry'
import { appConfig } from '@/shared/config/app-config'
import { useMediaQuery } from '@/shared/hooks/use-media-query'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { getAllTags, usePreferencesSelector } from '@/shared/stores/preferences.store'
import { searchActions, useSearchSelector } from '@/shared/stores/search.store'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { AppKbd, SearchShortcutKbd } from '@/shared/ui/kbd'

const searchSectionBadgeClassName = 'shrink-0 rounded-full border border-border px-1.5 py-0 text-[10px] leading-5 uppercase text-muted/80'

const isSameTag = (left: string, right: string) => left.toLowerCase() === right.toLowerCase()

/** @public */
export function SearchTriggerButton() {
  return (
    <Button onPress={() => searchActions.open()} size="sm" variant="secondary">
      <AppIcon icon={appIcons.action.search} size={16} />
      Buscar
      <SearchShortcutKbd />
    </Button>
  )
}

export function AppSearch() {
  const navigate = useNavigate()
  const location = useLocation()
  const isMobile = useMediaQuery('(max-width: 768px)')
  const isOpen = useSearchSelector(snapshot => snapshot.isOpen)
  const query = useSearchSelector(snapshot => snapshot.query)
  const isAuthenticated = useAuthSelector(snapshot => snapshot.isAuthenticated)
  const role = useAuthSelector(snapshot => snapshot.role)
  const permissions = useAuthSelector(snapshot => snapshot.permissions)

  const tagsByPath = usePreferencesSelector(snapshot => snapshot.preferences.tags)
  const entries = useMemo(
    () => resolveSearchEntries({ isAuthenticated, role, permissions }).map(entry => ({ ...entry, tags: tagsByPath[entry.to] ?? [] })),
    [isAuthenticated, role, permissions, tagsByPath]
  )
  const inputRef = useRef<HTMLInputElement>(null)
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const availableTags = useMemo(() => getAllTags(Object.fromEntries(entries.map(entry => [entry.to, entry.tags]))), [entries])
  // Una etiqueta que ya no tiene páginas visibles (otro rol, etiqueta borrada) deja de filtrar.
  const activeTag = availableTags.find(tag => selectedTag !== null && isSameTag(tag, selectedTag)) ?? null
  const results = useMemo(() => {
    const candidates = activeTag ? entries.filter(entry => entry.tags.some(tag => isSameTag(tag, activeTag))) : entries

    if (!query.trim()) {
      return candidates
    }

    return matchSorter(candidates, query, {
      keys: ['title', 'description', item => item.tags, item => item.keywords],
    }).slice(0, appConfig.search.maxResults)
  }, [activeTag, entries, query])
  const groupedResults = useMemo(() => {
    const groups: Array<{ items: typeof results; section: string }> = []
    const groupIndex = new Map<string, (typeof groups)[number]>()

    for (const item of results) {
      const section = item.section || 'General'
      const currentGroup = groupIndex.get(section)

      if (currentGroup) {
        currentGroup.items.push(item)
        continue
      }

      const nextGroup = { items: [item], section }
      groupIndex.set(section, nextGroup)
      groups.push(nextGroup)
    }

    return groups
  }, [results])

  useEffect(() => {
    if (location.pathname) {
      searchActions.close()
    }
  }, [location.pathname])

  useEffect(() => {
    if (!isOpen) {
      setSelectedTag(null)
    }
  }, [isOpen])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const hotkeyPressed = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)

      if (!hotkeyPressed) {
        return
      }

      event.preventDefault()

      if (isOpen) {
        searchActions.close()
        return
      }

      searchActions.open()
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  const hasQuery = query.trim().length > 0

  return (
    <Modal.Backdrop
      isDismissable
      isKeyboardDismissDisabled={false}
      isOpen={isOpen}
      onOpenChange={nextIsOpen => {
        if (!nextIsOpen) {
          searchActions.close()
        }
      }}
      variant="blur"
    >
      <Modal.Container placement={isMobile ? 'bottom' : 'top'} scroll="inside" size="lg">
        <Modal.Dialog
          aria-label="Búsqueda global"
          className="overflow-hidden rounded-xl border border-border bg-content1/95 p-0 shadow-overlay"
        >
          <Modal.Body className="p-0">
            <Command label="App search" shouldFilter={false}>
              <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                <AppIcon className="text-muted" icon={appIcons.action.search} size={18} />
                <Command.Input
                  ref={inputRef}
                  autoFocus
                  className="min-w-0 flex-1 bg-transparent text-[14px] text-foreground outline-hidden placeholder:text-muted/70"
                  placeholder="Buscar páginas, secciones o etiquetas…"
                  value={query}
                  onValueChange={value => searchActions.setQuery(value)}
                />
                {hasQuery ? (
                  <button
                    aria-label="Limpiar búsqueda"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-muted hover:bg-content2 hover:text-foreground"
                    onClick={() => searchActions.setQuery('')}
                    type="button"
                  >
                    <AppIcon icon={appIcons.action.close} size={14} />
                  </button>
                ) : null}
              </div>

              {availableTags.length > 0 ? (
                <fieldset className="flex min-w-0 flex-wrap items-center gap-1.5 border-b border-border px-4 py-2">
                  <legend className="sr-only">Filtrar por etiqueta</legend>
                  <AppIcon className="text-muted" icon={appIcons.action.tag} size={14} />
                  {availableTags.map(tag => {
                    const isActive = activeTag !== null && isSameTag(tag, activeTag)

                    return (
                      <button
                        aria-pressed={isActive}
                        className={`rounded-full border px-2 py-0.5 text-[11px] leading-4 transition-colors ${
                          isActive
                            ? 'border-primary/40 bg-primary/10 text-primary'
                            : 'border-border text-muted hover:bg-content2 hover:text-foreground'
                        }`}
                        key={tag}
                        onClick={() => {
                          setSelectedTag(isActive ? null : tag)
                          inputRef.current?.focus()
                        }}
                        type="button"
                      >
                        {tag}
                      </button>
                    )
                  })}
                </fieldset>
              ) : null}

              <Command.List className="flex max-h-96 flex-col overflow-y-auto p-2 scroll-py-2">
                {results.length === 0 ? (
                  <Command.Empty>
                    <div className="flex flex-col items-center gap-2 py-12 text-center">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-content2 text-muted">
                        <AppIcon icon={appIcons.action.search} size={18} />
                      </div>
                      <Typography.Paragraph size="sm">Sin resultados</Typography.Paragraph>
                      <Typography.Paragraph size="xs" color="muted">
                        No encontramos nada para "{query}"{activeTag ? ` con la etiqueta "${activeTag}"` : ''}
                      </Typography.Paragraph>
                    </div>
                  </Command.Empty>
                ) : null}

                {!hasQuery && !activeTag && results.length > 0 ? (
                  <Typography.Paragraph size="xs" color="muted" weight="medium" className="px-2 pb-1.5 pt-1 uppercase">
                    Sugerencias
                  </Typography.Paragraph>
                ) : null}

                {groupedResults.map(group => (
                  <div className="flex flex-col gap-1" key={group.section}>
                    <Typography.Paragraph size="xs" color="muted" weight="medium" className="px-2 pt-2 pb-0.5 uppercase first:pt-1">
                      {group.section}
                    </Typography.Paragraph>

                    {group.items.map(item => (
                      <Command.Item
                        className="group cursor-pointer rounded-lg px-2.5 py-2 text-muted transition-colors data-[selected=true]:bg-content2 data-[selected=true]:text-foreground"
                        key={item.id}
                        onSelect={() => {
                          searchActions.close()
                          void navigate(item.to)
                        }}
                        value={`${item.title} ${item.description || ''} ${item.tags.join(' ')} ${item.keywords.join(' ')}`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-content2/60 text-muted group-data-[selected=true]:border-primary/30 group-data-[selected=true]:bg-primary/10 group-data-[selected=true]:text-primary">
                            <AppIcon icon={item.icon || appIcons.object.file} size={16} />
                          </div>
                          <div className="flex min-w-0 flex-1 flex-col leading-tight">
                            <div className="flex min-w-0 items-center gap-2">
                              <Typography.Paragraph size="sm" weight="medium" truncate={true}>
                                {item.title}
                              </Typography.Paragraph>
                              {hasQuery ? <span className={searchSectionBadgeClassName}>{item.section}</span> : null}
                              {item.tags.map(tag => (
                                <span className={searchSectionBadgeClassName} key={tag}>
                                  {tag}
                                </span>
                              ))}
                            </div>
                            {item.description ? (
                              <Typography.Paragraph size="xs" color="muted" truncate={true} className="mt-0.5">
                                {item.description}
                              </Typography.Paragraph>
                            ) : null}
                          </div>
                          <AppIcon
                            className="shrink-0 opacity-0 transition-opacity group-data-[selected=true]:opacity-100"
                            icon={appIcons.layout.chevronRight}
                            size={14}
                          />
                        </div>
                      </Command.Item>
                    ))}
                  </div>
                ))}
              </Command.List>

              <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-[11px] text-muted">
                <div className="flex items-center gap-3 pointer-coarse:invisible">
                  <span className="flex items-center gap-1.5">
                    <AppKbd>↵</AppKbd>
                    Ir
                  </span>
                  <span className="flex items-center gap-1.5">
                    <AppKbd>↑</AppKbd>
                    <AppKbd>↓</AppKbd>
                    Navegar
                  </span>
                  <span className="flex items-center gap-1.5">
                    <AppKbd>Esc</AppKbd>
                    Cerrar
                  </span>
                </div>
                {results.length} resultado{results.length === 1 ? '' : 's'}
              </div>
            </Command>
          </Modal.Body>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  )
}
