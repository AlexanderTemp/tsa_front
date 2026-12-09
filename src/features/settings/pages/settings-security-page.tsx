import { useState } from 'react'
import { appConfig } from '@/shared/config/app-config'
import { changePassword } from '@/shared/lib/auth-client'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { SectionCard } from '@/shared/ui/section-card'
import { withSuccessToast } from '@/shared/ui/toast/app-toast'
import { SettingsChangePasswordForm } from '../components/change-password-form'
import { SettingsUnavailableAlert } from '../components/settings-unavailable-alert'

const submitChangePassword = withSuccessToast(changePassword)

export function SettingsSecurityPage() {
  const hasPassword = useAuthSelector(snapshot => snapshot.user?.hasPassword ?? false)
  // Montar el formulario de nuevo lo vacía después de cambiar la contraseña.
  const [formKey, setFormKey] = useState(0)

  if (appConfig.auth.skip) {
    return (
      <SettingsUnavailableAlert
        description="La configuración de seguridad no está disponible cuando la autenticación está desactivada."
        title="Configuración no disponible"
      />
    )
  }

  if (!hasPassword) {
    return (
      <SettingsUnavailableAlert
        description="Tu cuenta ingresa con Ciudadanía Digital y no tiene una contraseña local que cambiar."
        title="Sin contraseña local"
      />
    )
  }

  return (
    <SectionCard
      description="Debe tener al menos 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial."
      title="Cambiar contraseña"
    >
      <div className="max-w-xl">
        <SettingsChangePasswordForm key={formKey} onSubmitted={() => setFormKey(key => key + 1)} submitAction={submitChangePassword} />
      </div>
    </SectionCard>
  )
}
