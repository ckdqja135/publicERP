import { LinkButton } from '../../ui-kit/Button'
import { Icon } from '../../ui-kit/Icon'
import { Notice } from '../../ui-kit/Notice'
import { Panel } from '../../ui-kit/Panel'
import { PageHeader } from '../../ui-kit/PageHeader'
import { getTemplate, type TemplateInfo } from '../catalog'
import { CodeBlock } from '../CodeBlock'
import type { DemoData } from '../demoStore'
import { paths, type TemplateId } from '../router'
import { TemplatePreview } from '../TemplatePreview'

const demoHref: Record<TemplateId, string> = {
  orders: paths.orders(),
  inventory: paths.inventory(),
  purchases: paths.purchases(),
  charts: paths.reports(),
  schedule: paths.schedule(),
  kanban: paths.board(),
}

/** 저장소 경로 → 가져간 프로젝트 안의 경로 (예제는 src/erp/ 아래에 둔다고 가정) */
const toUserPath = (file: string) => file.replace(/^src\//, 'src/erp/')

export function TemplateDetailPage({ id, tab, data }: { id: TemplateId; tab: 'overview' | 'code'; data: DemoData }) {
  const t = getTemplate(id)
  return (
    <div className="erp-page">
      <PageHeader
        title={`${t.name} 템플릿`}
        description={t.summary}
        actions={
          <LinkButton href={demoHref[id]} variant="primary" icon="arrowRight">
            데모 열기
          </LinkButton>
        }
      />
      <nav className="gal-tabs" aria-label="템플릿 안내">
        <a href={paths.template(id)} aria-current={tab === 'overview' ? 'page' : undefined}>
          <Icon name="grid" /> 개요·미리보기
        </a>
        <a href={paths.template(id, 'code')} aria-current={tab === 'code' ? 'page' : undefined}>
          <Icon name="code" /> 코드 가져가기
        </a>
      </nav>
      {tab === 'overview' ? <Overview t={t} data={data} /> : <CodeGuide t={t} />}
    </div>
  )
}

function Overview({ t, data }: { t: TemplateInfo; data: DemoData }) {
  return (
    <div className="erp-split gal-overview">
      <div className="erp-stack">
        <Panel title="어떤 업무에 쓰나요">
          <p className="gal-text">{t.useCase}</p>
          <p className="gal-text gal-text--muted">
            <strong>화면 설계 포인트</strong> — {t.designFocus}
          </p>
        </Panel>
        <Panel title="포함된 화면">
          <dl className="gal-defs">
            {t.screens.map((s) => (
              <div key={s.name}>
                <dt>{s.name}</dt>
                <dd>{s.description}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel title="주요 동작">
          <ul className="gal-bullets">
            {t.actions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </Panel>
        {t.caution && <Notice tone="info">{t.caution}</Notice>}
      </div>
      <Panel
        title="미리보기"
        actions={
          <LinkButton href={demoHref[t.id]} size="sm" variant="primary">
            데모 열기
          </LinkButton>
        }
      >
        <TemplatePreview id={t.id} data={data} height={360} />
        <p className="gal-text gal-text--muted gal-preview-caption">
          실제 템플릿 컴포넌트를 축소해 그린 화면입니다. 조작은 ‘데모 열기’에서 할 수 있습니다.
        </p>
      </Panel>
    </div>
  )
}

function CodeGuide({ t }: { t: TemplateInfo }) {
  const templateFiles = t.files.filter((f) => f.startsWith('src/templates/'))
  const kitFiles = t.files.filter((f) => f.startsWith('src/ui-kit/'))
  const styleImports = t.files.filter((f) => f.endsWith('.css') && !f.endsWith('tokens.css'))

  return (
    <div className="erp-stack gal-guide">
      <Notice tone="info" title="다운로드 버튼은 없습니다">
        아래 목록의 파일을 이 저장소에서 내 프로젝트로 복사하세요. 경로 구조(ui-kit과 templates가 형제 폴더)만 유지하면
        어디에 두어도 됩니다. 이 안내의 파일 목록은 테스트와 독립 빌드 검증(npm run verify:standalone)으로 확인합니다.
        코드는 MIT 라이선스이므로 저장소의 LICENSE 파일도 복사한 폴더(예: src/erp/)에 함께 두세요.
      </Notice>

      <Panel title="1. 복사할 파일">
        <div className="gal-files">
          <FileGroup title={`템플릿 파일 ${templateFiles.length}개`} files={templateFiles} />
          <FileGroup title={`공통 컴포넌트(ui-kit) ${kitFiles.length}개`} files={kitFiles} />
        </div>
        <p className="gal-text gal-text--muted">{t.example.note}</p>
      </Panel>

      <div className="gal-guide__row">
        <Panel title="2. 의존성">
          <ul className="gal-bullets">
            <li>
              <code>react</code>, <code>react-dom</code> — 추가로 설치할 npm 패키지는 없습니다.
            </li>
            <li>
              이 저장소의 <code>package.json</code>에 적힌 React 버전에서 확인했습니다. 그보다 낮은 버전은 확인하지
              않았습니다.
            </li>
            <li>CSS 파일을 import하므로 Vite 같은 번들러가 필요합니다.</li>
          </ul>
        </Panel>
        <Panel title="3. 스타일 적용">
          <p className="gal-text">앱에서 한 번만 import합니다. ui-kit.css가 디자인 토큰(tokens.css)을 함께 불러옵니다.</p>
          <pre className="gal-inline-code">
            <code>{styleImports.map((f) => `import './${toUserPath(f).replace(/^src\//, '')}'`).join('\n')}</code>
          </pre>
          <p className="gal-text gal-text--muted">모든 클래스와 CSS 변수에 erp- 접두어가 붙어 있어 기존 스타일과 섞이지 않습니다.</p>
        </Panel>
      </div>

      <Panel title={`4. 최소 사용 예제 — ${t.example.title}`}>
        <CodeBlock code={t.example.code} label={`src/App.tsx (원본: ${t.example.path})`} />
      </Panel>

      <Panel title="5. 내 데이터·API로 바꾸는 지점">
        <p className="gal-text">
          화면은 데이터를 props로 받고, 바뀐 내용은 콜백으로 알립니다. 콜백에서 서버를 호출하고 Promise를 돌려주면 화면이 처리 중
          표시와 오류 표시를 맡습니다. 목업 데이터와 저장은 화면 밖에 있으므로 그대로 두거나 빼면 됩니다.
        </p>
        {t.components.map((c) => (
          <div key={c.name} className="gal-props">
            <h3 className="gal-props__title">
              <code>{c.name}</code> <span className="erp-muted">{c.file}</span>
            </h3>
            <div className="erp-table-wrap">
              <table className="erp-table erp-table--compact gal-props__table">
                <caption className="erp-visually-hidden">{c.name} props</caption>
                <thead>
                  <tr>
                    <th scope="col">prop</th>
                    <th scope="col">타입</th>
                    <th scope="col">설명</th>
                  </tr>
                </thead>
                <tbody>
                  {c.props.map((p) => (
                    <tr key={p.name}>
                      <th scope="row">
                        <code>{p.name}</code>
                      </th>
                      <td>
                        <code className="gal-type">{p.type}</code>
                      </td>
                      <td className="gal-props__desc">{p.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
        <h3 className="gal-props__title">화면 밖에서도 쓰는 규칙 함수</h3>
        <dl className="gal-defs">
          {t.rules.map((r) => (
            <div key={r.name}>
              <dt>
                <code>{r.name}</code>
              </dt>
              <dd>{r.description}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel title="6. 회사 규칙에 맞게 고칠 곳">
        <ul className="gal-bullets">
          {t.customize.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </Panel>
    </div>
  )
}

function FileGroup({ title, files }: { title: string; files: string[] }) {
  return (
    <div className="gal-files__group">
      <h3 className="gal-files__title">{title}</h3>
      <table className="gal-files__table">
        <caption className="erp-visually-hidden">{title}: 저장소 경로와 내 프로젝트 경로</caption>
        <thead>
          <tr>
            <th scope="col">이 저장소</th>
            <th scope="col">내 프로젝트 (예)</th>
          </tr>
        </thead>
        <tbody>
          {files.map((f) => (
            <tr key={f}>
              <td>
                <code>{f}</code>
              </td>
              <td>
                <code>{toUserPath(f)}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
