import { Chip } from '@heroui/react'
import type { SessionUser } from '@shared/core/types/auth.types'
import { DescriptionList } from '@/shared/ui/description-list'
import { appIcons } from '@/shared/ui/icon/catalog'
import { SectionCard } from '@/shared/ui/section-card'

const memberSinceFormat = new Intl.DateTimeFormat('es-BO', { dateStyle: 'long' })

function describeSignIn(user: SessionUser) {
  if (user.ciudadaniaLinked && user.hasPassword) return 'Contraseña y Ciudadanía Digital'
  return user.ciudadaniaLinked ? 'Ciudadanía Digital' : 'Contraseña'
}

export function ProfileDetails({ user }: { user: SessionUser }) {
  const document = user.documentNumber ? `${user.documentType ?? ''} ${user.documentNumber}`.trim() : null

  return (
    <SectionCard title="Datos de la cuenta">
      <div className="flex flex-col gap-5">
        <DescriptionList
          items={[
            { icon: appIcons.help.contact, label: 'Correo', value: <span className="break-all">{user.email}</span> },
            ...(document ? [{ icon: appIcons.activity.account, label: 'Documento', value: document }] : []),
            { icon: appIcons.activity.login, label: 'Ingresa con', value: describeSignIn(user) },
            { icon: appIcons.object.calendar, label: 'En la aplicación desde', value: memberSinceFormat.format(new Date(user.createdAt)) },
          ]}
        />
        <div className="flex flex-col gap-2">
          <h3 className="text-xs text-muted">Roles</h3>
          <ul className="flex flex-wrap gap-2">
            {user.roles.map(role => (
              <li key={role.id}>
                <Chip color={role.id === user.activeRole.id ? 'accent' : 'default'} size="sm" variant="soft">
                  {role.name}
                </Chip>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SectionCard>
  )
}
