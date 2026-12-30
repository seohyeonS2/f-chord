const RED = '#d6311b'
const BLACK = '#141212'

const PEG_Y = [92, 204, 316]
const FRET_Y = [640, 794, 940]
// 굵은 줄부터: 줄감개 x, y, 너트 x, 굵기
const STRINGS = [
  [-64, 316, -70, 8],
  [-64, 204, -42, 7],
  [-64, 92, -14, 6],
  [64, 92, 14, 5],
  [64, 204, 42, 4],
  [64, 316, 70, 4],
] as const

/** 표지의 기타 머리 그림 */
export function CoverArt() {
  return (
    <svg viewBox="0 0 390 376" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern
          id="dots"
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <circle cx="4.5" cy="4.5" r="2.7" fill={RED} />
        </pattern>
      </defs>
      <g transform="translate(262 186) rotate(27) scale(.6)">
        <path
          transform="translate(16 18)"
          d="M-112 30Q-60 -2 0 22Q60 -2 112 30L132 360Q120 420 92 474V1200H-92V474Q-120 420 -132 360Z"
          fill="url(#dots)"
        />
        {[-1, 1].flatMap((side) =>
          PEG_Y.map((y) => (
            <Peg key={`${side}${y}`} transform={`translate(0 ${y}) scale(${side} 1)`} />
          )),
        )}
        <path
          d="M-124 26Q-62 -12 0 16Q62 -12 124 26L132 356Q122 418 92 470H-92Q-122 418 -132 356Z"
          fill={RED}
        />
        <path d="M-96 484H96V1200H-96Z" fill={BLACK} />
        {FRET_Y.map((y) => (
          <path key={y} d={`M-96 ${y}H96`} stroke="#fff" strokeWidth="9" />
        ))}
        <path d="M-94 466H94V486H-94Z" fill="#fff" stroke={BLACK} strokeWidth="5" />
        {STRINGS.map(([pegX, pegY, nutX, width]) => (
          <path
            key={nutX}
            d={`M${pegX} ${pegY}L${nutX} 478V1200`}
            fill="none"
            stroke="#fff"
            strokeWidth={width}
          />
        ))}
        {[-82, 82].flatMap((x) =>
          PEG_Y.map((y) => (
            <g key={`${x}${y}`} transform={`translate(${x} ${y})`} stroke={RED} strokeWidth="5">
              <circle r="25" fill="#fff" stroke="none" />
              <circle r="16" fill="none" />
              <path d="M-7 -4h14" />
            </g>
          )),
        )}
      </g>
    </svg>
  )
}

function Peg({ transform }: { transform: string }) {
  return (
    <g transform={transform} stroke={RED} fill="none">
      <path d="M118 0H178" strokeWidth="11" />
      <path d="M172 -15C188 -34 238 -34 240 0C238 34 188 34 172 15Z" fill="#fff" strokeWidth="7" />
      <path d="M196 15Q222 16 226 -4" strokeWidth="5" />
    </g>
  )
}
