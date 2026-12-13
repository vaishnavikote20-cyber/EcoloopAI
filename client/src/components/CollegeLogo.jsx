/**
 * CollegeLogo — Professional Yellow & Black Academic College Crest
 */
export default function CollegeLogo({ size = 40, variant = 'default' }) {
  const isLight = variant === 'light';
  const uid = isLight ? 'light' : 'dark';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Campus Reuse Hub College Crest"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <defs>
        <linearGradient id={`crestBg-${uid}`} x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isLight ? '#fbbf24' : '#0b0f19'} />
          <stop offset="100%" stopColor={isLight ? '#f59e0b' : '#18181b'} />
        </linearGradient>
        <linearGradient id={`crestAccent-${uid}`} x1="16" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isLight ? '#111827' : '#fbbf24'} />
          <stop offset="100%" stopColor={isLight ? '#27272a' : '#f59e0b'} />
        </linearGradient>
      </defs>

      {/* Outer Academic Shield */}
      <path
        d="M32 4L54 11.5V29.5C54 43.8 44.6 54.4 32 59.5C19.4 54.4 10 43.8 10 29.5V11.5L32 4Z"
        fill={`url(#crestBg-${uid})`}
        stroke={isLight ? '#111827' : '#fbbf24'}
        strokeWidth="2.4"
      />

      {/* Inner Shield Trim */}
      <path
        d="M32 8.5L49.5 14.5V29.2C49.5 41.1 41.9 50.1 32 54.6C22.1 50.1 14.5 41.1 14.5 29.2V14.5L32 8.5Z"
        stroke={isLight ? '#111827' : 'rgba(251, 191, 36, 0.45)'}
        strokeOpacity={isLight ? '0.25' : '1'}
        strokeWidth="1.2"
      />

      {/* Graduation Cap (Mortarboard) */}
      <path
        d="M32 14.5L46.5 20.8L32 27L17.5 20.8L32 14.5Z"
        fill={`url(#crestAccent-${uid})`}
      />
      <path
        d="M23 23.6V29.2C23 31.3 27 33.2 32 33.2C37 33.2 41 31.3 41 29.2V23.6L32 27.5L23 23.6Z"
        fill={isLight ? '#111827' : '#ffffff'}
        fillOpacity="0.95"
      />
      {/* Cap Tassel */}
      <path
        d="M44.5 21.6V28.5"
        stroke={isLight ? '#111827' : '#fbbf24'}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="44.5" cy="29.6" r="1.7" fill={isLight ? '#111827' : '#fbbf24'} />

      {/* Open Academic Book at Base */}
      <path
        d="M20.5 38.2C24.2 36.5 28.4 37 32 39.4C35.6 37 39.8 36.5 43.5 38.2V46.2C39.8 44.6 35.6 45 32 47.4C28.4 45 24.2 44.6 20.5 46.2V38.2Z"
        fill={isLight ? '#111827' : '#fbbf24'}
        fillOpacity="0.96"
      />
      <path
        d="M32 39.4V47.4"
        stroke={isLight ? '#fbbf24' : '#0b0f19'}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
