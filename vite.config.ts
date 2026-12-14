import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  // 정적 호스팅의 하위 경로에서도 열리도록 상대 경로로 빌드한다 (라우팅은 해시 방식).
  base: './',
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'tests/**/*.test.ts'],
    environment: 'node',
  },
})
