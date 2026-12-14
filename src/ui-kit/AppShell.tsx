import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Icon, type IconName } from './Icon'
import { uiText } from './locale'

export interface NavItem {
  label: string
  href: string
  icon?: IconName
  current?: boolean
  /** 메뉴 옆 건수. text는 화면 표시, srLabel은 스크린리더용 설명 (예: '승인 대기 3건') */
  badge?: { text: string; srLabel: string; tone?: 'default' | 'warning' }
}

export interface NavSection {
  title?: string
  items: NavItem[]
}

export interface BreadcrumbItem {
  label: string
  href?: string
}

interface AppShellProps {
  brand: ReactNode
  navLabel: string
  sections: NavSection[]
  breadcrumb: BreadcrumbItem[]
  /** 상단 오른쪽 영역 (전역 액션) */
  topbarActions?: ReactNode
  sidebarFooter?: ReactNode
  /** 화면 전환 시 포커스를 옮기는 등 본문 요소가 필요할 때 */
  mainRef?: RefObject<HTMLElement | null>
  children: ReactNode
}

/**
 * 업무 화면 공통 레이아웃: 왼쪽 탐색 메뉴, 상단 경로·전역 액션, 본문.
 * 링크는 평범한 <a href>이므로 어떤 라우터와도 함께 쓸 수 있다.
 */
export function AppShell({
  brand,
  navLabel,
  sections,
  breadcrumb,
  topbarActions,
  sidebarFooter,
  mainRef,
  children,
}: AppShellProps) {
  const [navOpen, setNavOpen] = useState(false)
  const localMainRef = useRef<HTMLElement>(null)
  const targetMainRef = mainRef ?? localMainRef

  useEffect(() => {
    if (!navOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNavOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navOpen])

  return (
    <div className={navOpen ? 'erp-shell erp-shell--nav-open' : 'erp-shell'}>
      <SkipLink targetRef={targetMainRef} />
      <aside className="erp-sidebar" id="erp-sidebar">
        <div className="erp-sidebar__brand">{brand}</div>
        <nav aria-label={navLabel} className="erp-sidebar__nav" onClick={() => setNavOpen(false)}>
          {sections.map((section, i) => (
            <div key={section.title ?? i} className="erp-sidebar__section">
              {section.title && <p className="erp-sidebar__section-title">{section.title}</p>}
              <ul>
                {section.items.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="erp-sidebar__link"
                      aria-current={item.current ? 'page' : undefined}
                    >
                      {item.icon && <Icon name={item.icon} />}
                      <span className="erp-sidebar__label">{item.label}</span>
                      {item.badge && (
                        <span className={`erp-sidebar__badge erp-sidebar__badge--${item.badge.tone ?? 'default'}`}>
                          <span aria-hidden="true">{item.badge.text}</span>
                          <span className="erp-visually-hidden">{item.badge.srLabel}</span>
                        </span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        {sidebarFooter && <div className="erp-sidebar__footer">{sidebarFooter}</div>}
      </aside>
      {navOpen && <div className="erp-shell__scrim" onClick={() => setNavOpen(false)} aria-hidden="true" />}
      <div className="erp-shell__body">
        <header className="erp-topbar">
          <button
            type="button"
            className="erp-topbar__menu"
            aria-expanded={navOpen}
            aria-controls="erp-sidebar"
            onClick={() => setNavOpen((v) => !v)}
          >
            <Icon name={navOpen ? 'x' : 'menu'} size={18} />
            <span className="erp-visually-hidden">{navOpen ? uiText.closeMenu : uiText.openMenu}</span>
          </button>
          <Breadcrumb items={breadcrumb} />
          {topbarActions && <div className="erp-topbar__actions">{topbarActions}</div>}
        </header>
        <main id="erp-main" ref={targetMainRef} tabIndex={-1} className="erp-main">
          {children}
        </main>
      </div>
    </div>
  )
}

/** 첫 Tab에 나타나는 '본문으로 건너뛰기' 링크. AppShell을 쓰지 않는 화면도 본문 요소(id="erp-main")와 함께 쓴다. */
export function SkipLink({ targetRef }: { targetRef: RefObject<HTMLElement | null> }) {
  return (
    <a
      className="erp-skip-link"
      href="#erp-main"
      onClick={(e) => {
        // 해시를 라우팅에 쓰는 앱에서도 동작하도록 주소를 바꾸지 않고 포커스만 옮긴다.
        e.preventDefault()
        targetRef.current?.focus()
      }}
    >
      {uiText.skipToContent}
    </a>
  )
}

export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label={uiText.breadcrumb} className="erp-breadcrumb">
      <ol>
        {items.map((item, i) => {
          const last = i === items.length - 1
          return (
            <li key={`${item.label}-${i}`}>
              {item.href && !last ? (
                <a href={item.href}>{item.label}</a>
              ) : (
                <span aria-current={last ? 'page' : undefined}>{item.label}</span>
              )}
              {!last && <Icon name="chevronRight" size={14} className="erp-breadcrumb__sep" />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
