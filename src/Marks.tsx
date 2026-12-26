export function Compass({ size = 44 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 48 48" fill="none">
      <g stroke="currentColor">
        <circle cx="24" cy="24" r="16.5" strokeWidth="1.1" />
        <path d="M24 1v46M1 24h46M9 9l30 30M9 39 39 9" strokeWidth=".85" />
      </g>
      <path d="M24 1C26.7 20 27.5 21.3 47 24 27.5 26.7 26.7 28 24 47 21.3 28 20.5 26.7 1 24 20.5 21.3 21.3 20 24 1Z" fill="currentColor" />
      <circle cx="24" cy="24" r="2.3" fill="#15222a" />
    </svg>
  )
}

export function Star({ size = 14 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 20 20" fill="currentColor">
      <path d="M10 0C11.3 7.7 12.3 8.7 20 10 12.3 11.3 11.3 12.3 10 20 8.7 12.3 7.7 11.3 0 10 7.7 8.7 8.7 7.7 10 0Z" />
    </svg>
  )
}

export function Waveform({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" className={on ? 'waveform playing' : 'waveform'}>
      {[5, 11, 17, 7, 14, 9, 4].map((height, i) => (
        <i key={height} style={{ height, animationDelay: `-${i * 0.21}s` }} />
      ))}
    </span>
  )
}
