import { useId } from 'react'

type AppLogoProps = {
  alt?: string
  className?: string
  decorative?: boolean
  imageClassName?: string
}

export function AppLogo({ alt = 'ADAS 3', className, decorative = true, imageClassName }: AppLogoProps) {
  const glowId = useId().replaceAll(':', '')
  const rootClassName = ['inline-flex shrink-0 items-center justify-center text-primary', className].filter(Boolean).join(' ')
  const svgClassName = ['block h-full w-full overflow-visible', imageClassName].filter(Boolean).join(' ')

  return (
    <span aria-hidden={decorative ? 'true' : undefined} className={rootClassName}>
      <svg
        aria-hidden={decorative ? 'true' : undefined}
        aria-label={decorative ? undefined : alt}
        className={svgClassName}
        fill="currentColor"
        focusable="false"
        role={decorative ? undefined : 'img'}
        viewBox="0 0 128 128"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter colorInterpolationFilters="sRGB" height="260%" id={glowId} width="260%" x="-80%" y="-80%">
            <feGaussianBlur result="blur" stdDeviation="7" />
          </filter>
        </defs>

        <g filter={`url(#${glowId})`} opacity="0.54">
          <rect height="68" rx="9" width="18" x="26" y="30" />
          <rect height="68" rx="9" width="18" x="55" y="30" />
          <rect height="68" rx="9" width="18" x="84" y="30" />
        </g>

        <g>
          <rect height="68" rx="9" width="18" x="26" y="30" />
          <rect height="68" rx="9" width="18" x="55" y="30" />
          <rect height="68" rx="9" width="18" x="84" y="30" />
        </g>
      </svg>
    </span>
  )
}
