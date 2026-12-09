import { type FieldKind, type FieldSpec, type FormSpec, formSpecVersion, type SectionSpec } from './form-spec'
import { toFieldName } from './naming'

export type CatalogKind = FieldKind | 'section'

export const catalogGroups = [
  { id: 'text', label: 'Texto' },
  { id: 'choice', label: 'Selección' },
  { id: 'number', label: 'Números' },
  { id: 'date', label: 'Fecha y hora' },
  { id: 'other', label: 'Archivos y estructura' },
] as const

type CatalogEntry = { description: string; group: (typeof catalogGroups)[number]['id']; kind: CatalogKind; label: string }

export const fieldCatalog: ReadonlyArray<CatalogEntry> = [
  { group: 'text', kind: 'text', label: 'Text', description: 'Texto corto, email, URL o teléfono.' },
  { group: 'text', kind: 'textarea', label: 'Textarea', description: 'Varias líneas de texto.' },
  { group: 'text', kind: 'richtext', label: 'Rich text', description: 'Negritas, listas y enlaces; se guarda como Markdown.' },
  { group: 'text', kind: 'password', label: 'Password', description: 'Texto oculto con botón para mostrarlo.' },
  { group: 'text', kind: 'otp', label: 'OTP', description: 'Código de verificación de longitud fija.' },
  { group: 'choice', kind: 'select', label: 'Select', description: 'Una opción de una lista desplegable.' },
  { group: 'choice', kind: 'autocomplete', label: 'Autocomplete', description: 'Una opción de una lista larga, con buscador.' },
  { group: 'choice', kind: 'multiselect', label: 'Multiselect', description: 'Varias opciones de una lista con buscador.' },
  { group: 'choice', kind: 'radio', label: 'Radio group', description: 'Una opción visible entre varias.' },
  { group: 'choice', kind: 'checkboxGroup', label: 'Checkbox group', description: 'Varias opciones visibles a la vez.' },
  { group: 'choice', kind: 'checkbox', label: 'Checkbox', description: 'Sí o no; puede exigir aceptación.' },
  { group: 'choice', kind: 'switch', label: 'Switch', description: 'Activa o desactiva una opción.' },
  { group: 'number', kind: 'number', label: 'Number', description: 'Entero o decimal con rango opcional.' },
  { group: 'number', kind: 'slider', label: 'Slider', description: 'Número dentro de un rango, con paso fijo.' },
  { group: 'date', kind: 'date', label: 'Date', description: 'Fecha con calendario y rango opcional.' },
  { group: 'date', kind: 'dateRange', label: 'Date range', description: 'Fecha de inicio y de fin.' },
  { group: 'date', kind: 'time', label: 'Time', description: 'Hora del día con rango opcional.' },
  { group: 'other', kind: 'file', label: 'File', description: 'Adjuntos PDF o imagen con límite de tamaño.' },
  { group: 'other', kind: 'section', label: 'Section', description: 'Título que agrupa los campos siguientes.' },
]

export function getCatalogEntry(kind: CatalogKind) {
  const entry = fieldCatalog.find(item => item.kind === kind)

  if (!entry) {
    throw new Error(`Tipo de campo desconocido: ${kind}`)
  }

  return entry
}

export function uniqueFieldName(base: string, takenNames: Iterable<string>) {
  const taken = new Set(takenNames)
  const name = toFieldName(base)

  if (!taken.has(name)) {
    return name
  }

  let suffix = 2
  while (taken.has(`${name}${suffix}`)) {
    suffix += 1
  }

  return `${name}${suffix}`
}

const halfFromMedium = { base: 12, md: 6 } as const

const sampleOptions = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ label: `Opción ${index + 1}`, value: `opcion-${index + 1}` }))

const defaultFieldLabels: Record<FieldKind, string> = {
  text: 'Texto',
  textarea: 'Texto largo',
  richtext: 'Texto enriquecido',
  password: 'Contraseña',
  otp: 'Código',
  select: 'Lista',
  autocomplete: 'Lista con búsqueda',
  multiselect: 'Selección múltiple',
  radio: 'Opciones',
  checkboxGroup: 'Casillas',
  checkbox: 'Casilla',
  switch: 'Interruptor',
  number: 'Número',
  slider: 'Deslizador',
  date: 'Fecha',
  dateRange: 'Rango de fechas',
  time: 'Hora',
  file: 'Archivo',
}

export function createFieldSpec(kind: FieldKind, id: string, takenNames: Iterable<string>): FieldSpec {
  const label = defaultFieldLabels[kind]
  const base = { id, label, name: uniqueFieldName(label, takenNames), required: false, span: { base: 12 } }

  switch (kind) {
    case 'text':
      return { ...base, kind, defaultValue: '', inputType: 'text', maxLength: 120, trim: true }
    case 'textarea':
      return { ...base, kind, defaultValue: '', maxLength: 1000, rows: 4, trim: true }
    case 'richtext':
      return { ...base, kind, defaultValue: '', maxLength: 5000, rows: 5 }
    case 'password':
      return { ...base, kind, autoComplete: 'new-password', minLength: 8, maxLength: 128, required: true }
    case 'number':
      return { ...base, kind, defaultValue: null, integer: false, span: { ...halfFromMedium } }
    case 'slider':
      return { ...base, kind, defaultValue: 50, max: 100, min: 0, step: 1, span: { ...halfFromMedium } }
    case 'select':
      return { ...base, kind, defaultValue: null, options: sampleOptions(2), span: { ...halfFromMedium } }
    case 'autocomplete':
      return { ...base, kind, defaultValue: null, options: sampleOptions(3), span: { ...halfFromMedium } }
    case 'multiselect':
      return { ...base, kind, defaultValue: [], options: sampleOptions(3) }
    case 'checkboxGroup':
      return { ...base, kind, defaultValue: [], options: sampleOptions(3) }
    case 'radio':
      return { ...base, kind, defaultValue: 'opcion-1', options: sampleOptions(2) }
    case 'checkbox':
      return { ...base, kind, defaultValue: false }
    case 'switch':
      return { ...base, kind, defaultValue: false }
    case 'date':
    case 'time':
      return { ...base, kind, span: { ...halfFromMedium } }
    case 'dateRange':
      // Dos fechas no caben en media fila de un contenedor medio; se reparten desde el tamaño amplio.
      return { ...base, kind, span: { base: 12, lg: 6 } }
    case 'otp':
      return { ...base, kind, charset: 'digits', length: 6 }
    case 'file':
      return { ...base, kind, accept: ['application/pdf', 'image/png', 'image/jpeg'], maxFiles: 1, maxSizeMb: 5 }
  }
}

export function createSectionSpec(id: string): SectionSpec {
  return { id, kind: 'section', title: 'Nueva sección' }
}

export function createEmptyFormSpec(feature: string): FormSpec {
  return {
    action: { access: 'protected', enabled: true, name: 'submit-nuevo-formulario', permissions: [], roles: [], source: 'example' },
    feature,
    items: [],
    name: 'nuevo-formulario',
    rules: [],
    submitLabel: 'Guardar',
    title: 'Nuevo formulario',
    version: formSpecVersion,
  }
}
