import { Typography } from '@heroui/react'

export function DemoRemovalNotice() {
  return (
    <Typography.Paragraph className="px-1" color="muted" size="xs">
      Pantalla de ejemplo. Para retirar los ejemplos del proyecto: <Typography.Code>bun run demo:remove</Typography.Code>.
    </Typography.Paragraph>
  )
}
