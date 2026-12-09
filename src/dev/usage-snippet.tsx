import { useMemo } from 'react'
import { CopyButton } from './copy-button'
import type { ComponentUsage } from './flow-map/core/flow-graph'
import { highlight } from './form-builder/ui/code-panel'
import { DevIcon } from './form-builder/ui/dev-icon'

function CodeBlock({ code, label }: { code: string; label: string }) {
  const html = useMemo(() => highlight(code, 'snippet.tsx'), [code])

  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2 py-0.5 pl-3 pr-0.5">
        <span className="text-[11.5px] font-medium text-muted">{label}</span>
        <CopyButton label={label.toLowerCase()} value={code} />
      </div>
      <pre className="dev-code whitespace-pre-wrap px-3 pb-2.5 font-mono text-[11.5px] leading-4.5 wrap-anywhere">
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: hljs escapa el contenido antes de agregar las marcas de color. */}
        <code dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
    </div>
  )
}

export function UsageLine({ usages }: { usages: string[] }) {
  if (usages.length === 0) {
    return <p className="text-[12.5px] text-muted">Aún no se usa en el proyecto.</p>
  }

  return (
    <p className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted">
      <DevIcon className="shrink-0 text-success" name="apply" size={14} />
      <span className="shrink-0">Usado en</span>
      <span className="min-w-0 truncate font-mono text-[11.5px] text-foreground" title={usages.join('\n')}>
        {usages[0]}
      </span>
      {usages.length > 1 ? <span className="shrink-0">y {usages.length - 1} más</span> : null}
    </p>
  )
}

export function UsageSnippet({ usage }: { usage: ComponentUsage }) {
  return (
    <div className="flex min-w-0 flex-col divide-y divide-separator rounded-xl border border-separator bg-background">
      <CodeBlock code={usage.imports} label="Imports" />
      <CodeBlock code={usage.code} label="Uso" />
    </div>
  )
}
