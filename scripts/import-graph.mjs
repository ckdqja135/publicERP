// 소스 파일의 import를 따라가 필요한 파일 목록을 계산한다.
// 테스트(tests/architecture.test.ts)와 독립 실행 검증(scripts/verify-standalone.mjs)이 함께 쓴다.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** 예제 파일은 사용자 프로젝트 기준 경로(./erp/...)로 import한다. 저장소에서는 src/ 아래에 있다. */
export const USER_PREFIX = './erp/'

const patterns = [
  /\b(?:import|export)\s+(?:type\s+)?[^'";]*?\bfrom\s*['"]([^'"]+)['"]/g, // import x from '...', export { x } from '...'
  /^\s*import\s*['"]([^'"]+)['"]/gm, // import './x.css'
  /@import\s+['"]([^'"]+)['"]/g, // CSS @import
]

/**
 * 파일 안의 import 경로를 모두 돌려준다 (주석은 무시한다).
 * @param {string} file 절대 경로
 * @returns {string[]}
 */
export function readSpecifiers(file) {
  const source = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  /** @type {string[]} */
  const found = []
  for (const re of patterns) {
    for (const match of source.matchAll(re)) if (match[1]) found.push(match[1])
  }
  return found
}

/**
 * 상대 경로 import를 실제 파일 경로로 바꾼다.
 * @param {string} fromFile
 * @param {string} specifier
 */
export function resolveRelative(fromFile, specifier) {
  const base = path.resolve(path.dirname(fromFile), specifier)
  const candidates = [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')]
  const hit = candidates.find((c) => existsSync(c) && !c.endsWith(path.sep))
  if (!hit) throw new Error(`${path.relative(repoRoot, fromFile)}: '${specifier}'을(를) 찾을 수 없습니다.`)
  return hit
}

/**
 * 예제 파일에서 시작해 따라가야 하는 저장소 파일(src/ 아래)과 npm 패키지를 모은다.
 * @param {string} exampleFile 저장소 기준 상대 경로 (예: examples/orders-list/App.tsx)
 * @returns {{ files: string[], packages: string[] }} files는 저장소 기준 상대 경로, 정렬됨
 */
export function collectExampleClosure(exampleFile) {
  const exampleAbs = path.join(repoRoot, exampleFile)
  /** @type {Set<string>} */
  const files = new Set()
  /** @type {Set<string>} */
  const packages = new Set()
  /** @type {string[]} */
  const queue = []

  for (const spec of readSpecifiers(exampleAbs)) {
    if (spec.startsWith(USER_PREFIX)) queue.push(resolveRelative(path.join(repoRoot, 'src', 'x'), `./${spec.slice(USER_PREFIX.length)}`))
    else if (spec.startsWith('.')) throw new Error(`${exampleFile}: 예제는 ${USER_PREFIX} 아래 파일만 import해야 합니다 ('${spec}').`)
    else packages.add(packageName(spec))
  }
  while (queue.length > 0) {
    const file = /** @type {string} */ (queue.pop())
    if (files.has(file)) continue
    files.add(file)
    for (const spec of readSpecifiers(file)) {
      if (spec.startsWith('.')) queue.push(resolveRelative(file, spec))
      else packages.add(packageName(spec))
    }
  }
  return {
    files: [...files].map((f) => path.relative(repoRoot, f).split(path.sep).join('/')).sort(),
    packages: [...packages].sort(),
  }
}

/** @param {string} specifier */
export function packageName(specifier) {
  const parts = specifier.split('/')
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : /** @type {string} */ (parts[0])
}
