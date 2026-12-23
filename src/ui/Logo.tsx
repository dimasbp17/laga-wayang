import { KAYON } from '../art/gunungan'

/** Tulisan berlapis: bayangan tebal, tepi gelap, tepi emas, garis merah, isi emas. */
function Word({ text, y, size }: { text: string; y: number; size: number }) {
  const at = { x: 350, y, fontSize: size, textAnchor: 'middle' as const }
  const edge = (color: string, width: number, dy = 0) => (
    <text {...at} y={y + dy} fill={color} stroke={color} strokeWidth={(width * size) / 190} strokeLinejoin="round">{text}</text>
  )
  return (
    <>
      {edge('#160A12', 46, 11)}
      {edge('#2A1A1E', 46)}
      {edge('url(#tepi)', 31)}
      {edge('#6B1020', 17)}
      <text {...at} fill="url(#emas)">{text}</text>
    </>
  )
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="-14 -4 728 366" className={className} style={{ fontFamily: "'Berkshire Swash', serif" }} aria-hidden>
      <defs>
        <linearGradient id="emas" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.2" stopColor="#FFFBE0" />
          <stop offset="0.5" stopColor="#FFD43B" />
          <stop offset="0.56" stopColor="#F59A1C" />
          <stop offset="0.86" stopColor="#FFC93C" />
        </linearGradient>
        <linearGradient id="tepi" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.1" stopColor="#FFE99A" />
          <stop offset="0.9" stopColor="#B9771A" />
        </linearGradient>
        <clipPath id="huruf">
          <text x="350" y="138" fontSize="122" textAnchor="middle">Laga</text>
          <text x="350" y="300" fontSize="190" textAnchor="middle">Wayang</text>
        </clipPath>
      </defs>
      <g transform="translate(350 312) scale(1.5 1.03)" strokeLinejoin="round">
        <path d={KAYON} fill="#2A1A1E" stroke="#2A1A1E" strokeWidth="14" />
        <path d={KAYON} fill="#A81C2A" stroke="#F2B632" strokeWidth="6" />
      </g>
      <Word text="Laga" y={138} size={122} />
      <Word text="Wayang" y={300} size={190} />
      <g clipPath="url(#huruf)">
        <rect className="kilap" x="-160" y="-20" width="90" height="420" fill="#fff" opacity="0.75" />
      </g>
    </svg>
  )
}
