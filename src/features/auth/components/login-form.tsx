import { Alert, Button, Separator, Typography } from '@heroui/react'
import type { LoginInput } from '@shared/schemas/auth/login.schema'
import { loginSchema } from '@shared/schemas/auth/login.schema'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { appConfig } from '@/shared/config/app-config'
import { paths } from '@/shared/config/paths'
import { loginWithCredentials, startCiudadaniaLogin } from '@/shared/lib/auth-client'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormPasswordField } from '@/shared/ui/form/form-password-field'
import { FormSubmitButton } from '@/shared/ui/form/form-submit-button'
import { FormTextField } from '@/shared/ui/form/form-text-field'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { CiudadaniaIcon } from '@/shared/ui/icons/ciudadania-icon'

export function LoginForm() {
  const navigate = useNavigate()
  const [authError, setAuthError] = useState<string | null>(null)

  const handleCiudadaniaLogin = async () => {
    setAuthError(null)
    const result = await startCiudadaniaLogin()

    if (result.status === 'error') {
      setAuthError(result.message || 'No se pudo iniciar el flujo de Ciudadanía Digital')
      return
    }

    window.location.href = result.url
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="font-semibold text-3xl text-foreground tracking-tight">Iniciar sesión</h2>
        <Typography.Paragraph color="muted">Ingresa con Ciudadanía Digital o con tu cuenta institucional.</Typography.Paragraph>
      </div>

      {authError ? (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Error de autenticación</Alert.Title>
            <Alert.Description>{authError}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      <Button fullWidth onPress={handleCiudadaniaLogin} size="lg" variant="secondary">
        <CiudadaniaIcon className="size-6" />
        Ingresar con Ciudadanía Digital
      </Button>

      {appConfig.auth.isLocalAuthEnabled ? (
        <>
          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <Typography.Paragraph size="xs" color="muted" className="uppercase tracking-wide">
              o con tu correo
            </Typography.Paragraph>
            <Separator className="flex-1" />
          </div>

          <AppForm<LoginInput>
            submitAction={async values => {
              setAuthError(null)
              return loginWithCredentials(values)
            }}
            onError={result => {
              setAuthError(result.message || 'No se pudo iniciar sesión')
            }}
            onSuccess={() => {
              navigate(paths.dashboard.root, { replace: true })
            }}
            schema={loginSchema}
          >
            {() => (
              <>
                <FormTextField<LoginInput>
                  inputProps={{ autoComplete: 'username', placeholder: 'nombre@agetic.gob.bo', type: 'email' }}
                  label="Correo electrónico"
                  name="email"
                />
                <FormPasswordField<LoginInput> label="Contraseña" name="password" />
                <FormSubmitButton fullWidth size="lg">
                  Iniciar sesión
                  <AppIcon icon={appIcons.layout.chevronRight} size={16} />
                </FormSubmitButton>
              </>
            )}
          </AppForm>
        </>
      ) : (
        <Alert status="accent">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Autenticación local deshabilitada</Alert.Title>
            <Alert.Description>Esta instancia solo permite acceso mediante Ciudadanía Digital.</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
    </div>
  )
}
