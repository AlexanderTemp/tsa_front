import { describe, expect, test } from 'bun:test'
import { defineFeatureModal, resolveFeatureModalValue } from '../src/app/modal/feature-modal'

describe('feature-modal helpers', () => {
  test('defineFeatureModal preserves the provided definition', () => {
    const modal = defineFeatureModal<{ title: string }>({
      key: 'demo.modal',
      title: props => props.title,
      description: 'Static description',
      body: () => null,
    })

    expect(modal.key).toBe('demo.modal')
    expect(resolveFeatureModalValue(modal.title, { title: 'Dynamic title' })).toBe('Dynamic title')
    expect(resolveFeatureModalValue(modal.description, { title: 'Ignored' })).toBe('Static description')
  })

  test('resolveFeatureModalValue returns undefined when no value is provided', () => {
    expect(resolveFeatureModalValue(undefined, { any: 'value' })).toBeUndefined()
  })
})
