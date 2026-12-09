import type { Element, ElementContent } from 'hast'
import ReactMarkdown, { type Components, type Options } from 'react-markdown'
import { Link as RouterLink } from 'react-router-dom'
import rehypeRaw from 'rehype-raw'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import rehypeSlug from 'rehype-slug'
import remarkGemoji from 'remark-gemoji'
import remarkGfm from 'remark-gfm'
import { CodeBlock } from './code-block'

type MarkdownProps = {
  children: string
  className?: string
  /** Desactivar solo con contenido propio del proyecto: sin sanitizar, el HTML del Markdown se inserta tal cual. */
  useSanitize?: boolean
}

// El schema por defecto ya limita clases e ids; aquí solo se restringen los protocolos de enlaces e imágenes.
const sanitizeSchema = {
  ...defaultSchema,
  protocols: {
    ...defaultSchema.protocols,
    href: ['http', 'https', 'mailto'],
    src: ['http', 'https'],
  },
}

const remarkPlugins: Options['remarkPlugins'] = [remarkGfm, remarkGemoji]
const sanitizedRehypePlugins: Options['rehypePlugins'] = [rehypeRaw, [rehypeSanitize, sanitizeSchema], rehypeSlug]
const trustedRehypePlugins: Options['rehypePlugins'] = [rehypeRaw, rehypeSlug]

function getText(node: ElementContent): string {
  if (node.type === 'text') return node.value
  return 'children' in node ? node.children.map(getText).join('') : ''
}

/** Las clases `language-*` sobreviven a la sanitización. */
function readCodeBlock(pre: Element | undefined) {
  const code = pre?.children.find((child): child is Element => child.type === 'element' && child.tagName === 'code')
  const classNames = Array.isArray(code?.properties.className) ? code.properties.className.map(String) : []
  const language = classNames.find(className => className.startsWith('language-'))?.slice('language-'.length)

  return { code: code ? getText(code).replace(/\n$/, '') : '', language }
}

const components: Components = {
  a: ({ children, href = '', node: _node, ...props }) => {
    if (!href) {
      return <>{children}</>
    }

    if (href.startsWith('/') && !href.startsWith('//')) {
      return (
        <RouterLink {...props} to={href}>
          {children}
        </RouterLink>
      )
    }

    if (/^https?:\/\//i.test(href)) {
      return (
        <a {...props} href={href} rel="noreferrer noopener" target="_blank">
          {children}
          <span className="sr-only"> (se abre en una pestaña nueva)</span>
        </a>
      )
    }

    return (
      <a {...props} href={href}>
        {children}
      </a>
    )
  },
  img: ({ alt, node: _node, src, ...props }) => (src ? <img {...props} alt={alt || ''} loading="lazy" src={src} /> : null),
  pre: ({ node }) => {
    const { code, language } = readCodeBlock(node)
    return <CodeBlock code={code} language={language} />
  },
  table: ({ children, node: _node, ...props }) => (
    <div className="markdown-table">
      <table {...props}>{children}</table>
    </div>
  ),
}

export function Markdown({ children, className, useSanitize = true }: MarkdownProps) {
  return (
    <div className={className ? `markdown ${className}` : 'markdown'}>
      <ReactMarkdown
        components={components}
        rehypePlugins={useSanitize ? sanitizedRehypePlugins : trustedRehypePlugins}
        remarkPlugins={remarkPlugins}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}

export type { MarkdownProps }
