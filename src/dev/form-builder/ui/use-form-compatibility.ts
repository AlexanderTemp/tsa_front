import { useEffect, useState } from 'react'
import type { FormCompatibility, TargetCompatibility } from '../core/form-compatibility'
import type { FormSpec } from '../core/form-spec'
import { formBuilderApi } from './form-builder-api'

export function useFormCompatibility(spec: FormSpec) {
  const [compatibility, setCompatibility] = useState<FormCompatibility | null>(null)

  useEffect(() => {
    let isCurrent = true
    const timer = window.setTimeout(() => {
      formBuilderApi
        .compatibility(spec)
        .then(result => isCurrent && setCompatibility(result))
        .catch(() => isCurrent && setCompatibility(null))
    }, 300)

    return () => {
      isCurrent = false
      window.clearTimeout(timer)
    }
  }, [spec])

  return compatibility
}

export function selectedTargetCompatibility(spec: FormSpec, compatibility: FormCompatibility | null): TargetCompatibility | null {
  if (!compatibility || !spec.action.enabled) return null
  if (spec.action.source === 'existing' && spec.action.existing) return compatibility.actions[spec.action.existing] ?? null
  if (spec.action.source === 'endpoint' && spec.action.endpoint) return compatibility.endpoints[spec.action.endpoint] ?? null
  return null
}
