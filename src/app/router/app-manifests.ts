import { featureManifests } from '../generated/feature-manifests.generated'
import type { FeatureManifest } from './feature-manifest'

type DevManifestModule = { devToolsManifest: FeatureManifest }

const devManifestModules: Record<string, DevManifestModule> = {}

// Las herramientas de `src/dev` se cargan solo en desarrollo. El plugin de compilación condicional quita
// este bloque antes de que Vite resuelva el glob, así que su código no llega al build. No se usa un `import`
// estático porque el orden automático de imports podría sacarlo del bloque condicional.
// #v-ifdef DEV
Object.assign(devManifestModules, import.meta.glob<DevManifestModule>('../../dev/manifest.tsx', { eager: true }))
// #v-endif

export const appManifests: readonly FeatureManifest[] = [
  ...featureManifests,
  ...Object.values(devManifestModules).map(module => module.devToolsManifest),
]
