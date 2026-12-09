import { useMemo } from 'react'
import { type FormSpec, formSpecSchema } from '../core/form-spec'

export type SpecIssues = {
  itemIds: ReadonlySet<string>
  issueFor: (path: string) => string | undefined
  messages: string[]
}

export function useSpecIssues(spec: FormSpec): SpecIssues {
  return useMemo(() => {
    const result = formSpecSchema.safeParse(spec)
    const byPath = new Map<string, string>()
    const itemIds = new Set<string>()
    const messages: string[] = []

    for (const issue of result.success ? [] : result.error.issues) {
      const path = issue.path.join('.')
      if (!byPath.has(path)) byPath.set(path, issue.message)
      messages.push(issue.message)

      if (issue.path[0] === 'items' && typeof issue.path[1] === 'number') {
        const item = spec.items[issue.path[1]]
        if (item) itemIds.add(item.id)
      }
    }

    return { issueFor: path => byPath.get(path), itemIds, messages }
  }, [spec])
}
