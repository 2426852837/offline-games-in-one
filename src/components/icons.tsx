import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

const shared = {
  viewBox: '0 0 24 24',
  width: '1em',
  height: '1em',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
}

export function RestartIcon(props: IconProps) {
  return (
    <svg {...shared} {...props}>
      <path d="M20.2 8.2A8.5 8.5 0 1 0 21 13" />
      <path d="M20.5 3.5v5h-5" />
    </svg>
  )
}

export function UndoIcon(props: IconProps) {
  return (
    <svg {...shared} {...props}>
      <path d="m9 14-5-5 5-5" />
      <path d="M4 9h10.2a5.8 5.8 0 0 1 0 11.6H11" />
    </svg>
  )
}

export function SwipeIcon(props: IconProps) {
  return (
    <svg {...shared} {...props}>
      <path d="M4 12h16" />
      <path d="m8 8-4 4 4 4" />
      <path d="m16 8 4 4-4 4" />
    </svg>
  )
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...shared} {...props}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}
