import type { FieldSpec, FormSpec } from './form-spec'

export type PlannedFileStatus = 'create' | 'update' | 'unchanged' | 'delete'

export type PlannedFile = {
  after: string
  before: string
  beforeHash: string
  path: string
  status: PlannedFileStatus
}

export type FormFilePlan = {
  files: PlannedFile[]
  notes: string[]
}

export type FormDeletionPlan = FormFilePlan & {
  usages: string[]
}

export type FormSummary = {
  error?: string
  feature: string
  name: string
  spec: FormSpec | null
  updatedAt: string
  usages: string[]
}

export type FormContractEndpoint = { dto: string | null; key: string; summary: string }

/** La action de un formulario arma su llamada con los valores: el endpoint no puede tener parámetros en la ruta. */
export const isFormEndpoint = (endpoint: FormContractEndpoint) => !endpoint.key.includes('{')

export type FormContractFields = {
  dto: string | null
  fields: FieldSpec[]
  skipped: Array<{ name: string; reason: string; required: boolean }>
}

/** `field`: el campo que el editor arma para la propiedad, o `null` si no tiene uno adecuado. */
export type FormContractName = { field: FieldSpec | null; label: string; name: string; required: boolean }

/** Action que un formulario puede usar: su helper de cliente y el schema con el que valida la entrada. */
export type FormActionOption = { feature: string; helper: string; inputSchema: string; name: string }

export type FormBuilderProject = {
  actions: FormActionOption[]
  endpoints: FormContractEndpoint[]
  features: string[]
  forms: FormSummary[]
  roles: Array<{ key: string; label: string }>
}
