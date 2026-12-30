// 시험용 서버 프로세스에만 끼운다(node --import). GenRank로 가는 요청에 가짜 응답을 돌려준다.
// 앱 코드가 이 파일을 부르지 않으므로 배포 빌드에는 들어가지 않는다.
import { readFileSync } from 'node:fs'

const fake = readFileSync(
  new URL('../../../packages/core/test/fake/question-results.fake.json', import.meta.url),
)
const realFetch = globalThis.fetch

globalThis.fetch = (input, init) => {
  const { hostname } = new URL(input instanceof Request ? input.url : input)
  return hostname === 'www.genrank.com'
    ? Promise.resolve(new Response(fake, { headers: { 'content-type': 'application/json' } }))
    : realFetch(input, init)
}
