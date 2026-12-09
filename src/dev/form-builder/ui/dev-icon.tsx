import collection from 'virtual:form-builder-icons'
import { addCollection, Icon } from '@iconify/react/dist/offline'
import { type FormBuilderIconName, formBuilderIcons } from '../core/icon-names'

addCollection(collection)

export function DevIcon({ className, name, size = 18 }: { className?: string; name: FormBuilderIconName; size?: number }) {
  return <Icon aria-hidden className={className} height={size} icon={formBuilderIcons[name]} width={size} />
}
