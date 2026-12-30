// PreToolUse: 도구를 쓰기 직전에 rules.mjs로 확인하고, 걸리면 이유를 돌려주며 막는다.
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { text } from 'node:stream/consumers'
import { reasonToBlock } from './rules.mjs'

const root = path.resolve(import.meta.dirname, '../..')
const branchOf = (dir) => {
  try {
    return execFileSync('git', ['branch', '--show-current'], {
      cwd: dir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return ''
  }
}

const reason = reasonToBlock(JSON.parse(await text(process.stdin)), { root, branchOf })
if (reason) {
  const hookSpecificOutput = {
    hookEventName: 'PreToolUse',
    permissionDecision: 'deny',
    permissionDecisionReason: reason,
  }
  console.log(JSON.stringify({ hookSpecificOutput }))
}
