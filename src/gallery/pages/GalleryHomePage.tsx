import { LinkButton } from '../../ui-kit/Button'
import { Icon } from '../../ui-kit/Icon'
import { PageHeader } from '../../ui-kit/PageHeader'
import { templates } from '../catalog'
import type { DemoData } from '../demoStore'
import { paths } from '../router'
import { TemplatePreview } from '../TemplatePreview'

const demoHref = { orders: paths.orders(), inventory: paths.inventory(), purchases: paths.purchases() }

export function GalleryHomePage({ data }: { data: DemoData }) {
  return (
    <div className="erp-page">
      <PageHeader
        title="템플릿 갤러리"
        description="직접 써보고, 필요한 화면만 가져가는 React ERP 템플릿. 백엔드 없이 목업 데이터로 동작합니다."
      />

      <ol className="gal-steps" aria-label="사용 방법">
        <li>
          <span className="gal-steps__no">1</span>
          <span>
            <strong>찾기</strong> 필요한 업무 화면을 고릅니다.
          </span>
        </li>
        <li>
          <span className="gal-steps__no">2</span>
          <span>
            <strong>체험하기</strong> ‘데모 열기’에서 필터·등록·수정을 직접 해 봅니다.
          </span>
        </li>
        <li>
          <span className="gal-steps__no">3</span>
          <span>
            <strong>가져가기</strong> ‘코드 가져가기’의 파일만 내 React 프로젝트로 복사합니다.
          </span>
        </li>
      </ol>

      <ul className="gal-cards">
        {templates.map((t) => (
          <li key={t.id} className="gal-card">
            <TemplatePreview id={t.id} data={data} />
            <div className="gal-card__body">
              <h2 className="gal-card__title">
                <Icon name={t.icon} size={18} />
                <a href={paths.template(t.id)}>{t.name}</a>
              </h2>
              <p className="gal-card__summary">{t.summary}</p>
              <div>
                <h3 className="gal-card__label">포함된 화면</h3>
                <ul className="gal-chips">
                  {t.screens.map((s) => (
                    <li key={s.name}>{s.name}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="gal-card__label">주요 동작</h3>
                <ul className="gal-bullets">
                  {t.actions.slice(0, 3).map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="gal-card__footer">
              <LinkButton href={demoHref[t.id]} variant="primary" icon="arrowRight">
                데모 열기
              </LinkButton>
              <LinkButton href={paths.template(t.id, 'code')} icon="code">
                코드 가져가기
              </LinkButton>
              <a className="gal-card__more" href={paths.template(t.id)}>
                자세히<span className="erp-visually-hidden"> — {t.name} 템플릿 소개</span>
              </a>
            </div>
          </li>
        ))}
      </ul>

      <p className="gal-footnote">
        React + TypeScript · 가져갈 때 필요한 패키지는 react, react-dom뿐 · 서버·로그인·외부 연동 없음 · 데모 데이터는 이
        브라우저에만 저장됩니다.
      </p>
    </div>
  )
}
