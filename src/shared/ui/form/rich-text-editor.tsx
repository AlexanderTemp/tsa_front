import { Button, Dropdown, ErrorMessage, Input, Label, Popover, Separator, TextField, ToggleButton, Toolbar } from '@heroui/react'
import Image from '@tiptap/extension-image'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import Paragraph from '@tiptap/extension-paragraph'
import { TableKit } from '@tiptap/extension-table'
import { Placeholder } from '@tiptap/extensions'
import { Markdown } from '@tiptap/markdown'
import { type Editor, EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { type Ref, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import AppIcon from '@/shared/ui/icon/app-icon'
import { type AppIconName, appIcons } from '@/shared/ui/icon/catalog'
import { AppTooltip } from '@/shared/ui/tooltip/app-tooltip'

/** @public */
export type RichTextEditorHandle = {
  focus: () => void
}

type RichTextEditorProps = {
  value: string
  onChange: (markdown: string) => void
  onBlur?: () => void
  describedBy?: string
  isDisabled?: boolean
  isInvalid?: boolean
  labelId: string
  minRows?: number
  placeholder?: string
  ref?: Ref<RichTextEditorHandle>
}

const shortcutKey = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform) ? '⌘' : 'Ctrl'

const headingLevels = [1, 2, 3, 4, 5, 6] as const

type EditorChain = ReturnType<Editor['chain']>

const InlineImageParagraph = Paragraph.extend({
  parseMarkdown(token, helpers) {
    const tokens = token.tokens ?? []
    const isLoneImage = tokens.length === 1 && tokens[0].type === 'image'
    return !isLoneImage && this.parent
      ? this.parent(token, helpers)
      : helpers.createNode('paragraph', undefined, helpers.parseInline(tokens))
  },
})

function useToolbarState(editor: Editor) {
  return useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      blockquote: current.isActive('blockquote'),
      bold: current.isActive('bold'),
      bulletList: current.isActive('bulletList'),
      canRedo: current.can().redo(),
      canUndo: current.can().undo(),
      code: current.isActive('code'),
      codeBlock: current.isActive('codeBlock'),
      headingLevel: headingLevels.find(level => current.isActive('heading', { level })) ?? null,
      italic: current.isActive('italic'),
      link: current.isActive('link'),
      orderedList: current.isActive('orderedList'),
      strike: current.isActive('strike'),
      table: current.isActive('table'),
      taskList: current.isActive('taskList'),
    }),
  })
}

type FormatButtonProps = {
  icon: AppIconName
  isDisabled?: boolean
  isSelected: boolean
  label: string
  onPress: () => void
  shortcut?: string
}

function FormatButton({ icon, isDisabled, isSelected, label, onPress, shortcut }: FormatButtonProps) {
  return (
    <AppTooltip content={label} placement="top" shortcut={shortcut}>
      <ToggleButton
        aria-label={label}
        isDisabled={isDisabled}
        isIconOnly
        isSelected={isSelected}
        onChange={onPress}
        size="sm"
        variant="ghost"
      >
        <AppIcon icon={icon} size={16} />
      </ToggleButton>
    </AppTooltip>
  )
}

function normalizeHref(raw: string) {
  const href = raw.trim()
  if (/^(https?:\/\/|mailto:|\/(?!\/))/i.test(href)) return href
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(href)) return `https://${href}`
  return null
}

function LinkButton({ editor, isDisabled, isSelected }: { editor: Editor; isDisabled?: boolean; isSelected: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const [href, setHref] = useState('')
  const [error, setError] = useState<string | null>(null)

  const open = (nextOpen: boolean) => {
    if (nextOpen) {
      setHref((editor.getAttributes('link').href as string | undefined) ?? '')
      setError(null)
    }
    setIsOpen(nextOpen)
  }

  const apply = () => {
    if (!href.trim()) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()
      setIsOpen(false)
      return
    }

    const normalized = normalizeHref(href)
    if (!normalized) {
      setError('Usa una dirección http(s), mailto: o una ruta que empiece con /.')
      return
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: normalized }).run()
    setIsOpen(false)
  }

  return (
    <Popover isOpen={isOpen} onOpenChange={open}>
      <AppTooltip content="Enlace" placement="top">
        <ToggleButton aria-label="Enlace" isDisabled={isDisabled} isIconOnly isSelected={isSelected} size="sm" variant="ghost">
          <AppIcon icon={appIcons.editor.link} size={16} />
        </ToggleButton>
      </AppTooltip>
      <Popover.Content placement="bottom start">
        <Popover.Dialog aria-label="Editar enlace" className="flex w-75 flex-col gap-3 p-3">
          {/* Sin <form>: el popover vive en un portal, pero sus eventos de envío llegarían al formulario padre. */}
          <TextField autoFocus fullWidth isInvalid={Boolean(error)} onChange={setHref} value={href}>
            <Label>Dirección</Label>
            <Input
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  apply()
                }
              }}
              placeholder="https://"
            />
          </TextField>
          {error ? <ErrorMessage>{error}</ErrorMessage> : null}
          <div className="flex justify-end gap-2">
            {isSelected ? (
              <Button
                onPress={() => {
                  editor.chain().focus().extendMarkRange('link').unsetLink().run()
                  setIsOpen(false)
                }}
                size="sm"
                variant="ghost"
              >
                <AppIcon icon={appIcons.editor.unlink} size={15} />
                Quitar
              </Button>
            ) : null}
            <Button onPress={apply} size="sm">
              Aplicar
            </Button>
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  )
}

type HeadingLevel = (typeof headingLevels)[number]

function BlockTypeMenu({ editor, isDisabled, level }: { editor: Editor; isDisabled?: boolean; level: HeadingLevel | null }) {
  const current = level ? `Título ${level}` : 'Texto'

  return (
    <Dropdown>
      <AppTooltip content="Tipo de bloque" placement="top">
        <Button
          aria-label={`Tipo de bloque: ${current}`}
          className="min-w-23 justify-between gap-1.5 px-2 text-[12px] font-medium"
          isDisabled={isDisabled}
          size="sm"
          variant="ghost"
        >
          {current}
          <AppIcon className="text-muted" icon={appIcons.layout.chevronUpDown} size={13} />
        </Button>
      </AppTooltip>
      <Dropdown.Popover placement="bottom start">
        <Dropdown.Menu
          aria-label="Tipo de bloque"
          disallowEmptySelection
          onSelectionChange={keys => {
            const key = keys === 'all' ? null : [...keys][0]
            const next = headingLevels.find(option => key === `h${option}`)
            const chain = editor.chain().focus()
            ;(next ? chain.setHeading({ level: next }) : chain.setParagraph()).run()
          }}
          selectedKeys={[level ? `h${level}` : 'paragraph']}
          selectionMode="single"
        >
          <Dropdown.Item id="paragraph" textValue="Texto">
            Texto
            <Dropdown.ItemIndicator />
          </Dropdown.Item>
          {headingLevels.map(option => (
            <Dropdown.Item id={`h${option}`} key={option} textValue={`Título ${option}`}>
              Título {option}
              <Dropdown.ItemIndicator />
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}

const tableActions: Array<{ id: string; label: string; run: (chain: EditorChain) => EditorChain }> = [
  { id: 'insert', label: 'Insertar tabla', run: chain => chain.insertTable({ cols: 3, rows: 3, withHeaderRow: true }) },
  { id: 'add-row', label: 'Agregar fila debajo', run: chain => chain.addRowAfter() },
  { id: 'add-column', label: 'Agregar columna a la derecha', run: chain => chain.addColumnAfter() },
  { id: 'delete-row', label: 'Eliminar fila', run: chain => chain.deleteRow() },
  { id: 'delete-column', label: 'Eliminar columna', run: chain => chain.deleteColumn() },
  { id: 'delete-table', label: 'Eliminar tabla', run: chain => chain.deleteTable() },
]

function TableMenu({ editor, isDisabled, isInTable }: { editor: Editor; isDisabled?: boolean; isInTable: boolean }) {
  return (
    <Dropdown>
      <AppTooltip content="Tabla" placement="top">
        <Button aria-label="Tabla" isDisabled={isDisabled} isIconOnly size="sm" variant="ghost">
          <AppIcon icon={appIcons.editor.table} size={16} />
        </Button>
      </AppTooltip>
      <Dropdown.Popover placement="bottom start">
        <Dropdown.Menu
          aria-label="Tabla"
          disabledKeys={tableActions.filter(action => (action.id === 'insert') === isInTable).map(action => action.id)}
          onAction={key =>
            tableActions
              .find(action => action.id === key)
              ?.run(editor.chain().focus())
              .run()
          }
        >
          {tableActions.map(action => (
            <Dropdown.Item
              id={action.id}
              key={action.id}
              textValue={action.label}
              variant={action.id === 'delete-table' ? 'danger' : 'default'}
            >
              {action.label}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  )
}

function ImageButton({ editor, isDisabled }: { editor: Editor; isDisabled?: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const [src, setSrc] = useState('')
  const [alt, setAlt] = useState('')
  const [error, setError] = useState<string | null>(null)

  const open = (nextOpen: boolean) => {
    if (nextOpen) {
      setSrc('')
      setAlt('')
      setError(null)
    }
    setIsOpen(nextOpen)
  }

  const apply = () => {
    const normalized = normalizeHref(src)
    if (!normalized || normalized.startsWith('mailto:')) {
      setError('Usa una dirección http(s) o una ruta que empiece con /.')
      return
    }

    editor.chain().focus().setImage({ alt: alt.trim(), src: normalized }).run()
    setIsOpen(false)
  }

  const applyOnEnter = (event: { key: string; preventDefault: () => void }) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      apply()
    }
  }

  return (
    <Popover isOpen={isOpen} onOpenChange={open}>
      <AppTooltip content="Imagen" placement="top">
        <Button aria-label="Imagen" isDisabled={isDisabled} isIconOnly size="sm" variant="ghost">
          <AppIcon icon={appIcons.editor.image} size={16} />
        </Button>
      </AppTooltip>
      <Popover.Content placement="bottom start">
        <Popover.Dialog aria-label="Insertar imagen" className="flex w-75 flex-col gap-3 p-3">
          {/* Sin <form>: el popover vive en un portal, pero sus eventos de envío llegarían al formulario padre. */}
          <TextField autoFocus fullWidth isInvalid={Boolean(error)} onChange={setSrc} value={src}>
            <Label>Dirección de la imagen</Label>
            <Input onKeyDown={applyOnEnter} placeholder="https://" />
          </TextField>
          {error ? <ErrorMessage>{error}</ErrorMessage> : null}
          <TextField fullWidth onChange={setAlt} value={alt}>
            <Label>Texto alternativo</Label>
            <Input onKeyDown={applyOnEnter} placeholder="Describe la imagen" />
          </TextField>
          <div className="flex justify-end">
            <Button onPress={apply} size="sm">
              Insertar
            </Button>
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  )
}

function EditorToolbar({ editor, isDisabled }: { editor: Editor; isDisabled?: boolean }) {
  const state = useToolbarState(editor)
  const run = (command: (chain: ReturnType<Editor['chain']>) => ReturnType<Editor['chain']>) => () => command(editor.chain().focus()).run()

  return (
    <Toolbar aria-label="Formato del texto" className="flex flex-wrap items-center gap-0.5 border-b border-separator px-1.5 py-1">
      <BlockTypeMenu editor={editor} isDisabled={isDisabled} level={state.headingLevel} />
      <Separator className="mx-1 h-5" orientation="vertical" />
      <FormatButton
        icon={appIcons.editor.bold}
        isDisabled={isDisabled}
        isSelected={state.bold}
        label="Negrita"
        onPress={run(chain => chain.toggleBold())}
        shortcut={`${shortcutKey} B`}
      />
      <FormatButton
        icon={appIcons.editor.italic}
        isDisabled={isDisabled}
        isSelected={state.italic}
        label="Cursiva"
        onPress={run(chain => chain.toggleItalic())}
        shortcut={`${shortcutKey} I`}
      />
      <FormatButton
        icon={appIcons.editor.strike}
        isDisabled={isDisabled}
        isSelected={state.strike}
        label="Tachado"
        onPress={run(chain => chain.toggleStrike())}
      />
      <FormatButton
        icon={appIcons.editor.code}
        isDisabled={isDisabled}
        isSelected={state.code}
        label="Código en línea"
        onPress={run(chain => chain.toggleCode())}
      />
      <LinkButton editor={editor} isDisabled={isDisabled} isSelected={state.link} />
      <Separator className="mx-1 h-5" orientation="vertical" />
      <FormatButton
        icon={appIcons.editor.bulletList}
        isDisabled={isDisabled}
        isSelected={state.bulletList}
        label="Lista con viñetas"
        onPress={run(chain => chain.toggleBulletList())}
      />
      <FormatButton
        icon={appIcons.editor.orderedList}
        isDisabled={isDisabled}
        isSelected={state.orderedList}
        label="Lista numerada"
        onPress={run(chain => chain.toggleOrderedList())}
      />
      <FormatButton
        icon={appIcons.editor.taskList}
        isDisabled={isDisabled}
        isSelected={state.taskList}
        label="Lista de tareas"
        onPress={run(chain => chain.toggleTaskList())}
      />
      <Separator className="mx-1 h-5" orientation="vertical" />
      <FormatButton
        icon={appIcons.editor.blockquote}
        isDisabled={isDisabled}
        isSelected={state.blockquote}
        label="Cita"
        onPress={run(chain => chain.toggleBlockquote())}
      />
      <FormatButton
        icon={appIcons.editor.codeBlock}
        isDisabled={isDisabled}
        isSelected={state.codeBlock}
        label="Bloque de código"
        onPress={run(chain => chain.toggleCodeBlock())}
      />
      <TableMenu editor={editor} isDisabled={isDisabled} isInTable={state.table} />
      <ImageButton editor={editor} isDisabled={isDisabled} />
      <FormatButton
        icon={appIcons.editor.horizontalRule}
        isDisabled={isDisabled}
        isSelected={false}
        label="Separador"
        onPress={run(chain => chain.setHorizontalRule())}
      />
      <div className="ml-auto flex items-center gap-0.5">
        <AppTooltip content="Deshacer" placement="top" shortcut={`${shortcutKey} Z`}>
          <Button
            aria-label="Deshacer"
            className="text-muted"
            isDisabled={isDisabled || !state.canUndo}
            isIconOnly
            onPress={run(chain => chain.undo())}
            size="sm"
            variant="ghost"
          >
            <AppIcon icon={appIcons.editor.undo} size={16} />
          </Button>
        </AppTooltip>
        <AppTooltip content="Rehacer" placement="top" shortcut={`${shortcutKey} ⇧ Z`}>
          <Button
            aria-label="Rehacer"
            className="text-muted"
            isDisabled={isDisabled || !state.canRedo}
            isIconOnly
            onPress={run(chain => chain.redo())}
            size="sm"
            variant="ghost"
          >
            <AppIcon icon={appIcons.editor.redo} size={16} />
          </Button>
        </AppTooltip>
      </div>
    </Toolbar>
  )
}

function getEditorAttributes({
  describedBy,
  isInvalid,
  labelId,
  minRows,
}: Pick<RichTextEditorProps, 'describedBy' | 'isInvalid' | 'labelId' | 'minRows'>) {
  return {
    'aria-describedby': describedBy ?? '',
    'aria-invalid': isInvalid ? 'true' : 'false',
    'aria-labelledby': labelId,
    'aria-multiline': 'true',
    class: 'markdown rich-text-editor__content px-3 py-2.5 text-sm',
    role: 'textbox',
    style: `min-height: ${(minRows ?? 5) * 1.65 + 1.25}em`,
  }
}

/**
 * Solo ofrece formatos que Markdown representa (sin subrayado ni colores), para que el contenido se pueda mostrar
 * con el componente Markdown.
 */
export function RichTextEditor({
  describedBy,
  isDisabled = false,
  isInvalid = false,
  labelId,
  minRows,
  onBlur,
  onChange,
  placeholder,
  ref,
  value,
}: RichTextEditorProps) {
  const [isFocused, setIsFocused] = useState(false)
  // Último valor emitido: distingue los cambios propios de los externos (por ejemplo, reset del formulario).
  const emittedValue = useRef(value)
  const callbacks = useRef({ onBlur, onChange })
  // Fuera del render: React puede repetir o descartar un render, y la ref debe reflejar solo lo que se confirma.
  useLayoutEffect(() => {
    callbacks.current = { onBlur, onChange }
  })

  const editor = useEditor({
    content: value,
    contentType: 'markdown',
    editable: !isDisabled,
    editorProps: { attributes: getEditorAttributes({ describedBy, isInvalid, labelId, minRows }) },
    extensions: [
      StarterKit.configure({
        link: { autolink: true, defaultProtocol: 'https', openOnClick: false },
        paragraph: false,
        underline: false,
      }),
      InlineImageParagraph,
      Image.configure({ inline: true }),
      TableKit,
      TaskList,
      TaskItem.configure({ a11y: { checkboxLabel: node => `Tarea: ${node.textContent || 'sin texto'}` }, nested: true }),
      Markdown,
      Placeholder.configure({ placeholder: placeholder ?? '' }),
    ],
    onBlur: () => {
      setIsFocused(false)
      callbacks.current.onBlur?.()
    },
    onFocus: () => setIsFocused(true),
    onUpdate: ({ editor: current }) => {
      const markdown = current.isEmpty ? '' : current.getMarkdown()
      emittedValue.current = markdown
      callbacks.current.onChange(markdown)
    },
  })

  useEffect(() => {
    if (value === emittedValue.current) return
    emittedValue.current = value
    editor.commands.setContent(value, { contentType: 'markdown', emitUpdate: false })
  }, [editor, value])

  useEffect(() => {
    // Sin emitir `update`: al montar reescribiría el valor con la serialización del editor y marcaría el formulario como modificado.
    editor.setEditable(!isDisabled, false)
  }, [editor, isDisabled])

  useEffect(() => {
    editor.setOptions({ editorProps: { attributes: getEditorAttributes({ describedBy, isInvalid, labelId, minRows }) } })
  }, [editor, describedBy, isInvalid, labelId, minRows])

  useImperativeHandle(ref, () => ({ focus: () => editor.commands.focus() }), [editor])

  return (
    <div
      className="textarea flex flex-col overflow-hidden p-0"
      data-disabled={isDisabled || undefined}
      data-focused={isFocused || undefined}
      data-invalid={isInvalid || undefined}
    >
      <EditorToolbar editor={editor} isDisabled={isDisabled} />
      <EditorContent className="max-h-112 overflow-y-auto" editor={editor} />
    </div>
  )
}

export type { RichTextEditorProps }
