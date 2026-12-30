import type { NextConfig } from 'next'

const config: NextConfig = {
  // packages/core는 빌드하지 않은 TypeScript 그대로 가져온다.
  transpilePackages: ['@f-chord/core'],
}

export default config
