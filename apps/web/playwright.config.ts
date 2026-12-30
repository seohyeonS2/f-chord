import { defineConfig, devices } from '@playwright/test'
import type { State } from './e2e/state'

const phones = [390, 360]

// 배포할 때처럼 빌드해서 띄운다. 키가 없는 상태와 언급 수를 받은 상태를 따로 만든다.
const servers = [
  { state: 'no-key', name: '키 없음', port: 3201, env: { GENRANK_API_KEY: '' } },
  {
    state: 'mentions',
    name: '언급 수 있음',
    port: 3202,
    env: {
      GENRANK_API_KEY: 'e2e',
      NODE_OPTIONS: `--import ${new URL('./e2e/fake-genrank.mjs', import.meta.url)}`,
    },
  },
] as const

export default defineConfig<{ state: State }>({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 30_000,
  reporter: 'list',
  use: { trace: 'retain-on-failure' },
  projects: servers.flatMap(({ state, name, port }) =>
    phones.map((width) => ({
      name: `${name} ${width}px`,
      use: {
        ...devices['Pixel 7'],
        viewport: { width, height: 800 },
        baseURL: `http://localhost:${port}`,
        state,
      },
    })),
  ),
  webServer: servers.map(({ state, port, env }) => ({
    command: `pnpm exec next build && pnpm exec next start -p ${port}`,
    url: `http://localhost:${port}`,
    timeout: 120_000,
    env: { ...env, E2E_DIST_DIR: `.next-e2e/${state}` },
  })),
})
