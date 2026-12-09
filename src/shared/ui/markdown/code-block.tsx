import { Button } from '@heroui/react'
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import diff from 'highlight.js/lib/languages/diff'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import markdown from 'highlight.js/lib/languages/markdown'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'
import { useEffect, useMemo, useState } from 'react'
import AppIcon from '@/shared/ui/icon/app-icon'
import { appIcons } from '@/shared/ui/icon/catalog'

// Solo los lenguajes habituales en la documentación del proyecto; cada gramática suma al bundle.
for (const [name, language] of Object.entries({ bash, css, diff, javascript, json, markdown, sql, typescript, xml, yaml })) {
  hljs.registerLanguage(name, language)
}

type CodeBlockProps = {
  code: string
  language?: string
}

type CopyState = 'idle' | 'copied' | 'failed'

export function CodeBlock({ code, language }: CodeBlockProps) {
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const html = useMemo(
    () => (language && hljs.getLanguage(language) ? hljs.highlight(code, { ignoreIllegals: true, language }).value : null),
    [code, language]
  )

  useEffect(() => {
    if (copyState === 'idle') return
    const timer = window.setTimeout(() => setCopyState('idle'), 1500)
    return () => window.clearTimeout(timer)
  }, [copyState])

  const copy = () => {
    navigator.clipboard
      .writeText(code)
      .then(() => setCopyState('copied'))
      .catch(() => setCopyState('failed'))
  }

  return (
    <div className="markdown-code">
      <div className="markdown-code__header">
        <span className="font-mono">{language || 'texto'}</span>
        <Button className="text-muted" onPress={copy} size="sm" variant="ghost">
          <AppIcon icon={copyState === 'copied' ? appIcons.status.success : appIcons.action.copy} size={15} />
          {copyState === 'copied' ? 'Copiado' : copyState === 'failed' ? 'No se pudo copiar' : 'Copiar'}
        </Button>
      </div>
      <pre>
        {html === null ? (
          <code>{code}</code>
        ) : (
          // biome-ignore lint/security/noDangerouslySetInnerHtml: hljs escapa el contenido antes de agregar las marcas de color.
          <code className={`hljs language-${language}`} dangerouslySetInnerHTML={{ __html: html }} />
        )}
      </pre>
    </div>
  )
}
