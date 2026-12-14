import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: ReactNode
  /** 제목 옆에 붙는 짧은 정보 (상태 배지, 문서 번호 등) */
  meta?: ReactNode
  description?: ReactNode
  /** 화면의 주요 액션. 항상 제목 오른쪽 같은 자리에 놓인다. */
  actions?: ReactNode
}

/** 모든 업무 화면 상단의 제목·주요 액션 영역. 화면이 바뀌어도 위치가 같도록 공통으로 쓴다. */
export function PageHeader({ title, meta, description, actions }: PageHeaderProps) {
  return (
    <header className="erp-page-header">
      <div className="erp-page-header__text">
        <div className="erp-page-header__title-row">
          <h1 className="erp-page-header__title">{title}</h1>
          {meta}
        </div>
        {description && <p className="erp-page-header__description">{description}</p>}
      </div>
      {actions && <div className="erp-page-header__actions">{actions}</div>}
    </header>
  )
}
