import { uiText } from '@/shared/config/ui-text'

export const mainContentId = 'main-content'

/** Requiere que el contenido principal tenga `id={mainContentId}`. */
export function SkipLink() {
  return (
    <a
      className="sr-only z-2147483647 rounded-(--radius) bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-overlay focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4"
      href={`#${mainContentId}`}
    >
      {uiText.a11y.skipToContent}
    </a>
  )
}
