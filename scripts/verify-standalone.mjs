// 갤러리 없이 템플릿만 가져갔을 때 동작하는지 확인한다.
//
// 템플릿마다 .tmp/standalone/<id>/ 에 빈 React 프로젝트를 만들고,
// src/gallery/template-files.json에 적힌 파일만 src/erp/ 아래로 복사한 뒤
//   1) TypeScript 타입 검사  2) Vite 브라우저 빌드  3) 서버 렌더링으로 예제 화면의 문구 확인
// 을 차례로 한다. 마지막으로 README의 '주문 목록만 쓰기' 예제가 실제 예제 파일과 같은지 확인한다.
//
// 실행: npm run verify:standalone
import react from '@vitejs/plugin-react'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { build } from 'vite'
import { collectExampleClosure, repoRoot } from './import-graph.mjs'

/** @typedef {{ example: string, files: string[], packages: string[], expectText: string[] }} ManifestEntry */
/** @type {Record<string, ManifestEntry>} */
const manifest = JSON.parse(readFileSync(path.join(repoRoot, 'src/gallery/template-files.json'), 'utf8'))
const workRoot = path.join(repoRoot, '.tmp', 'standalone')
rmSync(workRoot, { recursive: true, force: true })

// 일반적인 Vite + React + TS 프로젝트의 설정 (create-vite 템플릿 기준)
const tsconfig = {
  compilerOptions: {
    target: 'es2023',
    lib: ['ES2023', 'DOM', 'DOM.Iterable'],
    module: 'esnext',
    types: ['vite/client'],
    skipLibCheck: true,
    moduleResolution: 'bundler',
    verbatimModuleSyntax: true,
    moduleDetection: 'force',
    noEmit: true,
    jsx: 'react-jsx',
    strict: true,
    noUnusedLocals: true,
    noUnusedParameters: true,
    erasableSyntaxOnly: true,
    noFallthroughCasesInSwitch: true,
  },
  include: ['src'],
}

const mainTsx = `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
`
const indexHtml = `<!doctype html>
<html lang="ko">
  <head><meta charset="UTF-8" /><title>standalone</title></head>
  <body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>
</html>
`

let failed = false
/**
 * @param {boolean} condition
 * @param {string} message
 */
function check(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`)
  } else {
    console.error(`  ✗ ${message}`)
    failed = true
  }
}

for (const [id, entry] of Object.entries(manifest)) {
  console.log(`\n[${id}] ${entry.example}`)
  const dir = path.join(workRoot, id)

  // 매니페스트가 실제 import 결과와 같은지 (다르면 갤러리·README 안내가 틀린 것)
  const closure = collectExampleClosure(entry.example)
  check(JSON.stringify(closure.files) === JSON.stringify(entry.files), `가져갈 파일 목록 ${entry.files.length}개가 실제 import와 일치`)

  for (const file of entry.files) {
    const dest = path.join(dir, 'src', 'erp', file.replace(/^src\//, ''))
    mkdirSync(path.dirname(dest), { recursive: true })
    cpSync(path.join(repoRoot, file), dest)
  }
  cpSync(path.join(repoRoot, entry.example), path.join(dir, 'src', 'App.tsx'))
  writeFileSync(path.join(dir, 'src', 'main.tsx'), mainTsx)
  writeFileSync(path.join(dir, 'index.html'), indexHtml)
  writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify(tsconfig, null, 2))
  symlinkSync(path.join(repoRoot, 'node_modules'), path.join(dir, 'node_modules'), 'dir')

  try {
    execFileSync(path.join(repoRoot, 'node_modules', '.bin', 'tsc'), ['-p', path.join(dir, 'tsconfig.json')], { stdio: 'pipe' })
    check(true, '타입 검사 통과 (갤러리 파일 없이)')
  } catch (error) {
    check(false, `타입 검사 실패\n${String(/** @type {any} */ (error).stdout ?? error)}`)
    continue
  }

  await build({ root: dir, configFile: false, logLevel: 'error', plugins: [react()], build: { outDir: 'dist', emptyOutDir: true } })
  check(true, 'Vite 브라우저 빌드 성공')

  await build({
    root: dir,
    configFile: false,
    logLevel: 'error',
    plugins: [react()],
    build: { ssr: 'src/App.tsx', outDir: 'dist-ssr', emptyOutDir: true },
  })
  const ssrFile = readdirSync(path.join(dir, 'dist-ssr')).find((f) => f.endsWith('.js'))
  const mod = await import(pathToFileURL(path.join(dir, 'dist-ssr', /** @type {string} */ (ssrFile))).href)
  const html = renderToString(createElement(mod.default))
  for (const text of entry.expectText) check(html.includes(text), `렌더링 결과에 '${text}' 포함`)
}

console.log('\n[README]')
const readme = readFileSync(path.join(repoRoot, 'README.md'), 'utf8')
const ordersExample = readFileSync(path.join(repoRoot, /** @type {ManifestEntry} */ (manifest.orders).example), 'utf8').trim()
check(readme.includes(ordersExample), "README의 '주문 목록만 쓰기' 예제가 examples/orders-list/App.tsx와 같음")
// README의 <!-- files:id --> … <!-- /files:id --> 사이에 적힌 src/erp/… 경로가 실제 가져갈 파일 목록과 정확히 같은지
for (const [id, entry] of Object.entries(manifest)) {
  const block = readme.match(new RegExp(`<!-- files:${id} -->([\\s\\S]*?)<!-- /files:${id} -->`))?.[1] ?? ''
  const listed = [...new Set([...block.matchAll(/src\/erp\/([\w./-]+)/g)].map((m) => `src/${m[1]}`))].sort()
  const expected = [...entry.files].sort()
  const missing = expected.filter((f) => !listed.includes(f))
  const extra = listed.filter((f) => !expected.includes(f))
  const detail = [missing.length ? `빠짐: ${missing.join(', ')}` : '', extra.length ? `남음: ${extra.join(', ')}` : ''].filter(Boolean).join(' / ')
  check(missing.length === 0 && extra.length === 0, `README의 ${id} 복사할 파일 목록 ${expected.length}개가 실제와 같음${detail ? ` (${detail})` : ''}`)
}

if (failed) {
  console.error('\n독립 실행 검증 실패')
  process.exit(1)
}
console.log('\n독립 실행 검증 통과')
