import { appRoles } from '@shared/core/roles'
import { type NbasePermission, nbasePermissions } from '@shared/generated/nbase-permissions'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'
import { CheckboxSetting, NumberSetting, SelectSetting, SwitchSetting, TextSetting } from '../../form-builder/ui/inspector-controls'

export type IssueLookup = (path: string) => string | undefined

type Navigation = { icon?: string; order: number; section: string } | null

type IconTree = { readonly [key: string]: string | IconTree }

function collectIconPaths(tree: IconTree, prefix = ''): Array<{ icon: AppIconName; path: string }> {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [{ icon: value as AppIconName, path: `${prefix}${key}` }] : collectIconPaths(value, `${prefix}${key}.`)
  )
}

const iconOptions = [
  { id: '', label: 'Sin icono' },
  ...collectIconPaths(appIcons).map(option => ({
    icon: <AppIcon className="shrink-0" icon={option.icon} size={18} />,
    id: option.path,
    label: option.path,
  })),
]

function IconSetting({ onChange, value }: { onChange: (path: string | undefined) => void; value: string | undefined }) {
  return (
    <SelectSetting isSearchable label="Icono" onChange={path => onChange(path || undefined)} options={iconOptions} value={value ?? ''} />
  )
}

export function NavigationSettings({
  issue,
  onChange,
  prefix,
  requireIcon = false,
  sections,
  value,
}: {
  issue: IssueLookup
  onChange: (value: Navigation) => void
  prefix: string
  requireIcon?: boolean
  sections: string[]
  value: Navigation
}) {
  return (
    <div className="flex flex-col gap-3">
      <SwitchSetting
        description="Agrega la ruta al menú del shell."
        isSelected={value !== null}
        label="Mostrar en la navegación"
        onChange={isSelected =>
          onChange(isSelected ? { icon: requireIcon ? 'page.docs' : undefined, order: 100, section: 'General' } : null)
        }
      />
      {value ? (
        <>
          <TextSetting
            description={
              sections.length > 0 ? (
                <span className="flex flex-wrap gap-1 pt-1">
                  {sections.map(section => (
                    <button
                      className="rounded-full border border-separator px-2 py-px text-[11.5px] text-muted hover:border-primary/40 hover:text-foreground"
                      key={section}
                      onClick={() => onChange({ ...value, section })}
                      type="button"
                    >
                      {section}
                    </button>
                  ))}
                </span>
              ) : undefined
            }
            error={issue(`${prefix}.section`)}
            label="Sección"
            onChange={section => onChange({ ...value, section })}
            value={value.section}
          />
          <div className="grid grid-cols-[1fr_96px] gap-3">
            <IconSetting onChange={icon => onChange({ ...value, icon })} value={value.icon} />
            <NumberSetting
              error={issue(`${prefix}.order`)}
              label="Orden"
              minValue={0}
              onChange={order => onChange({ ...value, order: order ?? 100 })}
              value={value.order}
            />
          </div>
        </>
      ) : null}
    </div>
  )
}

type AccessValue = { permissions: NbasePermission[]; roles: string[] }

const toggle = <Item,>(list: Item[], item: Item, isSelected: boolean) =>
  isSelected ? [...list, item] : list.filter(entry => entry !== item)

export function PermissionsSetting({
  description,
  label = 'Permisos',
  onChange,
  value,
}: {
  description?: string
  label?: string
  onChange: (permissions: NbasePermission[]) => void
  value: NbasePermission[]
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {nbasePermissions.map(permission => (
          <CheckboxSetting
            isSelected={value.includes(permission)}
            key={permission}
            label={permission}
            onChange={isSelected => onChange(toggle(value, permission, isSelected))}
          />
        ))}
      </div>
      {description ? <span className="text-[12px] text-muted">{description}</span> : null}
    </div>
  )
}

export function AccessSetting({
  description = 'Sin permisos ni roles, basta con iniciar sesión.',
  onChange,
  permissionsLabel,
  value,
}: {
  description?: string
  onChange: (value: Partial<AccessValue>) => void
  permissionsLabel?: string
  value: AccessValue
}) {
  return (
    <div className="flex flex-col gap-3">
      <PermissionsSetting label={permissionsLabel} onChange={permissions => onChange({ permissions })} value={value.permissions} />
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium text-foreground">Roles</span>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {Object.entries(appRoles).map(([key, label]) => (
            <CheckboxSetting
              isSelected={value.roles.includes(key)}
              key={key}
              label={String(label)}
              onChange={isSelected => onChange({ roles: toggle(value.roles, key, isSelected) })}
            />
          ))}
        </div>
      </div>
      <span className="text-[12px] text-muted">
        {description} Preferir permisos: un rol nuevo del backend obtiene acceso sin cambiar el código.
      </span>
    </div>
  )
}
