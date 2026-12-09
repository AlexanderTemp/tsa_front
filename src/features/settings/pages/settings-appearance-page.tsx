import { SectionCard } from '@/shared/ui/section-card'
import { StyleSelector } from '../components/style-selector'
import { ThemeSelector } from '../components/theme-selector'

export function SettingsAppearancePage() {
  return (
    <div className="flex flex-col gap-6">
      <SectionCard
        description="Define la personalidad visual del proyecto: superficies, tipografía, esquinas y sombras."
        title="Estilo visual"
      >
        <StyleSelector />
      </SectionCard>

      <SectionCard description="Cada opción cambia los tokens globales del proyecto y conserva los estilos base de HeroUI." title="Tema">
        <ThemeSelector />
      </SectionCard>
    </div>
  )
}
