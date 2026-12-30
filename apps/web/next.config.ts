import type { NextConfig } from 'next'

// 브라우저 테스트는 .next와 섞이지 않게 다른 폴더에 빌드한다. playwright.config.ts에서만 정한다.
const e2eDir = process.env.E2E_DIST_DIR

const config: NextConfig = {
  // packages/core는 빌드하지 않은 TypeScript 그대로 가져온다.
  transpilePackages: ['@f-chord/core'],
  ...(e2eDir && { distDir: e2eDir, typescript: { tsconfigPath: 'tsconfig.e2e.json' } }),
}

export default config
