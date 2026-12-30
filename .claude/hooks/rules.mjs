// 막을 명령을 고르는 규칙. 파일이나 git을 직접 건드리지 않아서 그대로 테스트할 수 있다.
// 실수를 막는 울타리지 보안 경계가 아니다. 일부러 돌아가는 길까지 다 막지는 못한다.
import path from 'node:path'

const NO_MAIN =
  'main에는 직접 푸시하지 않습니다. 작업 브랜치를 푸시하고 gh pr create로 PR을 여세요.'
const NO_FORCE = '강제 푸시는 하지 않습니다. 새 커밋을 더해서 그냥 푸시하세요.'
const NO_MERGE = 'PR은 소유자가 합칩니다. PR 링크를 알리고 거기서 멈추세요.'
const NO_KEY =
  '실제 키가 든 .env 파일은 읽거나 쓰거나 커밋하지 않습니다. 항목은 apps/web/.env.example에서 보고, 값이 필요하면 소유자에게 넣어 달라고 하세요.'
const NO_KEY_SEARCH =
  '이 검색은 .env.local의 키까지 출력할 수 있습니다. Grep 도구나 git grep을 쓰세요.'

/**
 * @param {{ tool_name: string, tool_input: Record<string, any>, cwd: string }} call
 * @param {{ root: string, branchOf: (dir: string) => string }} repo
 * @returns {string | null} 막는 이유. 괜찮으면 null
 */
export function reasonToBlock({ tool_name, tool_input, cwd }, repo) {
  if (tool_name === 'Bash' || tool_name === 'PowerShell') {
    const powershell = tool_name === 'PowerShell'
    return checkShell(tool_input.command ?? '', { ...repo, dir: cwd, powershell })
  }
  const { file_path, notebook_path, path: searchPath, glob } = tool_input
  return [file_path, notebook_path, searchPath, glob].some(isKeyFile) ? NO_KEY : null
}

/** .env, .env.local, .env*처럼 실제 키가 있을 수 있는 이름. .env.example은 아니다. */
function isKeyFile(value) {
  const name = String(value ?? '')
    .split(/[\\/]/)
    .at(-1)
  return /^\.env($|[.*?[{])/i.test(name) && name.toLowerCase() !== '.env.example'
}

// --file=.env.local, HEAD:.env.local, @.env.local 안의 이름도 본다. 띄어쓰기가 있으면 파일이 아니라 문장이다.
const mentionsKeyFile = (word) => !/\s/.test(word) && word.split(/[=:@,]/).some(isKeyFile)
const codeMentionsKeyFile = (code) => (code.match(/[\w./\\*-]*\.env[\w.*]*/g) ?? []).some(isKeyFile)

const SHELL = /^(bash|sh|zsh|dash|pwsh|powershell|cmd|eval|iex|invoke-expression)$/
const INTERPRETER = /^(node|deno|bun|tsx|python[\d.]*|py|ruby|perl)$/
const INLINE_CODE = /^(-e|-p|-pe|-c|--eval|--print)$/
const WRAPPER =
  /^(env|command|time|timeout|nohup|exec|sudo|xargs|if|then|do|else|while|!|&|\{|-\S+|[\d.]+[smh]?|\w+=.*)$/
/** 이름만 다루고 내용은 읽지 않는 명령 */
const NAME_ONLY =
  /^(ls|dir|test|\[|\[\[|stat|echo|printf|find|test-path|get-childitem|write-output)$/

function checkShell(text, context) {
  let { dir, branch } = context
  const { commands, nested } = parse(text, context.powershell)
  for (const inner of nested) {
    const reason = checkShell(inner, { ...context, dir, branch })
    if (reason) return reason
  }

  const pipesNames = commands.some(({ words }) => words.some((w) => w === 'xargs' || w === '-exec'))
  for (const { words, redirects, heredoc } of commands) {
    if (redirects.some(mentionsKeyFile)) return NO_KEY
    const start = words.findIndex((word) => !WRAPPER.test(word))
    if (start < 0) continue
    const name = path.win32
      .basename(words[start])
      .toLowerCase()
      .replace(/\.(exe|cmd)$/, '')
    const args = words.slice(start + 1)

    if (name === 'cd' || name === 'set-location') {
      dir = path.resolve(dir, args.at(-1) ?? '.')
      branch = undefined
    } else if (SHELL.test(name)) {
      for (const code of [...args.filter((arg) => /\s/.test(arg)), heredoc]) {
        const reason = checkShell(code, { ...context, dir, branch })
        if (reason) return reason
      }
    } else if (INTERPRETER.test(name)) {
      // node --env-file=.env.local script.ts처럼 프로그램이 스스로 읽는 것은 괜찮다.
      const code = args.some((arg) => INLINE_CODE.test(arg)) || heredoc
      if (code && codeMentionsKeyFile([...args, heredoc].join('\n'))) return NO_KEY
      continue
    } else if (name === 'gh') {
      if (isMerge(args)) return NO_MERGE
    } else if (name === 'git') {
      const git = parseGit(args, dir)
      const current = () => (git.dir === dir && branch) || context.branchOf(git.dir)
      if (git.command === 'push') {
        const reason = checkPush(git.args, current)
        if (reason) return reason
      }
      if (git.command === 'switch' || git.command === 'checkout') {
        const target = git.args.filter((arg) => !arg.startsWith('-'))[0]
        if (target && !git.args.includes('--')) branch = target
      }
      const forced = git.args.some((arg) => /^(--force|-\w*f\w*)$/.test(arg))
      if (git.command === 'add' && forced && reachesKeyFile(git.args, git.dir, context.root)) {
        return NO_KEY
      }
      if (/^(check-ignore|ls-files|status)$/.test(git.command)) continue
      if (git.command === 'grep') {
        if (withoutPattern(git.args).some(mentionsKeyFile)) return NO_KEY
        continue
      }
    }

    if (/^(e|f)?grep$/.test(name) || name === 'rg') {
      const targets = withoutPattern(args)
      if (targets.some(mentionsKeyFile)) return NO_KEY
      const recursive = args.some((arg) =>
        /^(-[a-z]*r[a-z]*|--(dereference-)?recursive)$/i.test(arg),
      )
      const narrowed = args.some((arg) => /^--(include|exclude=\W*\.env)/.test(arg))
      if (name !== 'rg' && recursive && !narrowed) {
        if (reachesKeyFile(targets, dir, context.root)) return NO_KEY_SEARCH
      }
      continue
    }
    if (NAME_ONLY.test(name) && !pipesNames) continue
    if (args.some(mentionsKeyFile)) return NO_KEY
  }
  return null
}

/** 넘긴 폴더 안에 키 파일이 있을 수 있는가. 폴더를 안 넘기면 지금 폴더. */
function reachesKeyFile(args, dir, root) {
  const given = args.filter((arg) => !arg.startsWith('-'))
  return (given.length > 0 ? given : ['.']).some((target) => {
    const from = path.resolve(dir, target.replace(/\*.*$/, ''))
    const down = path.relative(from, path.join(root, 'apps/web/.env.local'))
    return !down.startsWith('..') && !path.isAbsolute(down)
  })
}

/** grep의 첫 낱말은 파일이 아니라 찾을 글자다. */
function withoutPattern(args) {
  const explicit = args.indexOf('-e')
  if (explicit >= 0) return args.toSpliced(explicit, 2)
  const first = args.findIndex((arg) => !arg.startsWith('-'))
  return first < 0 ? args : args.toSpliced(first, 1)
}

function isMerge(args) {
  const words = args.filter((arg) => !arg.startsWith('-'))
  const pr = words.indexOf('pr')
  if (pr >= 0 && words[pr + 1] === 'merge') return true
  return (
    words.includes('api') && args.some((arg) => /pulls\/[^/]+\/merge\b|mergePullRequest/.test(arg))
  )
}

function parseGit(args, dir) {
  let i = 0
  for (; args[i]?.startsWith('-'); i++) {
    if (args[i] === '-C') dir = path.resolve(dir, args[++i] ?? '.')
    else if (/^(-c|--git-dir|--work-tree)$/.test(args[i])) i++
  }
  return { command: args[i] ?? '', args: args.slice(i + 1), dir }
}

function checkPush(args, currentBranch) {
  const given = []
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '--dry-run' || arg === '-n') return null
    if (/^--(force|mirror)/.test(arg) || /^-[a-z]*f/.test(arg)) return NO_FORCE
    if (/^--(all|branches)$/.test(arg)) return NO_MAIN
    if (/^(-o|--push-option|--repo|--receive-pack|--exec)$/.test(arg)) i++
    else if (!arg.startsWith('-')) given.push(arg)
  }
  const refs = given.slice(1)
  if (refs.some((ref) => ref.startsWith('+'))) return NO_FORCE
  const targets = refs.length > 0 ? refs.map((ref) => ref.split(':').at(-1)) : ['HEAD']
  const toMain = targets.some((target) => {
    const name = target === 'HEAD' || target === '@' ? currentBranch() : target
    return name.replace(/^(refs\/)?heads\//, '') === 'main'
  })
  return toMain ? NO_MAIN : null
}

/**
 * 셸 한 줄을 명령별 낱말로 나눈다. 따옴표, 이어 쓰기, 리다이렉트, heredoc, $( )만 안다.
 * nested는 $( )나 백틱 안에서 따로 도는 명령이다.
 */
function parse(source, powershell) {
  const bodies = []
  let text = source.replace(/\r\n/g, '\n')
  if (powershell) {
    text = text.replace(/@(['"])\n[\s\S]*?\n\1@/g, "'here string'")
  } else {
    text = text.replace(
      /<<-?[ \t]*(['"]?)(\w+)\1([^\n]*)\n(?:([\s\S]*?)\n)??[ \t]*\2(?=\s|\)|$)/g,
      (_, _quote, _tag, rest, body = '') => ` <<${bodies.push(body) - 1} ${rest}`,
    )
    text = text.replace(/\\\n/g, ' ')
    // 지금 브랜치 이름을 묻는 흔한 표현은 HEAD와 같다.
    text = text.replace(/\$\(git (branch --show-current|rev-parse --abbrev-ref HEAD)\)/g, 'HEAD')
  }

  const commands = []
  const nested = []
  let command, word, quote, redirect
  const endWord = () => {
    if (word !== null) {
      if (redirect) command.redirects.push(word)
      else command.words.push(word)
      redirect = false
    }
    word = null
  }
  const endCommand = () => {
    if (command) endWord()
    if (command && command.words.length + command.redirects.length > 0) commands.push(command)
    command = { words: [], redirects: [], heredoc: '' }
    word = null
    quote = ''
    redirect = false
  }
  endCommand()

  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    const escape = powershell ? '`' : '\\'
    if (c === escape && quote !== "'") {
      word = (word ?? '') + (text[++i] ?? '')
    } else if (quote !== "'" && (text.startsWith('$(', i) || (c === '`' && !powershell))) {
      const end = c === '`' ? text.indexOf('`', i + 1) : closingParen(text, i + 2)
      const stop = end < 0 ? text.length : end
      nested.push(restore(text.slice(i + (c === '`' ? 1 : 2), stop), bodies))
      word = (word ?? '') + '$()'
      i = stop
    } else if (quote) {
      if (c === quote) quote = ''
      else word += c
    } else if (c === '"' || c === "'") {
      quote = c
      word ??= ''
    } else if (c === '#' && word === null) {
      while (i + 1 < text.length && text[i + 1] !== '\n') i++
    } else if (c === '<' && /^<<\d+ /.test(text.slice(i))) {
      const [mark, index] = text.slice(i).match(/^<<(\d+) /)
      endWord()
      command.heredoc = bodies[Number(index)]
      i += mark.length - 1
    } else if (c === '>' || c === '<') {
      if (/^\d$/.test(word ?? '')) word = null
      endWord()
      while (text[i + 1] === '>' || text[i + 1] === '<' || text[i + 1] === '&') i++
      redirect = true
    } else if (c === '&' && text[i + 1] === '>') {
      endWord()
    } else if (/[;|&()\n]/.test(c)) {
      endCommand()
    } else if (/\s/.test(c)) {
      endWord()
    } else {
      word = (word ?? '') + c
    }
  }
  endCommand()
  return { commands, nested }
}

function closingParen(text, from) {
  let depth = 1
  let quote = ''
  for (let i = from; i < text.length; i++) {
    const c = text[i]
    if (quote) {
      if (c === quote) quote = ''
    } else if (c === '"' || c === "'") quote = c
    else if (c === '(') depth++
    else if (c === ')' && --depth === 0) return i
  }
  return -1
}

/** 안쪽 명령을 다시 나눌 수 있게 빼 둔 heredoc을 되돌린다. */
const restore = (text, bodies) =>
  text.replace(/<<(\d+) ([^\n]*)/g, (_, i, rest) => `<<'E_O_F' ${rest}\n${bodies[i]}\nE_O_F`)
