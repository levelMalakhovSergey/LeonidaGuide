// Original illustration: sunset over the bay with a striped sun, skyline and palms.
// Not based on any official artwork.
export function Sunset({ className = "" }: { className?: string }) {
  const stripes = [0, 1, 2, 3, 4, 5];
  const windows = Array.from({ length: 40 }, (_, i) => i);
  return (
    <svg viewBox="0 0 1440 640" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#140a26" />
          <stop offset="0.35" stopColor="#3d1257" />
          <stop offset="0.62" stopColor="#b8246f" />
          <stop offset="0.8" stopColor="#ff6a4d" />
          <stop offset="0.9" stopColor="#ffb35c" />
        </linearGradient>
        <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff1a8" />
          <stop offset="0.55" stopColor="#ffb35c" />
          <stop offset="1" stopColor="#ff3f8e" />
        </linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a1660" />
          <stop offset="1" stopColor="#140a26" />
        </linearGradient>
        <mask id="sunMask">
          <rect width="1440" height="640" fill="white" />
          {stripes.map((i) => (
            <rect key={i} x="0" y={392 + i * 22} width="1440" height={4 + i * 2.2} fill="black" />
          ))}
        </mask>
        <g id="palm">
          <path d="M0 0 C 6 -90 22 -190 44 -300" stroke="#12061f" strokeWidth="13" fill="none" strokeLinecap="round" />
          <g fill="#12061f">
            <path d="M44 -300 C 0 -330 -60 -320 -110 -270 C -50 -300 0 -300 44 -300Z" />
            <path d="M44 -300 C 10 -350 -30 -370 -80 -360 C -20 -350 20 -330 44 -300Z" />
            <path d="M44 -300 C 70 -360 120 -370 170 -340 C 110 -350 80 -330 44 -300Z" />
            <path d="M44 -300 C 100 -320 160 -300 200 -240 C 150 -280 100 -290 44 -300Z" />
            <path d="M44 -300 C 50 -260 30 -210 0 -180 C 30 -230 38 -260 44 -300Z" />
            <path d="M44 -300 C 90 -280 120 -230 120 -190 C 100 -240 80 -270 44 -300Z" />
          </g>
        </g>
      </defs>

      <rect width="1440" height="640" fill="url(#sky)" />
      <g className="sun-rise">
        <circle cx="980" cy="420" r="170" fill="url(#sun)" mask="url(#sunMask)" />
      </g>

      {/* skyline */}
      <g fill="#1b0b2e">
        <rect x="120" y="380" width="70" height="140" />
        <rect x="200" y="330" width="54" height="190" />
        <rect x="262" y="400" width="90" height="120" />
        <rect x="360" y="300" width="48" height="220" />
        <rect x="416" y="360" width="80" height="160" />
        <rect x="504" y="410" width="60" height="110" />
        <rect x="1180" y="370" width="64" height="150" />
        <rect x="1252" y="320" width="46" height="200" />
        <rect x="1306" y="390" width="90" height="130" />
      </g>
      <g fill="#ff9fc6" opacity="0.55">
        {windows.map((i) => (
          <rect key={i} x={130 + (i % 10) * 37} y={350 + Math.floor(i / 10) * 30 + ((i * 7) % 3) * 6} width="5" height="7" />
        ))}
      </g>

      {/* sea */}
      <rect x="0" y="520" width="1440" height="120" fill="url(#sea)" />
      <g stroke="#ffb35c" strokeLinecap="round" opacity="0.7">
        <line x1="860" y1="534" x2="1100" y2="534" strokeWidth="3" />
        <line x1="890" y1="552" x2="1070" y2="552" strokeWidth="2.5" />
        <line x1="920" y1="572" x2="1040" y2="572" strokeWidth="2" />
        <line x1="950" y1="594" x2="1010" y2="594" strokeWidth="1.5" />
      </g>
      <g stroke="#2fe3e0" opacity="0.35" strokeWidth="1.5">
        <line x1="80" y1="560" x2="420" y2="560" />
        <line x1="160" y1="590" x2="520" y2="590" />
      </g>

      {/* palms */}
      <use href="#palm" transform="translate(640 640) scale(1.15)" />
      <use href="#palm" transform="translate(720 640) scale(-0.85 0.85)" />
      <use href="#palm" transform="translate(1390 640) scale(-1.3 1.3)" />
      <use href="#palm" transform="translate(40 640) scale(0.95)" />
    </svg>
  );
}
