import { Alert } from '@heroui/react'

type SettingsUnavailableAlertProps = {
  description: string
  title: string
}

export function SettingsUnavailableAlert({ description, title }: SettingsUnavailableAlertProps) {
  return (
    <Alert status="warning">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{title}</Alert.Title>
        <Alert.Description>{description}</Alert.Description>
      </Alert.Content>
    </Alert>
  )
}
