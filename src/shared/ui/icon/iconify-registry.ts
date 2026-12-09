import { addCollection } from '@iconify/react/dist/offline'
import type { IconifyJSON } from '@iconify/types'
import iconCollections from './iconify-bundle.json'

let isRegistered = false

export function registerAppIconCollections() {
  if (isRegistered) {
    return
  }

  for (const collection of iconCollections as unknown as IconifyJSON[]) {
    addCollection(collection)
  }

  isRegistered = true
}
