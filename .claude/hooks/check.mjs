// 코드가 바뀐 턴은 pnpm check를 통과해야 끝난다.
//   start   UserPromptSubmit: 턴을 시작할 때의 코드 지문을 적어 둔다
//   stop    Stop: 지문이 달라졌으면 확인하고, 실패하면 끝내지 못하게 한다
//   passed  pnpm check의 마지막 단계: 통과한 지문을 적어 두어 같은 코드로 또 돌지 않게 한다
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { text } from 'node:stream/consumers'
import { isCode, startTurn, whatToDo } from './check-state.mjs'

const root = path.resolve(import.meta.dirname, '../..')
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' })
const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : null)

function fingerprint() {
  const hash = createHash('sha256')
  const files = git('ls-files', '-co', '--exclude-standard', '-z').split('\0').filter(Boolean)
  for (const file of [...new Set(files)].filter(isCode).sort()) {
    const full = path.join(root, file)
    if (existsSync(full)) hash.update(`${file}\0`).update(readFileSync(full)).update('\0')
  }
  return hash.digest('hex')
}

const passedFile = path.resolve(root, git('rev-parse', '--git-path', 'f-chord-check-passed').trim())

if (process.argv[2] === 'passed') {
  writeFileSync(passedFile, fingerprint())
  process.exit()
}

const input = JSON.parse(await text(process.stdin))
const turnFile = path.join(tmpdir(), `f-chord-turn-${input.session_id}.json`)
const turn = JSON.parse(read(turnFile) ?? 'null')
const save = (value) => writeFileSync(turnFile, JSON.stringify(value))
const now = fingerprint()

if (process.argv[2] === 'start') {
  save(startTurn(turn, now))
  process.exit()
}

const todo = whatToDo(turn, now, read(passedFile), input.stop_hook_active)
const close = () => turn && save({ ...turn, open: false })

if (todo === 'skip') {
  close()
} else if (todo === 'give-up') {
  close()
  console.log(JSON.stringify({ systemMessage: 'pnpm check가 실패한 채로 끝났습니다.' }))
} else {
  const { status, stdout, stderr } = spawnSync('pnpm check', {
    cwd: root,
    shell: true,
    encoding: 'utf8',
    timeout: 170_000,
    env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0' },
  })
  if (status === 0) {
    close()
  } else {
    save({ ...(turn ?? startTurn(null, '')), failed: now, tries: (turn?.tries ?? 0) + 1 })
    const reason = `pnpm check가 실패했습니다. 고친 뒤 끝내세요.\n\n${important(stdout + stderr)}`
    console.log(JSON.stringify({ decision: 'block', reason }))
  }
}

/** 통과한 단계와 빈 줄을 빼고 뒤쪽만 남긴다. */
function important(output) {
  const noise =
    /^\s*$|: Done$|All matched files|✓|Checking formatting|^\$ |RUN  v|Start at|Duration/
  const lines = output.split(/\r?\n/).filter((line) => !noise.test(line))
  return lines.slice(-40).join('\n').slice(-4000)
}
