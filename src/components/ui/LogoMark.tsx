import { LOGO_BUBBLE, LOGO_DOT, LOGO_PROMPT } from './logoMark'

interface Props {
  size?: number
  class?: string
}

/** Preact twin of Logo.astro for islands (same geometry, one source). */
export default function LogoMark({ size = 32, class: className }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      class={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path d={LOGO_BUBBLE} stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
      <path
        d={LOGO_PROMPT}
        stroke="currentColor"
        stroke-width="2.1"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <rect
        x={LOGO_DOT.x}
        y={LOGO_DOT.y}
        width={LOGO_DOT.width}
        height={LOGO_DOT.height}
        rx={LOGO_DOT.rx}
        fill="var(--color-accent, #0b8f6d)"
        class="logo-cursor"
      />
    </svg>
  )
}
