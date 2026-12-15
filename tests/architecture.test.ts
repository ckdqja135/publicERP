// 의존 방향 규칙: gallery → templates → ui-kit.
// - ui-kit은 업무 도메인(templates)이나 갤러리를 모른다.
// - 각 템플릿은 자기 폴더와 ui-kit만 import한다 (다른 템플릿·갤러리 X).
// - 템플릿·ui-kit은 브라우저 저장소나 갤러리 라우팅에 직접 의존하지 않는다.
// - 갤러리에 안내한 '가져갈 파일' 목록은 실제 import 결과와 같다.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { collectExampleClosure, packageName, readSpecifiers, repoRoot, resolveRelative } from '../scripts/import-graph.mjs'
import manifest from '../src/gallery/template-files.json' with { type: 'json' }

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? listFiles(path.join(dir, d.name)) : [path.join(dir, d.name)],
  )
}

const src = path.join(repoRoot, 'src')
const sourceFiles = (dir: string) =>
  listFiles(path.join(src, dir)).filter((f) => /\.(tsx?|css)$/.test(f) && !/\.test\.tsx?$/.test(f))
const rel = (f: string) => path.relative(src, f).split(path.sep).join('/')

function importsOf(file: string) {
  const specs = readSpecifiers(file)
  return {
    local: specs.filter((s) => s.startsWith('.')).map((s) => rel(resolveRelative(file, s))),
    packages: specs.filter((s) => !s.startsWith('.')).map(packageName),
  }
}

describe('의존 방향', () => {
  it('ui-kit은 ui-kit 안의 파일과 react만 import한다', () => {
    for (const file of sourceFiles('ui-kit')) {
      const { local, packages } = importsOf(file)
      for (const target of local) expect(target, rel(file)).toMatch(/^ui-kit\//)
      for (const pkg of packages) expect(pkg, rel(file)).toBe('react')
    }
  })

  it('각 템플릿은 자기 폴더와 ui-kit만 import한다', () => {
    for (const template of ['orders', 'inventory', 'purchases', 'charts', 'schedule', 'kanban']) {
      for (const file of sourceFiles(`templates/${template}`)) {
        const { local, packages } = importsOf(file)
        for (const target of local) expect(target, rel(file)).toMatch(new RegExp(`^(ui-kit/|templates/${template}/)`))
        for (const pkg of packages) expect(pkg, rel(file)).toBe('react')
      }
    }
  })

  it('템플릿과 ui-kit은 localStorage·주소(location)·갤러리 라우터를 직접 쓰지 않는다', () => {
    for (const file of [...sourceFiles('ui-kit'), ...sourceFiles('templates')]) {
      const code = readFileSync(file, 'utf8')
      expect(code, rel(file)).not.toMatch(/localStorage|sessionStorage|window\.location|location\.hash|history\.(push|replace)State/)
    }
  })
})

describe('가져갈 파일 안내', () => {
  for (const [id, entry] of Object.entries(manifest)) {
    it(`${id}: 갤러리에 적힌 파일 목록이 예제(${entry.example})의 실제 import와 같다`, () => {
      const closure = collectExampleClosure(entry.example)
      expect(entry.files).toEqual(closure.files)
      expect(entry.packages).toEqual(closure.packages)
    })
  }
})
