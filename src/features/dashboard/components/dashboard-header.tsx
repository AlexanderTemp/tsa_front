import { formatPersonName } from '@/shared/lib/person-name'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { AppKbd } from '@/shared/ui/kbd'
import { getCommandLabel } from '@/shared/ui/search/command-label'

// El manifest importa estos componentes: no deben depender del registro de rutas ni de la búsqueda, que importan los manifests.

function getGreeting() {
  const hour = new Date().getHours()

  if (hour < 12) {
    return 'Buenos días'
  }

  return hour < 19 ? 'Buenas tardes' : 'Buenas noches'
}

export function DashboardGreeting() {
  const user = useAuthSelector(snapshot => snapshot.user)
  const firstName = formatPersonName(user?.givenNames?.split(' ')[0]) || ''

  return <>{firstName ? `${getGreeting()}, ${firstName}` : getGreeting()}</>
}

export function DashboardIntro() {
  return (
    <>
      Módulos habilitados para tu rol. Para abrir cualquier pantalla, usa la búsqueda
      <span className="whitespace-nowrap pointer-coarse:hidden">
        {' '}
        <AppKbd>{getCommandLabel()}</AppKbd>
      </span>
      .
    </>
  )
}
