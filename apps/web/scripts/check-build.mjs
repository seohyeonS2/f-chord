// 빌드 결과에 새면 안 되는 것이 있는지 본다: 브라우저 파일의 키 이름과 값, 모든 파일의 가짜 응답.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const files = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))

const key = process.env.GENRANK_API_KEY
const found = []
const scan = (dir, words) => {
  for (const file of files(dir)) {
    const text = readFileSync(file, 'utf8')
    for (const [label, word] of words) if (text.includes(word)) found.push(`${file}: ${label}`)
  }
}

const fake = ['가짜 응답', 'FAKE-GENRANK-RESPONSE']
const keyValue = key ? [['키 값', key]] : []
scan('.next/static', [['키 이름', 'GENRANK_API_KEY'], ['키 모양', 'grk_'], ...keyValue, fake])
scan('.next/server', [...keyValue, fake])

if (found.length > 0) {
  console.error(`빌드 결과에 있으면 안 되는 것:\n${found.join('\n')}`)
  process.exit(1)
}
console.log('빌드 결과에 키와 가짜 응답 없음')
