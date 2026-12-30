// 실제 응답과 치수 표가 어떻게 연결됐는지 보여 준다. API를 1번 부른다. 실행: pnpm match-report
import { GenrankError, fetchMentions, linkToCatalog } from '../src/index.ts'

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
        slug: entity.slug,
      }
    }),
  )
  const byName = entities.filter((entity) => linkToCatalog(entity)?.by === 'name')
  console.log(
    `slug를 옮겨 적을 기타: ${byName.map((e) => `${e.name} = ${e.slug}`).join(', ') || '없음'}`,
  )
} catch (error) {
  console.error(error instanceof GenrankError ? error.message : error)
  process.exitCode = 1
}
