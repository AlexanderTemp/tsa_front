import { Button } from '@heroui/react'
import { useId, useState } from 'react'
import { RichTextEditor } from '@/shared/ui/form/rich-text-editor'
import { appIcons } from '@/shared/ui/icon/catalog'
import { Markdown } from '@/shared/ui/markdown/markdown'
import { DemoSectionCard } from './demo-section-card'
import demoMarkdown from './markdown-demo.md?raw'

export function MarkdownEditorExample() {
  const labelId = useId()
  const [content, setContent] = useState(demoMarkdown)

  return (
    <div className="grid items-start gap-6 2xl:grid-cols-2">
      <DemoSectionCard
        actions={
          <Button isDisabled={content === demoMarkdown} onPress={() => setContent(demoMarkdown)} size="sm" variant="ghost">
            Restaurar
          </Button>
        }
        description="RichTextEditor, sobre Tiptap, edita Markdown; FormRichTextEditor lo usa en los formularios."
        icon={appIcons.action.edit}
        title="Editor"
      >
        <span className="sr-only" id={labelId}>
          Demostración de Markdown
        </span>
        <div className="max-h-[70vh] overflow-y-auto">
          <RichTextEditor labelId={labelId} onChange={setContent} value={content} />
        </div>
      </DemoSectionCard>

      <DemoSectionCard
        description="Markdown muestra el mismo contenido con la clase .markdown: lo que se edita se ve igual que lo publicado."
        icon={appIcons.page.docs}
        title="Vista con Markdown"
      >
        <div className="max-h-[70vh] overflow-y-auto">
          <Markdown>{content}</Markdown>
        </div>
      </DemoSectionCard>
    </div>
  )
}
