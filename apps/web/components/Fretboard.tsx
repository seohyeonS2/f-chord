import {
  PRESS_RADIUS_MM,
  fretDistanceMm,
  neckHalfWidth,
  pressPlace,
  stringX,
  type Chord,
  type Neck,
} from '@f-chord/core'
import type { ComponentProps } from 'react'

const RED = '#d6311b'
const BLACK = '#141212'
/** 화면이 지판보다 길면 그 아래로 이어 그리는 길이. 넘친 부분은 .play가 자른다. */
const BEYOND_MM = 150
const STRING_WIDTH_MM = [1.3, 1.1, 0.85, 0.65, 0.45, 0.35]

type Props = ComponentProps<'svg'> & {
  neck: Neck
  chord: Chord
  pressed: boolean[]
  pxPerMm: number
}

/** 실제 크기 지판. viewBox 1이 1mm이고, px는 바깥 크기를 정할 때만 쓴다. */
export function Fretboard({ neck, chord, pressed, pxPerMm, ...events }: Props) {
  const { nutMm, top, length, width } = neck
  const height = length + top
  const center = width / 2
  const nut = neckHalfWidth(neck, 0)
  const bottom = length + BEYOND_MM
  const end = neckHalfWidth(neck, bottom)

  return (
    <svg
      className="neck"
      role="group"
      aria-label="실제 크기 지판"
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: width * pxPerMm, height: height * pxPerMm }}
      {...events}
    >
      <path
        d={`M${center - nut} 0H${center + nut}V${top}L${center + end} ${top + bottom}H${center - end}L${center - nut} ${top}Z`}
        fill={RED}
      />
      <rect
        x={center - nut}
        y={top - 3}
        width={nutMm}
        height="3"
        fill="#fff"
        stroke={BLACK}
        strokeWidth=".7"
      />
      {[1, 2, 3, 4, 5, 6, 7].map((fret) => {
        const y = fretDistanceMm(neck.scaleMm, fret)
        const half = neckHalfWidth(neck, y)
        return (
          <rect
            key={fret}
            x={center - half}
            y={top + y - 1}
            width={2 * half}
            height="2"
            fill={BLACK}
          />
        )
      })}
      {STRING_WIDTH_MM.map((strokeWidth, string) => (
        <line
          key={string}
          className="sl"
          x1={stringX(neck, string, 0)}
          y1={top - 3}
          x2={stringX(neck, string, bottom)}
          y2={top + bottom}
          stroke="#fff"
          strokeWidth={strokeWidth}
          opacity={string < chord.firstString ? 0.35 : 1}
        />
      ))}
      {chord.presses.map((press, i) => {
        const { x1, x2, y } = pressPlace(neck, press)
        return (
          <g key={press.finger}>
            <rect
              x={x1 - PRESS_RADIUS_MM}
              y={top + y - 5}
              width={x2 - x1 + 2 * PRESS_RADIUS_MM}
              height="10"
              rx="5"
              fill={pressed[i] ? BLACK : '#fff'}
              stroke={BLACK}
              strokeWidth=".9"
            />
            <text
              x={(x1 + x2) / 2}
              y={top + y + 2.7}
              textAnchor="middle"
              fontSize="8.4"
              fill={pressed[i] ? '#fff' : BLACK}
            >
              {press.finger}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
