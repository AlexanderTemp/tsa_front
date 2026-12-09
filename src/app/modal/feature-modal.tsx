import type { ComponentType, ReactNode } from 'react'
import { sourceFromStack } from '@/shared/lib/dev-source'
import type { ModalPresentationOptions } from '@/shared/types/modal.types'

export type FeatureModalRenderProps<Props = Record<string, unknown>> = {
  close: () => void
  modalId: string
  props: Props
}

type FeatureModalValue<Props, Value> = Value | ((props: Props) => Value)

/** @public */
export type FeatureModalBodyComponent<Props = Record<string, unknown>> = ComponentType<FeatureModalRenderProps<Props>>
/** @public */
export type FeatureModalFooterComponent<Props = Record<string, unknown>> = ComponentType<FeatureModalRenderProps<Props>>

export type FeatureModalDefinition<Props = Record<string, unknown>> = {
  body: FeatureModalBodyComponent<Props>
  closeLabel?: FeatureModalValue<Props, ReactNode>
  description?: FeatureModalValue<Props, ReactNode>
  devSource?: string
  footer?: FeatureModalFooterComponent<Props> | null
  key: string
  options?: ModalPresentationOptions
  showCloseTrigger?: boolean
  title: FeatureModalValue<Props, ReactNode>
}

export type AnyFeatureModalDefinition = FeatureModalDefinition<Record<string, unknown>>

type FeatureModalLoader = () => Promise<AnyFeatureModalDefinition>
export type FeatureModalLoaderRegistry = Record<string, FeatureModalLoader>

export const formModalOptions = { isDismissable: false, scroll: 'inside' } as const satisfies ModalPresentationOptions

export function defineFeatureModal<Props>(definition: FeatureModalDefinition<Props>): FeatureModalDefinition<Props> {
  return import.meta.env.DEV ? { ...definition, devSource: sourceFromStack(new Error().stack) } : definition
}

export function resolveFeatureModalValue<Props, Value>(value: FeatureModalValue<Props, Value> | undefined, props: Props) {
  if (typeof value === 'function') {
    return (value as (props: Props) => Value)(props)
  }

  return value
}
