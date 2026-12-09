import { Chip, Typography } from '@heroui/react'
import { appConfig } from '@/shared/config/app-config'
import { formatPersonName } from '@/shared/lib/person-name'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { DescriptionList } from '@/shared/ui/description-list'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { SectionCard } from '@/shared/ui/section-card'
import { UserAvatar } from '@/shared/ui/user-avatar'
import { ProfilePhotoActions } from '../components/profile-photo-actions'
import { SettingsUnavailableAlert } from '../components/settings-unavailable-alert'

const birthDateFormat = new Intl.DateTimeFormat('es-BO', { dateStyle: 'long' })

function formatBirthDate(value?: string | null) {
  if (!value) {
    return 'Sin fecha registrada'
  }

  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(year, (month ?? 1) - 1, day ?? 1)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return birthDateFormat.format(date)
}

export function SettingsAccountPage() {
  const user = useAuthSelector(snapshot => snapshot.user)

  if (appConfig.auth.skip) {
    return (
      <SettingsUnavailableAlert
        description="La cuenta no está disponible cuando la autenticación está desactivada."
        title="Cuenta no disponible"
      />
    )
  }

  const firstName = formatPersonName(user?.givenNames)
  const lastName = formatPersonName([user?.firstSurname, user?.secondSurname].filter(Boolean).join(' '))
  const fullName = [firstName, lastName].filter(Boolean).join(' ') || 'Sin nombre registrado'
  const email = user?.email || 'Sin correo registrado'
  const document = user?.documentNumber ? `${user.documentType ?? ''} ${user.documentNumber}`.trim() : null
  const roleCount = user?.roles.length ?? 0

  return (
    <div className="flex flex-col gap-6">
      <SectionCard
        aside={
          <Chip color="success" size="sm" variant="soft">
            Sesión activa
          </Chip>
        }
        description="Resumen visible de la identidad actual dentro de la aplicación."
        title="Perfil operativo"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <UserAvatar size="xl" user={user} />
          <div className="min-w-0 flex-1">
            <Typography.Paragraph weight="semibold">{fullName}</Typography.Paragraph>
            <Typography.Paragraph size="sm" color="muted" className="mt-1 break-all">
              {email}
            </Typography.Paragraph>
            <div className="mt-4 flex flex-wrap gap-2">
              <Chip size="sm" variant="secondary">
                <AppIcon icon={appIcons.object.user} size={13} />
                <Chip.Label>{user?.activeRole.name ?? 'Sin rol'}</Chip.Label>
              </Chip>
              <Chip size="sm" variant="secondary">
                <AppIcon icon={appIcons.action.role} size={13} />
                <Chip.Label>
                  {roleCount} {roleCount === 1 ? 'rol' : 'roles'}
                </Chip.Label>
              </Chip>
            </div>
            <div className="mt-4">
              <ProfilePhotoActions hasPhoto={user?.hasPhoto ?? false} />
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard description="Campos básicos usados por auditoría, permisos y trazabilidad." title="Identidad">
        <DescriptionList
          columns={2}
          items={[
            { label: 'Nombre completo', value: fullName },
            { label: 'Documento', value: document || 'Sin documento registrado' },
            { label: 'Correo', value: email },
            { label: 'Fecha de nacimiento', value: formatBirthDate(user?.birthDate) },
          ]}
        />
      </SectionCard>

      <SectionCard
        aside={
          <Chip size="sm" variant="secondary">
            {roleCount}
          </Chip>
        }
        description="Permisos asignados al usuario dentro del proyecto base."
        title="Roles"
      >
        <div className="flex flex-wrap gap-2.5">
          {user?.roles.length ? (
            user.roles.map(role => (
              <Chip color="accent" key={role.id} variant="soft">
                <AppIcon icon={appIcons.action.role} size={13} />
                {role.name}
              </Chip>
            ))
          ) : (
            <Typography.Paragraph size="sm" color="muted">
              Sin roles asignados.
            </Typography.Paragraph>
          )}
        </div>
      </SectionCard>
    </div>
  )
}
