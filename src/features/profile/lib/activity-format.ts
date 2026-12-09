import { auditActionLabels } from '@shared/schemas/admin/audit.schema'
import type { ActivityEvent, ActivityPerson } from '@shared/schemas/auth/activity.schema'
import { formatPersonName } from '@/shared/lib/person-name'
import type { AppIconName } from '@/shared/ui/icon/catalog'
import { appIcons } from '@/shared/ui/icon/catalog'

type ActivityTone = 'neutral' | 'warning' | 'danger'

export type ActivityEntry = {
  /** Otra persona que hizo la acción; las propias y las que ocurrieron sin sesión no la nombran. */
  author: ActivityPerson | null
  detail: string | null
  icon: AppIconName
  text: string
  tone: ActivityTone
}

type ActivityContext = {
  /** Nombres de los roles por código, para mostrar "Supervisor" en lugar de "SUPERVISOR". */
  roleNames?: ReadonlyMap<string, string>
  userId: string
}

const fieldLabels: Record<string, string> = {
  birthDate: 'fecha de nacimiento',
  code: 'código',
  description: 'descripción',
  documentNumber: 'documento',
  documentType: 'documento',
  email: 'correo',
  firstSurname: 'primer apellido',
  gender: 'género',
  givenNames: 'nombres',
  isActive: 'estado',
  name: 'nombre',
  order: 'orden',
  permissions: 'permisos',
  phone: 'teléfono',
  roleIds: 'roles',
  secondSurname: 'segundo apellido',
}

const failedLoginReasons: Record<string, string> = {
  inactive: 'Intento de inicio de sesión con la cuenta inactiva',
  // biome-ignore lint/style/useNamingConvention: motivo que envía el backend.
  invalid_credentials: 'Intento de inicio de sesión con una contraseña incorrecta',
  locked: 'Intento de inicio de sesión con la cuenta bloqueada',
}

const timeFormat = new Intl.DateTimeFormat('es-BO', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const textOf = (value: unknown) => (typeof value === 'string' && value ? value : null)

const textsOf = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [])

export function getActivityPersonName(person: ActivityPerson) {
  return formatPersonName([person.givenNames, person.firstSurname].filter(Boolean).join(' ')) || person.email
}

export function describeActivity(event: ActivityEvent, { roleNames, userId }: ActivityContext): ActivityEntry {
  const metadata = event.metadata && typeof event.metadata === 'object' ? (event.metadata as Record<string, unknown>) : {}
  const author = event.actor && event.actor.id !== userId ? event.actor : null
  const isOwnAccount = event.target?.id === userId
  const targetName = event.target ? getActivityPersonName(event.target) : 'otra persona'
  const roleName = (code: string) => roleNames?.get(code) ?? code
  const roles = textsOf(metadata.roles).map(roleName).join(', ') || null
  const fields = [...new Set(textsOf(metadata.fields).map(field => fieldLabels[field] ?? field))].join(', ')
  const changedFields = fields ? capitalize(fields) : null
  const code = textOf(metadata.code) ?? ''
  const isRemoved = metadata.removed === true

  const entry = (icon: AppIconName, text: string, detail: string | null = null, tone: ActivityTone = 'neutral'): ActivityEntry => ({
    author,
    detail,
    icon,
    text,
    tone,
  })

  switch (event.action) {
    case 'auth.register':
      return entry(appIcons.activity.accountAdded, 'Creaste tu cuenta')
    case 'auth.login':
      return entry(appIcons.activity.login, 'Iniciaste sesión con contraseña')
    case 'auth.ciudadania_login': {
      const resolution = textOf(metadata.resolution)
      if (resolution === 'created') return entry(appIcons.activity.accountAdded, 'Ingresaste por primera vez con Ciudadanía Digital')
      if (resolution === 'document') return entry(appIcons.activity.login, 'Vinculaste tu cuenta con Ciudadanía Digital')
      return entry(appIcons.activity.login, 'Iniciaste sesión con Ciudadanía Digital')
    }
    case 'auth.login_failed':
      return entry(
        appIcons.activity.loginFailed,
        failedLoginReasons[textOf(metadata.reason) ?? ''] ?? 'Intento fallido de inicio de sesión',
        null,
        'warning'
      )
    case 'auth.account_locked': {
      const lockedUntil = textOf(metadata.lockedUntil)
      const until = lockedUntil ? `Hasta las ${timeFormat.format(new Date(lockedUntil))}` : null
      return entry(appIcons.activity.locked, 'Tu cuenta se bloqueó por intentos fallidos', until, 'danger')
    }
    case 'auth.role_switched':
      return entry(appIcons.activity.role, `Cambiaste al rol ${roleName(textOf(metadata.role) ?? '')}`.trim())
    case 'auth.logout_all':
      return entry(appIcons.activity.sessions, 'Cerraste la sesión en todos tus dispositivos')
    case 'auth.refresh_token_reused':
      return entry(appIcons.activity.sessions, 'Se reutilizó una sesión ya renovada y se cerraron todas tus sesiones', null, 'danger')
    case 'user.created':
      if (!isOwnAccount) return entry(appIcons.activity.accountAdded, `Creaste la cuenta de ${targetName}`, roles)
      return entry(appIcons.activity.accountAdded, author ? 'creó tu cuenta' : 'Creaste tu cuenta', roles)
    case 'user.updated':
      if (!isOwnAccount) return entry(appIcons.activity.account, `Actualizaste los datos de ${targetName}`, changedFields)
      return entry(appIcons.activity.account, author ? 'actualizó tus datos' : 'Actualizaste tus datos', changedFields)
    case 'user.roles_changed':
      if (!isOwnAccount) return entry(appIcons.activity.role, `Cambiaste los roles de ${targetName}`, roles)
      return entry(appIcons.activity.role, author ? 'cambió tus roles' : 'Cambiaste tus roles', roles)
    case 'user.unlocked':
      if (!isOwnAccount) return entry(appIcons.activity.unlocked, `Desbloqueaste la cuenta de ${targetName}`)
      return entry(appIcons.activity.unlocked, author ? 'desbloqueó tu cuenta' : 'Desbloqueaste tu cuenta')
    case 'user.password_changed':
      return entry(appIcons.activity.password, 'Cambiaste tu contraseña')
    case 'user.photo_changed':
      return entry(appIcons.activity.photo, isRemoved ? 'Quitaste tu foto de perfil' : 'Cambiaste tu foto de perfil')
    case 'user.cover_changed':
      return entry(appIcons.activity.cover, isRemoved ? 'Quitaste la portada de tu perfil' : 'Cambiaste la portada de tu perfil')
    case 'user.deleted':
      return entry(appIcons.activity.accountRemoved, `Eliminaste la cuenta de ${targetName}`)
    case 'role.created':
      return entry(appIcons.activity.role, `Creaste el rol ${roleName(code)}`)
    case 'role.updated':
      return entry(appIcons.activity.role, `Actualizaste el rol ${roleName(code)}`, changedFields)
    case 'role.deleted':
      return entry(appIcons.activity.role, `Eliminaste el rol ${roleName(code)}`)
    case 'parameter.created':
      return entry(appIcons.activity.parameter, `Creaste la paramétrica ${code}`, textOf(metadata.group))
    case 'parameter.updated':
      return entry(appIcons.activity.parameter, `Actualizaste la paramétrica ${code}`, changedFields)
    case 'document_template.created':
      return entry(appIcons.activity.documentTemplate, `Creaste la plantilla de documento ${code}`)
    case 'document_template.updated':
      return entry(appIcons.activity.documentTemplate, `Actualizaste la plantilla de documento ${code}`, changedFields)
    case 'document_template.version_published':
      return entry(
        appIcons.activity.documentTemplate,
        `Publicaste una versión de la plantilla ${code}`,
        typeof metadata.version === 'number' ? `Versión ${metadata.version}` : null
      )
    default: {
      const label = auditActionLabels[event.action] ?? event.action
      return entry(appIcons.activity.event, author ? `registró: ${label}` : label)
    }
  }
}

const browsers: Array<[RegExp, string]> = [
  [/Edg\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/Firefox\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
]

const systems: Array<[RegExp, string]> = [
  [/Android/, 'Android'],
  [/iPhone|iPad|iPod/, 'iOS'],
  [/Windows/, 'Windows'],
  [/Mac OS X|Macintosh/, 'macOS'],
  [/CrOS/, 'ChromeOS'],
  [/Linux/, 'Linux'],
]

/** Navegador y sistema del User-Agent, como "Firefox en Linux"; si no los reconoce, el User-Agent recortado. */
export function describeDevice(userAgent: string | null) {
  if (!userAgent) return null
  const browser = browsers.find(([pattern]) => pattern.test(userAgent))?.[1]
  const system = systems.find(([pattern]) => pattern.test(userAgent))?.[1]
  if (browser && system) return `${browser} en ${system}`
  return browser ?? system ?? userAgent.slice(0, 60)
}

const dayFormat = new Intl.DateTimeFormat('es-BO', { weekday: 'long', day: 'numeric', month: 'long' })
const dayWithYearFormat = new Intl.DateTimeFormat('es-BO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`

/** "Hoy", "Ayer" o la fecha completa, para agrupar la actividad por día. */
export function getActivityDayLabel(date: Date, now = new Date()) {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  if (dayKey(date) === dayKey(now)) return 'Hoy'
  if (dayKey(date) === dayKey(yesterday)) return 'Ayer'
  return capitalize((date.getFullYear() === now.getFullYear() ? dayFormat : dayWithYearFormat).format(date))
}

export function formatActivityTime(date: Date) {
  return timeFormat.format(date)
}
