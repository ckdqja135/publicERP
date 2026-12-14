import { useState, type ReactNode, type RefObject } from 'react'
import { SkipLink, type NavItem } from '../ui-kit/AppShell'
import { Icon } from '../ui-kit/Icon'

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

interface TopNavLayoutProps {
  /** 상단 메뉴. 사이드바와 같은 항목·건수를 쓴다. */
  navItems: NavItem[]
  mainRef: RefObject<HTMLElement | null>
  /** home: 갤러리 첫 화면. demo: 데모 대시보드 (본문의 업무 컴포넌트도 테마 색을 따른다). */
  variant: 'home' | 'demo'
  /** 상단 메뉴 아래 줄 (데모의 위치 표시와 데모 조작) */
  bar?: ReactNode
  children: ReactNode
}

/**
 * 사이드바 대신 상단 메뉴와 다크/라이트 테마를 쓰는 화면의 틀 (갤러리 첫 화면, 데모 대시보드).
 * 두 화면 사이를 오가도 이 컴포넌트가 그대로 남아 있어 테마가 유지된다.
 */
export function TopNavLayout({ navItems, mainRef, variant, bar, children }: TopNavLayoutProps) {
  const [theme, setTheme] = useState(readTheme)
  const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark'
  const toggleLabel = nextTheme === 'light' ? '라이트 모드로 전환' : '다크 모드로 전환'

  return (
    <div className={`gal-landing gal-landing--${variant}`} data-theme={theme}>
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
      {bar && (
        <div className="gal-demobar">
          <div className="gal-demobar__inner">{bar}</div>
        </div>
      )}
      <main id="erp-main" ref={mainRef} tabIndex={-1} className="gal-landing__main">
        {children}
      </main>
    </div>
  )
}
