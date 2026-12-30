import type { BodyShape, Guitar } from '@f-chord/core'
import { useEffect, useRef, type KeyboardEvent } from 'react'

// 1 = 1mm. 모든 기타를 같은 비율로 그려야 크기를 견줄 수 있다.
const PITCH = 418
const FLOOR = 1080
const HEIGHT = 1230
const HEAD = 170
const VISIBLE = 6

/** 몸통 치수: 어깨, 허리, 엉덩이의 반폭과 길이 */
const BODY: Record<BodyShape, [number, number, number, number]> = {
  dreadnought: [146, 136, 199, 505],
  orchestra: [143, 120, 191, 490],
  mini: [118, 108, 160, 430],
}

type Props = { guitars: Guitar[]; selected: Guitar; onSelect: (guitar: Guitar) => void }

export function GuitarWall({ guitars, selected, onSelect }: Props) {
  const wall = useRef<HTMLDivElement>(null)

  // 기타 주소로 바로 들어오면 고른 기타가 화면 밖일 수 있다.
  useEffect(() => {
    const box = wall.current!
    const item = box.querySelector('[aria-checked=true]')!.getBoundingClientRect()
    const { left, right } = box.getBoundingClientRect()
    if (item.right > right) box.scrollLeft += item.left - left - box.clientWidth / 2
  }, [])

  const moveWithKeys = (event: KeyboardEvent, index: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = (index + step + guitars.length) % guitars.length
    onSelect(guitars[next]!)
    wall.current!.querySelectorAll<SVGGElement>('.gt')[next]!.focus()
  }

  const width = Math.max(guitars.length, VISIBLE) * PITCH
  // 더 있으면 다음 기타가 반쯤 보이게 해서 옆으로 넘길 수 있음을 알린다.
  const visible = guitars.length > VISIBLE ? VISIBLE - 0.5 : VISIBLE

  return (
    <div className="row6" ref={wall}>
      <svg
        className="wall"
        viewBox={`0 0 ${width} ${HEIGHT}`}
        style={{ width: `${(width / PITCH / visible) * 100}%` }}
        role="radiogroup"
        aria-label="잡아 볼 기타"
      >
        {guitars.map((guitar, i) => {
          const { mentions } = guitar
          const x = PITCH * (i + 0.5)
          return (
            <g key={guitar.slug}>
              <g
                className={guitar.scaleMm === null ? 'gt unknown' : 'gt'}
                role="radio"
                aria-checked={guitar === selected}
                aria-label={
                  guitar.name +
                  (mentions ? `, AI 답변 ${mentions.trials}개 중 ${mentions.count}개` : '')
                }
                tabIndex={guitar === selected ? 0 : -1}
                transform={`translate(${x} 0)`}
                onClick={() => onSelect(guitar)}
                onKeyDown={(event) => moveWithKeys(event, i)}
              >
                <rect className="hit" x={-PITCH / 2} width={PITCH} height={HEIGHT} />
                <GuitarFigure guitar={guitar} />
              </g>
              {mentions && (
                <text
                  className={guitar === selected ? 'rk on' : 'rk'}
                  x={x}
                  y={FLOOR + 118}
                  textAnchor="middle"
                >
                  {mentions.count}/{mentions.trials}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/** 치수를 모르는 기타는 모양을 짐작하지 않고 점선 윤곽(CSS .unknown)으로만 그린다. */
function GuitarFigure({ guitar }: { guitar: Guitar }) {
  const [upper, waist, lower, length] = BODY[guitar.shape ?? 'dreadnought']
  const scale = guitar.scaleMm ?? 648
  const neck = scale / 2
  const hole = 0.31 * length
  const top = FLOOR - HEAD - neck - length
  const n = length
  const body =
    `M0 0C${upper * 0.7} -6 ${upper} ${0.06 * n} ${upper} ${0.2 * n}` +
    `C${upper} ${0.31 * n} ${waist} ${0.31 * n} ${waist} ${0.4 * n}` +
    `C${waist} ${0.51 * n} ${lower} ${0.54 * n} ${lower} ${0.74 * n}` +
    `C${lower} ${0.92 * n} ${lower * 0.62} ${n} 0 ${n}` +
    `C${-lower * 0.62} ${n} ${-lower} ${0.92 * n} ${-lower} ${0.74 * n}` +
    `C${-lower} ${0.54 * n} ${-waist} ${0.51 * n} ${-waist} ${0.4 * n}` +
    `C${-waist} ${0.31 * n} ${-upper} ${0.31 * n} ${-upper} ${0.2 * n}` +
    `C${-upper} ${0.06 * n} ${-upper * 0.7} -6 0 0Z`

  return (
    <g transform={`translate(0 ${top})`}>
      <g transform={`translate(0 ${HEAD + neck})`}>
        <path className="bd ln" d={body} strokeWidth="9" />
        <circle className="no ln" cy={hole} r="64" strokeWidth="7" />
        <circle className="so hole" cy={hole} r="48" />
        <rect className="so br" x="-80" y={scale - neck - 12} width="160" height="30" />
      </g>
      {[30, 72, 114].map((y) => (
        <rect key={y} className="so" x="-58" y={y} width="116" height="17" rx="8" />
      ))}
      <path
        className="so"
        d={`M-24 ${HEAD}L-38 ${HEAD - 34}L-35 4H35L38 ${HEAD - 34}L24 ${HEAD}Z`}
      />
      <path className="nk" d={`M-24 ${HEAD + 6}H24V${HEAD + neck + hole - 48}H-24Z`} />
    </g>
  )
}
