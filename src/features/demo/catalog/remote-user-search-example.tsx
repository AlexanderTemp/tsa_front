import type { SessionUser } from '@shared/core/types/auth.types'
import { z } from 'zod'
import { loadUsersTableAction } from '@/features/admin/lib/admin.actions'
import { useCanAccess } from '@/shared/lib/access-control'
import { formatPersonName } from '@/shared/lib/person-name'
import { useAuthSelector } from '@/shared/stores/auth.store'
import { AppForm } from '@/shared/ui/form/app-form'
import { FormAutocomplete, type FormAutocompleteSearch } from '@/shared/ui/form/form-autocomplete'
import { appIcons } from '@/shared/ui/icon/catalog'
import { appToast } from '@/shared/ui/toast/app-toast'
import { DemoSectionCard } from './demo-section-card'

const schema = z.object({ responsibleId: z.string().nullable() })

function userOption({
  id,
  email,
  givenNames,
  firstSurname,
  secondSurname,
}: Pick<SessionUser, 'id' | 'email' | 'givenNames' | 'firstSurname' | 'secondSurname'>) {
  const name = formatPersonName([givenNames, firstSurname, secondSurname].filter(Boolean).join(' '))
  return { id, label: name || email, description: name ? email : undefined }
}

const searchUsers: FormAutocompleteSearch['load'] = async ({ text }) => {
  const result = await loadUsersTableAction({ page: 1, rowsPerPage: 10, filterValue: text.trim(), fetchData: { isActive: true } })
  if (result.status === 'error') {
    appToast.fromActionResult(result)
    return []
  }
  return result.items.map(userOption)
}

export function RemoteUserSearchExample() {
  const canReadUsers = useCanAccess({ permissions: ['users:read'] })
  const user = useAuthSelector(snapshot => snapshot.user)

  return (
    <DemoSectionCard
      description="Consulta usuarios activos por nombre, correo o documento."
      icon={appIcons.action.search}
      title="Autocompletado con búsqueda en el servidor"
    >
      {canReadUsers ? (
        <AppForm
          className="max-w-md"
          defaultValues={{ responsibleId: user?.id ?? null }}
          key={user?.id}
          schema={schema}
          submitAction={() => ({ status: 'success' })}
        >
          {() => (
            <FormAutocomplete
              label="Responsable"
              name="responsibleId"
              search={{ load: searchUsers, selected: user ? [userOption(user)] : [] }}
              searchPlaceholder="Buscar usuarios"
            />
          )}
        </AppForm>
      ) : (
        <p className="text-sm text-muted">Esta demostración requiere permiso para consultar usuarios.</p>
      )}
    </DemoSectionCard>
  )
}
