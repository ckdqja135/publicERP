import type { ReactNode } from 'react'
import { Icon } from './Icon'
import { uiText } from './locale'

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  pageSizeOptions?: number[]
  onPageSizeChange?: (pageSize: number) => void
  /** 건수 문구 뒤에 붙일 짧은 안내 (예: 표의 막대 읽는 법) */
  note?: ReactNode
}

export function pageCount(total: number, pageSize: number) {
  return Math.max(1, Math.ceil(total / pageSize))
}

/** 현재 페이지 주변 번호만 보여준다. 1 … 4 5 [6] 7 8 … 20 */
function visiblePages(page: number, count: number): (number | 'gap')[] {
  const pages = new Set([1, count, page - 2, page - 1, page, page + 1, page + 2])
  const sorted = [...pages].filter((p) => p >= 1 && p <= count).sort((a, b) => a - b)
  const result: (number | 'gap')[] = []
  sorted.forEach((p, i) => {
    const prev = sorted[i - 1]
    if (prev !== undefined && p - prev > 1) result.push('gap')
    result.push(p)
  })
  return result
}

export function Pagination({ page, pageSize, total, onPageChange, pageSizeOptions, onPageSizeChange, note }: PaginationProps) {
  const count = pageCount(total, pageSize)
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)

  return (
    <div className="erp-pagination">
      <p className="erp-pagination__summary">
        <span aria-live="polite">{uiText.pageRange(from, to, total)}</span>
        {note && <> · {note}</>}
      </p>
      <nav aria-label={uiText.pagination} className="erp-pagination__nav">
        <button
          type="button"
          className="erp-pagination__btn"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label={uiText.previousPage}
        >
          <Icon name="chevronLeft" />
        </button>
        {visiblePages(page, count).map((p, i) =>
          p === 'gap' ? (
            <span key={`gap-${i}`} className="erp-pagination__gap" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              className="erp-pagination__btn"
              aria-current={p === page ? 'page' : undefined}
              aria-label={uiText.pageLabel(p)}
              onClick={() => onPageChange(p)}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          className="erp-pagination__btn"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= count}
          aria-label={uiText.nextPage}
        >
          <Icon name="chevronRight" />
        </button>
      </nav>
      {pageSizeOptions && onPageSizeChange && (
        <label className="erp-pagination__size">
          <span>{uiText.pageSize}</span>
          <select className="erp-select erp-select--sm" value={pageSize} onChange={(e) => onPageSizeChange(Number(e.target.value))}>
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}
