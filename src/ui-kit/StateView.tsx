import type { ReactNode } from 'react'
import { Button } from './Button'
import { Icon, type IconName } from './Icon'
import { uiText } from './locale'

/**
 * 목록 화면의 상태.
 * - loading: 데이터를 기다리는 중
 * - error: 불러오기 실패
 * - empty: 원본 데이터가 한 건도 없음
 * - no-results: 데이터는 있지만 검색·필터 결과가 없음
 * - ready: 보여줄 행이 있음
 */
export type CollectionState = 'loading' | 'error' | 'empty' | 'no-results' | 'ready'

export function getCollectionState(input: {
  loading?: boolean
  error?: string | null
  totalCount: number
  visibleCount: number
}): CollectionState {
  if (input.loading) return 'loading'
  if (input.error) return 'error'
  if (input.totalCount === 0) return 'empty'
  if (input.visibleCount === 0) return 'no-results'
  return 'ready'
}

interface StateViewProps {
  kind: Exclude<CollectionState, 'ready'> | 'not-found'
  title?: string
  description?: ReactNode
  /** 오류일 때 '다시 시도' */
  onRetry?: () => void
  /** 검색 결과 없음일 때 '필터 초기화' */
  onResetFilters?: () => void
  /** 데이터 없음일 때 첫 등록 버튼 등 */
  action?: ReactNode
}

const defaults: Record<StateViewProps['kind'], { icon: IconName | null; title: string; description?: string }> = {
  loading: { icon: null, title: uiText.loadingTitle, description: uiText.loadingDescription },
  error: { icon: 'error', title: uiText.errorTitle, description: uiText.errorDescription },
  empty: { icon: 'database', title: uiText.emptyTitle },
  'no-results': { icon: 'search', title: uiText.noResultsTitle, description: uiText.noResultsDescription },
  'not-found': { icon: 'search', title: uiText.notFoundTitle },
}

export function StateView({ kind, title, description, onRetry, onResetFilters, action }: StateViewProps) {
  const d = defaults[kind]
  return (
    <div
      className={`erp-state erp-state--${kind}`}
      role={kind === 'error' ? 'alert' : 'status'}
      aria-busy={kind === 'loading' || undefined}
    >
      {d.icon ? <Icon name={d.icon} size={28} className="erp-state__icon" /> : <span className="erp-spinner" aria-hidden="true" />}
      <p className="erp-state__title">{title ?? d.title}</p>
      {(description ?? d.description) && <p className="erp-state__description">{description ?? d.description}</p>}
      <div className="erp-state__actions">
        {kind === 'error' && onRetry && (
          <Button icon="refresh" onClick={onRetry}>
            {uiText.retry}
          </Button>
        )}
        {kind === 'no-results' && onResetFilters && <Button onClick={onResetFilters}>{uiText.resetFilters}</Button>}
        {action}
      </div>
    </div>
  )
}
