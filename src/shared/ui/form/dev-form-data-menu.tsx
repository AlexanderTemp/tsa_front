import { Button, Input, Popover, TextField } from '@heroui/react'
import { useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { readDevFormData, removeDevFormData, restoreDevFormValues, saveDevFormData } from '@/shared/lib/dev-form-data'
import { formatRelativeTime } from '@/shared/lib/relative-time'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'

function nextDefaultName(names: string[]) {
  let index = names.length + 1
  while (names.includes(`Datos ${index}`)) index += 1
  return `Datos ${index}`
}

/** Guarda en el navegador los valores del formulario para volver a aplicarlos mientras se desarrolla. */
export function DevFormDataMenu({ className, file }: { className: string; file: string }) {
  const form = useFormContext()
  const [entries, setEntries] = useState(() => readDevFormData(file))
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState('')

  const save = () => {
    setEntries(saveDevFormData(file, name.trim() || nextDefaultName(entries.map(entry => entry.name)), form.getValues()))
    setName('')
  }

  return (
    <Popover isOpen={isOpen} onOpenChange={setIsOpen}>
      <AppTooltip content="Datos guardados del formulario" placement="top">
        <Button aria-label="Datos guardados del formulario" className={className} isIconOnly size="sm" variant="ghost">
          <AppIcon icon={appIcons.action.save} size={14} />
        </Button>
      </AppTooltip>
      <Popover.Content className="w-80" placement="bottom end">
        <Popover.Dialog>
          <div className="flex flex-col gap-3 p-3">
            <Popover.Heading className="text-sm font-semibold text-foreground">Datos guardados</Popover.Heading>
            <div className="flex items-center gap-2">
              <TextField aria-label="Nombre de los datos" className="min-w-0 flex-1" onChange={setName} value={name}>
                <Input
                  placeholder={nextDefaultName(entries.map(entry => entry.name))}
                  onKeyDown={event => {
                    if (event.key !== 'Enter') return
                    event.preventDefault()
                    save()
                  }}
                />
              </TextField>
              <Button onPress={save} size="sm">
                Guardar
              </Button>
            </div>
            {entries.length > 0 ? (
              <ul className="-mx-1 flex max-h-72 flex-col overflow-y-auto">
                {entries.map(entry => (
                  <li className="flex items-center gap-1" key={entry.name}>
                    <Button
                      aria-label={`Aplicar ${entry.name}`}
                      className="h-auto min-w-0 flex-1 flex-col items-start gap-0 py-1.5 text-left"
                      onPress={() => {
                        form.reset({ ...form.getValues(), ...restoreDevFormValues(entry) }, { keepDefaultValues: true })
                        // `reset` no valida: sin esto, un valor guardado inválido deshabilita el envío sin mostrar su error.
                        void form.trigger()
                        setIsOpen(false)
                      }}
                      size="sm"
                      variant="ghost"
                    >
                      <span className="w-full truncate text-foreground">{entry.name}</span>
                      <span className="text-xs font-normal text-muted">{formatRelativeTime(Date.parse(entry.savedAt))}</span>
                    </Button>
                    <Button
                      aria-label={`Eliminar ${entry.name}`}
                      isIconOnly
                      onPress={() => setEntries(removeDevFormData(file, entry.name))}
                      size="sm"
                      variant="ghost"
                    >
                      <AppIcon icon={appIcons.action.remove} size={16} />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted">Guarda los valores actuales para aplicarlos después en este formulario.</p>
            )}
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  )
}
