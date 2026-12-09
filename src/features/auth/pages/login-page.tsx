import { buttonVariants } from '@heroui/react'
import { appConfig } from '@/shared/config/app-config'
import { mainContentId } from '@/shared/ui/a11y/skip-link'
import { AgeticLogo } from '@/shared/ui/brand/agetic-logo'
import { AgeticWeave } from '@/shared/ui/brand/agetic-weave'
import { ThemeModeMenu } from '@/shared/ui/theme/theme-mode-menu'
import { LoginForm } from '../components/login-form'

function LoginBrandPanel() {
  return (
    <section className="relative isolate flex flex-col gap-8 overflow-hidden bg-agetic-cerezo px-6 pt-8 pb-36 text-white sm:px-10 sm:pb-48 lg:p-12 lg:pr-20 dark:bg-linear-to-b dark:from-[oklch(0.17_0.04_2)] dark:to-agetic-cerezo">
      <AgeticLogo className="h-12 w-auto self-start" />

      <div className="max-w-md lg:my-auto">
        <h1 className="text-balance font-semibold text-3xl tracking-tight sm:text-4xl">{appConfig.app.name}</h1>
        <p className="mt-3 hidden text-pretty text-base text-white/80 sm:block">{appConfig.app.description}</p>
      </div>

      <AgeticWeave className="pointer-events-none absolute -bottom-3 -left-6 -z-10 w-[min(34rem,115%)] lg:w-[150%]" />
    </section>
  )
}

function SupportContact() {
  const { email, schedule } = appConfig.support

  if (!email) {
    return null
  }

  return (
    <p className="mt-8 text-muted text-sm">
      ¿Problemas para ingresar? Escribe a{' '}
      <a className="font-medium text-primary underline-offset-4 hover:underline" href={`mailto:${email}`}>
        {email}
      </a>
      {schedule ? `, ${schedule}` : null}.
    </p>
  )
}

export function LoginPage() {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" id={mainContentId} tabIndex={-1}>
      <LoginBrandPanel />

      <div className="relative z-10 -mt-10 flex flex-col rounded-t-4xl bg-content1 shadow-overlay lg:mt-0 lg:-ml-10 lg:rounded-tr-none lg:rounded-l-4xl">
        <div className="flex justify-end px-6 pt-6 sm:px-10">
          <ThemeModeMenu
            className={`${buttonVariants({ isIconOnly: true, size: 'md', variant: 'ghost' })} inline-flex rounded-full text-muted hover:text-foreground`}
          />
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10 lg:px-16">
          <div className="w-full max-w-md">
            <LoginForm />
            <SupportContact />
          </div>
        </div>

        <footer className="flex items-center justify-between gap-4 border-separator border-t px-6 py-5 text-muted text-xs sm:px-10">
          <span>Agetic · Gobierno Digital</span>
          <span>Versión {appConfig.app.version}</span>
        </footer>
      </div>
    </main>
  )
}
