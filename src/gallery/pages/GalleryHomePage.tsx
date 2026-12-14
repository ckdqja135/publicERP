import { useState, type RefObject } from 'react'
import { SkipLink, type NavItem } from '../../ui-kit/AppShell'
import { LinkButton } from '../../ui-kit/Button'
import { Icon } from '../../ui-kit/Icon'
import { templates } from '../catalog'
import { paths, type TemplateId } from '../router'
import { TemplateSketch } from '../TemplateSketch'

const demoHref = { orders: paths.orders(), inventory: paths.inventory(), purchases: paths.purchases() }
const templateLabel: Record<TemplateId, string> = { orders: 'ORDERS', inventory: 'INVENTORY', purchases: 'PURCHASE' }

const steps = [
  { title: '찾기', text: '필요한 업무 화면을 고릅니다' },
  { title: '체험하기', text: '‘데모 열기’에서 필터·등록·수정을 해 봅니다' },
  { title: '가져가기', text: '필요한 파일만 내 React 프로젝트로 복사합니다' },
]

type Theme = 'dark' | 'light'
const THEME_KEY = 'modu-erp:gallery-theme'

/** 이 브라우저에서 고른 테마. 고른 적이 없으면 운영체제의 다크 모드 설정을 따른다. */
function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // 저장소를 쓸 수 없으면 운영체제 설정을 따른다.
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function saveTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // 저장하지 못해도 지금 화면의 테마는 바뀐다. 새로고침하면 운영체제 설정으로 돌아간다.
  }
}

interface GalleryHomePageProps {
  /** 상단 메뉴. 사이드바와 같은 항목·건수를 쓴다. */
  navItems: NavItem[]
  mainRef: RefObject<HTMLElement | null>
}

export function GalleryHomePage({ navItems, mainRef }: GalleryHomePageProps) {
  const [theme, setTheme] = useState(readTheme)
  const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark'
  const toggleLabel = nextTheme === 'light' ? '라이트 모드로 전환' : '다크 모드로 전환'

  return (
    <div className="gal-landing" data-theme={theme}>
      <SkipLink targetRef={mainRef} />
      <header className="gal-top">
        <div className="gal-top__inner">
          <p className="gal-top__brand">
            <span className="gal-top__mark" aria-hidden="true">
              모
            </span>
            모두의 ERP
          </p>
          <nav className="gal-top__nav" aria-label="주 메뉴">
            {navItems.map((item) => (
              <a key={item.href} href={item.href} aria-current={item.current ? 'page' : undefined}>
                {item.label}
                {item.badge && (
                  <span className={`gal-top__badge gal-top__badge--${item.badge.tone ?? 'default'}`}>
                    <span aria-hidden="true">{item.badge.text}</span>
                    <span className="erp-visually-hidden">{item.badge.srLabel}</span>
                  </span>
                )}
              </a>
            ))}
          </nav>
          <p className="gal-top__demo">DEMO · 목업 데이터</p>
          <button
            type="button"
            className="gal-top__theme"
            aria-label={toggleLabel}
            title={toggleLabel}
            onClick={() => {
              setTheme(nextTheme)
              saveTheme(nextTheme)
            }}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
          </button>
        </div>
      </header>

      <main id="erp-main" ref={mainRef} tabIndex={-1} className="gal-landing__main">
        <section className="gal-hero" aria-labelledby="gal-hero-title">
          <p className="gal-hero__eyebrow">TEMPLATE GALLERY · {templates.length}</p>
          <h1 id="gal-hero-title" className="gal-hero__title">
            직접 써보고,
            <br />
            필요한 화면만 가져가세요.
          </h1>
          <p className="gal-hero__description">React ERP 업무 화면 템플릿. 백엔드 없이 목업 데이터로 동작합니다.</p>
          <ol className="gal-steps" aria-label="사용 방법">
            {steps.map((step, i) => (
              <li key={step.title}>
                <span className="gal-steps__no" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span>
                  <strong>{step.title}</strong> {step.text}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {templates.map((t, i) => (
          <article key={t.id} className={`gal-tpl gal-tpl--${t.id}`} aria-labelledby={`gal-tpl-${t.id}`}>
            <div className="gal-tpl__text">
              <div className="gal-tpl__head">
                <p className="gal-tpl__eyebrow">
                  {String(i + 1).padStart(2, '0')} / {templateLabel[t.id]}
                </p>
                <h2 id={`gal-tpl-${t.id}`} className="gal-tpl__title">
                  {t.name}
                </h2>
                <p className="gal-tpl__summary">{t.summary}</p>
              </div>
              <div className="gal-tpl__screens">
                <h3 className="gal-tpl__label">포함된 화면</h3>
                <ul className="gal-chips">
                  {t.screens.map((s) => (
                    <li key={s.name}>{s.name}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="erp-visually-hidden">주요 동작</h3>
                <ul className="gal-dots">
                  {t.actions.slice(0, 3).map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
              <div className="gal-tpl__actions">
                <LinkButton href={demoHref[t.id]} variant="primary">
                  데모 열기
                  <Icon name="arrowRight" />
                </LinkButton>
                <LinkButton href={paths.template(t.id, 'code')} icon="code">
                  코드 가져가기
                </LinkButton>
                <a className="gal-tpl__more" href={paths.template(t.id)}>
                  자세히<span className="erp-visually-hidden"> — {t.name} 템플릿 소개</span>
                </a>
              </div>
            </div>
            <TemplateSketch id={t.id} />
          </article>
        ))}

        <footer className="gal-foot">
          <ul className="gal-foot__facts">
            <li>React + TypeScript</li>
            <li>
              가져갈 때 필요한 패키지는 <code>react</code>, <code>react-dom</code>뿐
            </li>
            <li>서버·로그인·외부 연동 없음</li>
          </ul>
          <p>데모 데이터는 이 브라우저(localStorage)에만 저장됩니다. 실제 업무 데이터 저장소가 아닙니다.</p>
        </footer>
      </main>
    </div>
  )
}
