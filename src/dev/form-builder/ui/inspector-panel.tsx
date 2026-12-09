import { Tabs } from '@heroui/react'
import { useEffect, useState } from 'react'
import type { FormBuilderProject } from '../core/file-plan'
import { useBuilderSelector } from '../state/form-builder.store'
import { FieldSettings } from './field-settings'
import { FormSettings } from './form-settings'
import { RulesPanel } from './rules-panel'
import type { SpecIssues } from './spec-issues'

type InspectorTab = 'item' | 'form' | 'rules'

export function InspectorPanel({
  className = '',
  issues,
  project,
}: {
  className?: string
  issues: SpecIssues
  project: FormBuilderProject | null
}) {
  const items = useBuilderSelector(context => context.spec.items)
  const selectedId = useBuilderSelector(context => context.selectedId)
  const ruleCount = useBuilderSelector(context => context.spec.rules.length)
  const selectedIndex = items.findIndex(item => item.id === selectedId)
  const selectedItem = items[selectedIndex]
  const [tab, setTab] = useState<InspectorTab>('form')

  useEffect(() => {
    setTab(selectedId ? 'item' : 'form')
  }, [selectedId])

  const activeTab = tab === 'item' && !selectedItem ? 'form' : tab

  return (
    <aside aria-label="Inspector" className={`flex min-h-0 flex-1 flex-col border-l border-separator bg-content1 ${className}`}>
      <Tabs className="flex min-h-0 flex-1 flex-col" onSelectionChange={key => setTab(key as InspectorTab)} selectedKey={activeTab}>
        <Tabs.ListContainer className="m-2 shrink-0">
          <Tabs.List aria-label="Secciones del inspector" className="w-full">
            <Tabs.Tab className="flex-1" id="item" isDisabled={!selectedItem}>
              <Tabs.Indicator />
              {selectedItem?.kind === 'section' ? 'Sección' : 'Campo'}
            </Tabs.Tab>
            <Tabs.Tab className="flex-1" id="form">
              <Tabs.Indicator />
              Formulario
            </Tabs.Tab>
            <Tabs.Tab className="flex-1" id="rules">
              <Tabs.Indicator />
              Reglas{ruleCount > 0 ? ` (${ruleCount})` : ''}
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <Tabs.Panel id="item">
            {selectedItem ? (
              <FieldSettings
                issue={property => issues.issueFor(`items.${selectedIndex}.${property}`)}
                item={selectedItem}
                key={selectedItem.id}
              />
            ) : null}
          </Tabs.Panel>
          <Tabs.Panel id="form">
            <FormSettings issue={property => issues.issueFor(property)} project={project} />
          </Tabs.Panel>
          <Tabs.Panel id="rules">
            <RulesPanel issueFor={issues.issueFor} />
          </Tabs.Panel>
        </div>
      </Tabs>
    </aside>
  )
}
