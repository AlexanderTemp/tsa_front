import { Alert, Button } from '@heroui/react'
import { startTransition, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { paths } from '@/shared/config/paths'
import { completeCiudadaniaLogin } from '@/shared/lib/auth-client'
import { createLogger } from '@/shared/lib/logger'
import { LoadingScreen } from '@/shared/ui/loading-screen'

const logger = createLogger('ciudadania-callback')

// Mensajes fijos: `error_description` llega en la URL y cualquiera puede armar un enlace con otro texto.
const providerErrorMessages: Record<string, string> = {
  // biome-ignore lint/style/useNamingConvention: códigos de error de OIDC.
  access_denied: 'Se canceló el inicio de sesión en Ciudadanía Digital.',
  // biome-ignore lint/style/useNamingConvention: códigos de error de OIDC.
  temporarily_unavailable: 'Ciudadanía Digital no está disponible en este momento. Intenta nuevamente más tarde.',
}

export function CiudadaniaPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isCancelled = false

    async function run() {
      const code = searchParams.get('code')
      const state = searchParams.get('state')
      const iss = searchParams.get('iss')
      const sessionState = searchParams.get('session_state')
      const providerError = searchParams.get('error')

      if (providerError) {
        logger.warn('Ciudadanía rejected the login', { error: providerError, description: searchParams.get('error_description') })
        setError(providerErrorMessages[providerError] ?? 'Ciudadanía Digital no autorizó el inicio de sesión.')
        return
      }

      if (!code || !state) {
        setError('No se recibieron los parámetros necesarios para completar el login con Ciudadanía Digital.')
        return
      }

      const result = await completeCiudadaniaLogin({
        code,
        state,
        iss: iss || undefined,
        // biome-ignore lint/style/useNamingConvention: backend callback uses snake_case.
        session_state: sessionState || undefined,
      })

      if (isCancelled || result.status === 'error') {
        if (!isCancelled && result.status === 'error') {
          setError(result.message || 'No se pudo completar el login con Ciudadanía Digital.')
        }
        return
      }

      if ('redirectPath' in result && result.redirectPath) {
        startTransition(() => {
          navigate(result.redirectPath, { replace: true })
        })
      }
    }

    void run()

    return () => {
      isCancelled = true
    }
  }, [navigate, searchParams])

  if (!error) {
    return <LoadingScreen ariaLabel="Validando credenciales" />
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6">
      <Alert status="danger">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>Error al iniciar sesión</Alert.Title>
          <Alert.Description>{error}</Alert.Description>
        </Alert.Content>
      </Alert>
      <Button onPress={() => navigate(paths.auth.login, { replace: true })} variant="secondary">
        Volver al inicio de sesión
      </Button>
    </div>
  )
}
