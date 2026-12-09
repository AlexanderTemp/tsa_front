import { Toast } from '@heroui/react'

export function AppToastProvider() {
  return <Toast.Provider maxVisibleToasts={4} placement="bottom end" />
}
