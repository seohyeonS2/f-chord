import {
  GenrankError,
  fetchMentions,
  mergeGuitars,
  parseResults,
  unlinkedGuitars,
  withBackoff,
  type GenrankFailure,
  type Guitar,
  type MentionTable,
} from '@f-chord/core'
import { unstable_cache } from 'next/cache'

export type GuitarList = {
  guitars: Guitar[]
  /** 언급 수를 셈한 기간. 한 번도 못 받았으면 null. */
  measured: { fromWeek: string; toWeek: string } | null
  /** 화면에 그대로 보일 짧은 알림 */
  notice: string | null
}

const HOUR = 60 * 60

// 성공한 값은 6시간 동안 다시 쓴다(하루 4번쯤 호출). 새로 받다가 실패하면 unstable_cache가 마지막 값을 돌려준다.
const loadMentions = unstable_cache(withBackoff(fetchAndCheck, HOUR), ['genrank-mentions'], {
  revalidate: 6 * HOUR,
})

async function fetchAndCheck(): Promise<MentionTable> {
  const table = await fetchMentions({ apiKey: process.env.GENRANK_API_KEY })
  for (const { name, slug, mentions } of unlinkedGuitars(table.entities)) {
    console.warn(`치수 표에 없는 상위 기타: ${name}, slug=${slug}, 언급 ${mentions?.count}`)
  }
  return table
}

const NOTICE: Record<GenrankFailure, string> = {
  'no-key': '언급 수는 준비 중이에요.',
  unauthorized: '언급 수를 볼 수 없어요.',
  'rate-limited': '언급 수는 잠시 뒤에 보여요.',
  unavailable: '언급 수를 못 불러왔어요.',
  timeout: '언급 수가 늦어지고 있어요.',
  empty: '이번 주 언급 수가 아직 없어요.',
  'bad-response': '언급 수를 읽지 못했어요.',
}

export async function getGuitarList(): Promise<GuitarList> {
  // NODE_ENV 비교는 빌드할 때 false로 굳어서, 가짜 응답은 배포 파일에 들어가지 않는다.
  if (process.env.NODE_ENV === 'development' && process.env.GENRANK_FAKE === '1') {
    const { default: fake } = await import('@f-chord/core/fake')
    return listFrom(parseResults(fake), '개발용 가짜 숫자예요.')
  }
  try {
    return listFrom(await loadMentions(), null)
  } catch (error) {
    const reason = error instanceof GenrankError ? error.reason : 'unavailable'
    console.error(`GenRank 응답을 쓰지 못함: ${reason}`)
    return { guitars: mergeGuitars([]), measured: null, notice: NOTICE[reason] }
  }
}

function listFrom(table: MentionTable, notice: string | null): GuitarList {
  const { fromWeek, toWeek, entities } = table
  return { guitars: mergeGuitars(entities), measured: { fromWeek, toWeek }, notice }
}
