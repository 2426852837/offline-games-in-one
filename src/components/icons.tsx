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

export function FlagIcon(props: IconProps) {
  return (
    <svg {...shared} {...props}>
      <path d="M6 21V4" />
      <path d="M6 5c3-1.8 5 1.8 8 0s4-1 4-1v9c-2 0-4-1.8-7 0s-5 0-5 0" />
    </svg>
  )
}

export function MineIcon(props: IconProps) {
  return (
    <svg {...shared} {...props}>
      <circle cx="12" cy="12" r="4.7" fill="currentColor" stroke="none" />
      <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" />
      <path d="m5.4 5.4 2.7 2.7M15.9 15.9l2.7 2.7M18.6 5.4l-2.7 2.7M8.1 15.9l-2.7 2.7" />
    </svg>
  )
}

export function PauseIcon(props: IconProps) {
  return (
    <svg {...shared} {...props}>
      <rect x="7" y="5" width="3" height="14" rx="1" fill="currentColor" stroke="none" />
      <rect x="14" y="5" width="3" height="14" rx="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function PlayIcon(props: IconProps) {
  return (
    <svg {...shared} {...props}>
      <path d="M8 5.2 19 12 8 18.8Z" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function PencilIcon(props: IconProps) {
  return (
    <svg {...shared} {...props}>
      <path d="m4 20 4.3-.9L19 8.3a2.1 2.1 0 0 0 0-3l-.3-.3a2.1 2.1 0 0 0-3 0L4.9 15.8 4 20Z" />
      <path d="m14.5 6.5 3 3" />
    </svg>
  )
}

export function EraserIcon(props: IconProps) {
  return (
    <svg {...shared} {...props}>
      <path d="M8.5 20 4 15.5a1.5 1.5 0 0 1 0-2.1L14.5 3a2 2 0 0 1 2.8 0l3 3a2 2 0 0 1 0 2.8L9.4 20H20" />
      <path d="m9 8 7 7" />
    </svg>
  )
}
