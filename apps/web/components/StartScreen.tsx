import { QUESTION_PAGE_URL, isPlayable, thirdFretMm, type Guitar } from '@f-chord/core'
import type { GuitarList } from '../server/guitars'
import { CoverArt } from './CoverArt'
import { GuitarWall } from './GuitarWall'

type Props = {
  list: GuitarList
  guitar: Guitar
  onSelect: (guitar: Guitar) => void
  onStart: () => void
}

export function StartScreen({ list, guitar, onSelect, onStart }: Props) {
  const { guitars, measured, notice } = list
  return (
    <section>
      <div className="cover">
        <CoverArt />
        <h1>F코드</h1>
      </div>
      <GuitarWall guitars={guitars} selected={guitar} onSelect={onSelect} />
      <div className="info" aria-live="polite">
        <h2>{guitar.name}</h2>
        <dl className="dim">
          <div>
            <dt>3번 칸까지</dt>
            <dd>
              {isPlayable(guitar) ? `${thirdFretMm(guitar)}mm` : '치수 확인 중'}
              <Compared guitar={guitar} base={guitars.find(isPlayable)} />
            </dd>
          </div>
        </dl>
      </div>
      <button className="cta" disabled={!isPlayable(guitar)} onClick={onStart}>
        잡아 보기
      </button>
      <p className="src">
        {notice && <>{notice} </>}
        {measured && 'AI 언급 수 '}출처: GenRank.com{' '}
        <a href={QUESTION_PAGE_URL} target="_blank" rel="noopener">
          입문용 통기타
        </a>
        {measured && ` ${period(measured)}`}
        {guitar.sourceUrl && (
          <>
            ,{' '}
            <a href={guitar.sourceUrl} target="_blank" rel="noopener">
              제품 치수
            </a>
          </>
        )}
      </p>
    </section>
  )
}

/** 맨 앞 기타와 견준 거리 */
function Compared({ guitar, base }: { guitar: Guitar; base: Guitar | undefined }) {
  if (!base || !isPlayable(base) || !isPlayable(guitar)) return null
  const closer = thirdFretMm(base) - thirdFretMm(guitar)
  if (closer === 0) return null
  return (
    <em>
      {base.name}보다 {Math.abs(closer)}mm {closer > 0 ? '가까워요' : '멀어요'}
    </em>
  )
}

/** "2026.12.27 주까지 4주" */
function period({ fromWeek, toWeek }: { fromWeek: string; toWeek: string }): string {
  const weeks = Math.round((Date.parse(toWeek) - Date.parse(fromWeek)) / (7 * 86_400_000)) + 1
  return `${toWeek.replaceAll('-', '.')} 주${weeks > 1 ? `까지 ${weeks}주` : ''}`
}
