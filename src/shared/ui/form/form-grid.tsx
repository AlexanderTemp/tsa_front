import { Typography } from '@heroui/react'
import type { ReactNode } from 'react'
import { type FormGridSpan, getFormGridSpanClassName } from './form-grid-span'

function FormGridRoot({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-12 gap-x-4 gap-y-5">{children}</div>
}

function FormGridItem({ children, ...span }: FormGridSpan & { children: ReactNode }) {
  return <div className={getFormGridSpanClassName(span)}>{children}</div>
}

function FormGridSection({ description, title }: { description?: ReactNode; title: ReactNode }) {
  return (
    <div className="col-span-12 flex flex-col gap-1 border-b border-separator pt-2 pb-2">
      <Typography.Heading level={3}>{title}</Typography.Heading>
      {description ? (
        <Typography.Paragraph color="muted" size="sm">
          {description}
        </Typography.Paragraph>
      ) : null}
    </div>
  )
}

// biome-ignore lint/style/useNamingConvention: subcomponentes en PascalCase, como los de HeroUI (`FormGrid.Item`).
export const FormGrid = Object.assign(FormGridRoot, { Item: FormGridItem, Section: FormGridSection })
