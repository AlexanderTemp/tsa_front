import { type FormSpec, formSpecVersion } from '../core/form-spec'
import type { SpecSource } from './form-builder.store'

const draftStorageKey = 'adas-form-builder-draft-v2'

export type StoredDraft = { savedSpec: FormSpec | null; source: SpecSource | null; spec: FormSpec }

function normalizeRadioDefaults(spec: FormSpec): FormSpec {
  if (!Array.isArray(spec.items)) return spec
  return {
    ...spec,
    items: spec.items.map(item => (item?.kind === 'radio' && item.defaultValue === '' ? { ...item, defaultValue: null } : item)),
  }
}

export function readDraft(): StoredDraft | null {
  try {
    const raw = localStorage.getItem(draftStorageKey)
    if (!raw) return null
    const draft = JSON.parse(raw) as StoredDraft
    // Un borrador de otra versión del spec se descarta en lugar de romper el editor.
    if (draft?.spec?.version !== formSpecVersion || !Array.isArray(draft.spec.items) || !Array.isArray(draft.spec.rules)) return null

    // El borrador puede estar incompleto; conservarlo sin exigir que pase la validación del formulario.
    return {
      ...draft,
      spec: normalizeRadioDefaults(draft.spec),
      savedSpec: draft.savedSpec ? normalizeRadioDefaults(draft.savedSpec) : draft.savedSpec,
    }
  } catch {
    return null
  }
}

export function writeDraft(draft: StoredDraft) {
  try {
    localStorage.setItem(draftStorageKey, JSON.stringify(draft))
  } catch {
    // Sin almacenamiento disponible el editor sigue funcionando; solo no conserva el borrador.
  }
}

export function isDraftDirty(draft: StoredDraft) {
  return draft.savedSpec ? JSON.stringify(draft.spec) !== JSON.stringify(draft.savedSpec) : draft.spec.items.length > 0
}

export function clearDraft() {
  try {
    localStorage.removeItem(draftStorageKey)
  } catch {
    // Sin almacenamiento no hay borrador que quitar.
  }
}

export function discardDraft(draft: StoredDraft) {
  if (draft.source && draft.savedSpec) writeDraft({ savedSpec: draft.savedSpec, source: draft.source, spec: draft.savedSpec })
  else clearDraft()
}
