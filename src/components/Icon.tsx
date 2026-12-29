import type { SVGProps } from 'react'

const paths = {
  brand: <><path d="M6 3.5h8l5 5v12H6z" /><path d="M14 3.5v5h5M9 14l2.2 2.2 4.3-4.5" /></>,
  shield: <><path d="M12 3 4.5 6v5.4c0 4.5 3 7.6 7.5 9.6 4.5-2 7.5-5.1 7.5-9.6V6z" /><path d="m9 12 2 2 4-4" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  x: <><path d="m6 6 12 12M18 6 6 18" /></>,
  upload: <><path d="M12 16V4m-4 4 4-4 4 4" /><path d="M4 16v4h16v-4" /></>,
  file: <><path d="M6 3h8l5 5v13H6zM14 3v5h5" /><path d="M9 12h7m-7 4h7" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
  download: <><path d="M12 3v13m-5-5 5 5 5-5" /><path d="M4 17v4h16v-4" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V4H4v12h4" /></>,
  chevron: <path d="m7 10 5 5 5-5" />,
  layers: <><path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5" /></>,
  building: <><path d="M4 21h16M6 21V5l12-2v18M9 8h2m3-1h1m-6 5h2m3-1h1m-6 5h2m3-1h1" /></>,
  alert: <><path d="m12 3 10 18H2zM12 9v5" /><path d="M12 17h.01" /></>,
} as const

export type IconName = keyof typeof paths

export function Icon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>
}
