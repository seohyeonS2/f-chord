// 실제 응답과 치수 표가 어떻게 연결됐는지 보여 준다. API를 1번 부른다. 실행: pnpm match-report
import { CATALOG, GenrankError, fetchMentions, linkToCatalog } from '../src/index.ts'

try {
  const { fromWeek, toWeek, entities } = await fetchMentions({
    apiKey: process.env.GENRANK_API_KEY,
  })
  console.log(`${fromWeek} ~ ${toWeek}`)
  console.table(
    entities.map((entity) => {
      const link = linkToCatalog(entity)
      return {
        이름: entity.name,
        언급: `${entity.mentions}/${entity.trials}`,
        연결: link ? `${link.entry.slug} (${link.by})` : '표에 없음',
        ID: entity.id,
      }
    }),
  )
  const missing = CATALOG.filter((entry) => entry.genrankId === null).map((entry) => entry.slug)
  console.log(`ID가 빈 기타: ${missing.join(', ') || '없음'}`)
} catch (error) {
  console.error(error instanceof GenrankError ? error.message : error)
  process.exitCode = 1
}
