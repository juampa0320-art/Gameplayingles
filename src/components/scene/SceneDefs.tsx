/** Shared gradients and patterns. IDs are prefixed to avoid collisions. */
export function SceneDefs() {
  return (
    <defs>
      <linearGradient id="fl-wall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f1e8da" />
        <stop offset="1" stopColor="#e1d2bb" />
      </linearGradient>
      <linearGradient id="fl-floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#c99a68" />
        <stop offset="1" stopColor="#a6744a" />
      </linearGradient>
      <linearGradient id="fl-sunset" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff9a7a" />
        <stop offset="0.55" stopColor="#ffc58f" />
        <stop offset="1" stopColor="#ffe6b8" />
      </linearGradient>
      <linearGradient id="fl-grey-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#aebbc9" />
        <stop offset="1" stopColor="#cdd5de" />
      </linearGradient>
      <pattern id="fl-bricks" width="24" height="12" patternUnits="userSpaceOnUse">
        <rect width="24" height="12" fill="#9b5b44" />
        <path d="M0 .5H24M0 6.5H24M.5 0V6M12.5 6V12" stroke="#7d4636" strokeWidth="1" />
      </pattern>
      <radialGradient id="fl-glow">
        <stop offset="0" stopColor="#fff4b8" stopOpacity="0.9" />
        <stop offset="1" stopColor="#fff4b8" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="fl-cone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff1c2" stopOpacity="0.6" />
        <stop offset="1" stopColor="#fff1c2" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="fl-warm" cx="0.5" cy="0.1" r="0.95">
        <stop offset="0" stopColor="#ffd38a" />
        <stop offset="1" stopColor="#ffd38a" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}
