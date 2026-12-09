import { getAllTags, type UserPreferences } from '@/shared/stores/preferences.store'
import type { SidebarResolvedItem } from './sidebar-registry'

function groupSidebarItems(items: SidebarResolvedItem[]) {
  return items.reduce<Record<string, SidebarResolvedItem[]>>((groups, item) => {
    const section = item.section ?? ''
    const sectionItems = groups[section] || []

    sectionItems.push(item)
    groups[section] = sectionItems

    return groups
  }, {})
}

export type SidebarCategory = {
  id: string
  items: SidebarResolvedItem[]
  isPersonal?: boolean
  label: string
}

export function buildSidebarCategories(items: SidebarResolvedItem[], { tags }: Pick<UserPreferences, 'tags'>): SidebarCategory[] {
  const tagCategories = getAllTags(tags)
    .map(tag => ({
      id: `tag:${tag.toLowerCase()}`,
      isPersonal: true,
      items: items.filter(item => tags[item.to]?.some(itemTag => itemTag.toLowerCase() === tag.toLowerCase())),
      label: tag,
    }))
    .filter(category => category.items.length > 0)
  const sections = Object.entries(groupSidebarItems(items)).map(([section, sectionItems]) => ({
    id: section,
    items: sectionItems,
    label: section,
  }))

  return [...tagCategories, ...sections]
}
