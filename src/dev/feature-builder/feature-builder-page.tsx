import '../form-builder/form-builder.css'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { readMapReturn } from '../map-return'
import { createBlock, createFeatureOptions } from './core/defaults'
import { type FeatureBuilderProject, type GenerationRequest, type GeneratorBlockKind, generatorBlockSchema } from './core/generator-options'
import { featureBuilderApi } from './ui/feature-builder-api'
import { FeaturesList } from './ui/features-list'
import { GeneratorView } from './ui/generator-view'

const blockKinds = new Set<string>(generatorBlockSchema.options.map(option => option.shape.kind.value))
const isBlockKind = (value: string | null): value is GeneratorBlockKind => value !== null && blockKinds.has(value)

export function FeatureBuilderPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [mapReturn] = useState(() => readMapReturn(searchParams.get('volver')))
  const initialBlock = searchParams.get('bloque')
  const [project, setProject] = useState<FeatureBuilderProject | null>(null)
  const [projectError, setProjectError] = useState<string | null>(null)
  const view = searchParams.get('vista')
  const target = searchParams.get('feature')

  const loadProject = useCallback(() => {
    featureBuilderApi
      .loadProject()
      .then(nextProject => {
        setProject(nextProject)
        setProjectError(null)
      })
      .catch((error: unknown) => setProjectError(error instanceof Error ? error.message : String(error)))
  }, [])

  useEffect(() => {
    loadProject()
  }, [loadProject])

  const isCreating = view === 'nueva'
  const isAdding = view === 'agregar' && target !== null && project?.features.some(feature => feature.name === target)

  if (project && (isCreating || isAdding)) {
    const initialRequest: GenerationRequest = isCreating
      ? { blocks: [], feature: createFeatureOptions(''), target: '' }
      : {
          blocks: isBlockKind(initialBlock) ? [createBlock(initialBlock, target ?? '', crypto.randomUUID(), new Set())] : [],
          feature: null,
          target: target ?? '',
        }

    return (
      <GeneratorView
        backLabel={mapReturn ? 'Volver al mapa de flujo' : 'Volver a las features'}
        initialRequest={initialRequest}
        key={`${view}:${target ?? ''}`}
        onBack={() => (mapReturn ? navigate(mapReturn) : setSearchParams({}))}
        onGenerated={generatedTarget => {
          if (mapReturn) {
            navigate(mapReturn)
            return
          }
          loadProject()
          setSearchParams({ feature: generatedTarget, vista: 'agregar' })
        }}
        project={project}
      />
    )
  }

  return (
    <FeaturesList
      onAdd={feature => setSearchParams({ feature, vista: 'agregar' })}
      onCreate={() => setSearchParams({ vista: 'nueva' })}
      project={project}
      projectError={projectError}
    />
  )
}
