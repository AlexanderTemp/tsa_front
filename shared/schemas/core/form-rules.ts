type RefinementPayload = {
  issues: ReadonlyArray<{ path?: ReadonlyArray<PropertyKey> }>
}

/**
 * Condición `when` para reglas entre campos: la regla se evalúa aunque otros campos tengan errores,
 * siempre que los campos que compara sean válidos por sí mismos.
 */
export function whenFieldsValid(...fields: string[]) {
  return (payload: RefinementPayload) => !payload.issues.some(issue => fields.includes(String(issue.path?.[0])))
}
