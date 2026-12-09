import { Button, Chip, ToggleButton, ToggleButtonGroup } from '@heroui/react'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'
import { getFormNames } from '../core/naming'
import { type BuilderView, builderActions, useBuilderSelector } from '../state/form-builder.store'
import { DevIcon } from './dev-icon'

const views: Array<{ icon: 'design' | 'preview' | 'code'; id: BuilderView; label: string }> = [
  { icon: 'design', id: 'design', label: 'Diseño' },
  { icon: 'preview', id: 'preview', label: 'Vista previa' },
  { icon: 'code', id: 'code', label: 'Código' },
]

const iconButtonClassName = 'text-muted hover:text-foreground'

type BuilderToolbarProps = {
  isDirty: boolean
  issueMessages: string[]
  backLabel: string
  onBack: () => void
  showCatalogButton: boolean
  showInspectorButton: boolean
}

export function BuilderToolbar({ backLabel, isDirty, issueMessages, onBack, showCatalogButton, showInspectorButton }: BuilderToolbarProps) {
  const spec = useBuilderSelector(context => context.spec)
  const view = useBuilderSelector(context => context.view)
  const hasSource = useBuilderSelector(context => context.source !== null)
  const canUndo = useBuilderSelector(context => context.past.length > 0)
  const canRedo = useBuilderSelector(context => context.future.length > 0)
  const { formName } = getFormNames(spec)
  const shortcut = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform) ? '⌘' : 'Ctrl'

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-separator bg-content1 px-2 sm:gap-3 sm:px-3">
      <AppTooltip content={backLabel} placement="bottom">
        <Button aria-label={backLabel} className={iconButtonClassName} isIconOnly onPress={onBack} size="sm" variant="ghost">
          <DevIcon name="back" />
        </Button>
      </AppTooltip>

      {showCatalogButton ? (
        <Button aria-label="Agregar campos" onPress={() => builderActions.setOpenPanel('catalog')} size="sm" variant="secondary">
          <DevIcon name="addField" size={16} />
          <span className="hidden md:inline">Agregar</span>
        </Button>
      ) : null}

      <div className="flex min-w-0 items-center gap-2">
        <h1 className="hidden shrink-0 text-[14px] font-semibold text-foreground xl:block">Editor de formularios</h1>
        <span className="hidden text-muted/60 xl:inline">/</span>
        <span className="hidden min-w-0 truncate font-mono text-[12.5px] text-muted md:inline">
          {spec.feature}/{formName}
        </span>
        <Chip
          className="hidden shrink-0 sm:inline-flex"
          color={isDirty ? 'warning' : hasSource ? 'success' : 'default'}
          size="sm"
          variant="soft"
        >
          {isDirty ? 'Sin generar' : hasSource ? 'Generado' : 'Nuevo'}
        </Chip>
      </div>

      <ToggleButtonGroup
        aria-label="Vista"
        className="mx-auto"
        disallowEmptySelection
        onSelectionChange={keys => {
          const [key] = [...keys]
          if (key) builderActions.setView(key as BuilderView)
        }}
        selectedKeys={[view]}
        selectionMode="single"
        size="sm"
      >
        {views.map((option, index) => (
          <ToggleButton aria-label={option.label} id={option.id} key={option.id}>
            {index > 0 ? <ToggleButtonGroup.Separator /> : null}
            <DevIcon name={option.icon} size={15} />
            <span className="hidden lg:inline">{option.label}</span>
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <div className="hidden items-center gap-1 sm:flex">
        <AppTooltip content="Deshacer" placement="bottom" shortcut={`${shortcut} Z`}>
          <Button
            aria-label="Deshacer"
            className={iconButtonClassName}
            isDisabled={!canUndo}
            isIconOnly
            onPress={builderActions.undo}
            size="sm"
            variant="ghost"
          >
            <DevIcon name="undo" />
          </Button>
        </AppTooltip>
        <AppTooltip content="Rehacer" placement="bottom" shortcut={`${shortcut} ⇧ Z`}>
          <Button
            aria-label="Rehacer"
            className={iconButtonClassName}
            isDisabled={!canRedo}
            isIconOnly
            onPress={builderActions.redo}
            size="sm"
            variant="ghost"
          >
            <DevIcon name="redo" />
          </Button>
        </AppTooltip>
      </div>

      {issueMessages.length > 0 ? (
        <AppTooltip
          content={
            <ul className="flex flex-col gap-1">
              {[...new Set(issueMessages)].slice(0, 6).map(message => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          }
          placement="bottom"
          triggerAriaLabel={`${issueMessages.length} problemas en el formulario`}
          triggerClassName="inline-flex"
        >
          <Chip color="danger" size="sm" variant="soft">
            <DevIcon name="danger" size={14} />
            {issueMessages.length}
            <span className="hidden md:inline">{issueMessages.length === 1 ? 'problema' : 'problemas'}</span>
          </Chip>
        </AppTooltip>
      ) : null}

      {showInspectorButton ? (
        <Button aria-label="Propiedades" onPress={() => builderActions.setOpenPanel('inspector')} size="sm" variant="secondary">
          <DevIcon name="settings" size={16} />
          <span className="hidden md:inline">Propiedades</span>
        </Button>
      ) : null}

      <Button aria-label="Revisar y generar" isDisabled={view === 'code'} onPress={() => builderActions.setView('code')} size="sm">
        <DevIcon name="generate" size={16} />
        <span className="hidden md:inline">Revisar y generar</span>
      </Button>
    </header>
  )
}
