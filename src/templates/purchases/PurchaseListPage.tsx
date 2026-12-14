import { useState } from 'react'
import { Button } from '../../ui-kit/Button'
import { DataTable, type Column, type SortState } from '../../ui-kit/DataTable'
import { formatCurrency, formatDate, formatDateTime, toDateKey, uiText } from '../../ui-kit/locale'
import { PageHeader } from '../../ui-kit/PageHeader'
import { Pagination } from '../../ui-kit/Pagination'
import { getCollectionState, StateView } from '../../ui-kit/StateView'
import { StatusBadge } from '../../ui-kit/StatusBadge'
import { SearchInput, SegmentedFilter, Toolbar } from '../../ui-kit/Toolbar'
import {
  defaultPurchaseListQuery,
  isDefaultPurchaseFilter,
  queryPurchases,
  type PurchaseListQuery,
  type PurchaseSortKey,
} from './query'
import type { PurchaseRequest } from './types'
import { departments, getNeededByAlert, PURCHASE_STATUSES, purchaseStatusMeta, purchaseTotal } from './workflow'

export interface PurchaseListPageProps {
  requests: PurchaseRequest[]
  onOpenRequest: (id: string) => void
  /** '구매 요청 등록' 버튼. 없으면 버튼을 숨긴다. */
  onCreate?: () => void
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  initialQuery?: Partial<PurchaseListQuery>
  onQueryChange?: (query: PurchaseListQuery) => void
  title?: string
}

const sortKeys: PurchaseSortKey[] = ['updatedAt', 'neededBy', 'total']

/** 필요일이 가까운 처리 중 요청에 붙는 'D-3' · '2일 지남' 표시 */
function NeededByTag({ request, today }: { request: PurchaseRequest; today: string }) {
  const alert = getNeededByAlert(request, today)
  if (!alert) return null
  return <span className={`pur-due pur-due--${alert.tone}`}>{alert.label}</span>
}

export function PurchaseListPage({
  requests,
  onOpenRequest,
  onCreate,
  loading,
  error,
  onRetry,
  initialQuery,
  onQueryChange,
  title = '구매 요청',
}: PurchaseListPageProps) {
  const [query, setQuery] = useState<PurchaseListQuery>(() => ({ ...defaultPurchaseListQuery, ...initialQuery }))
  // 필요일 표시의 기준일. 렌더링마다 시각을 다시 읽지 않도록 처음 한 번만 정한다.
  const [today] = useState(() => toDateKey(new Date()))

  function update(patch: Partial<PurchaseListQuery>) {
    const next = { ...query, page: 1, ...patch }
    setQuery(next)
    onQueryChange?.(next)
  }
  const resetFilters = () => update({ keyword: '', status: 'all', department: '' })

  const result = queryPurchases(requests, query)
  const state = getCollectionState({ loading, error, totalCount: requests.length, visibleCount: result.filteredTotal })

  const createButton = onCreate && (
    <Button variant="primary" icon="plus" onClick={onCreate}>
      구매 요청 등록
    </Button>
  )

  const columns: Column<PurchaseRequest>[] = [
    {
      key: 'id',
      header: '요청번호',
      rowHeader: true,
      sticky: 'start',
      cell: (r) => (
        <button type="button" className="erp-link erp-mono" onClick={() => onOpenRequest(r.id)}>
          {r.id}
        </button>
      ),
    },
    { key: 'status', header: '상태', cell: (r) => <StatusBadge {...purchaseStatusMeta[r.status]} /> },
    {
      key: 'title',
      header: '제목',
      cell: (r) => (
        <span className="erp-truncate pur-title" title={r.title}>
          {r.title}
        </span>
      ),
    },
    {
      key: 'requester',
      header: '요청 부서 · 요청자',
      cell: (r) => (
        <>
          {r.department} <span className="pur-sub">· {r.requester}</span>
        </>
      ),
    },
    {
      key: 'total',
      header: '예상 금액',
      align: 'end',
      sortable: true,
      firstSortDirection: 'desc',
      cell: (r) => <span className="pur-amount">{formatCurrency(purchaseTotal(r.lines))}</span>,
    },
    {
      key: 'neededBy',
      header: '필요일',
      sortable: true,
      cell: (r) => (
        <span className="pur-needed">
          <span className="erp-num">{formatDate(r.neededBy)}</span>
          <NeededByTag request={r} today={today} />
        </span>
      ),
    },
    {
      key: 'updatedAt',
      header: '최근 처리',
      sortable: true,
      firstSortDirection: 'desc',
      cell: (r) => <span className="erp-num">{formatDateTime(r.updatedAt)}</span>,
    },
  ]

  return (
    <div className="erp-page">
      <PageHeader
        title={title}
        description="작성 → 승인 요청 → 승인 또는 반려 순서로 처리됩니다. 요청번호를 눌러 내용과 처리 이력을 확인하세요."
        actions={createButton}
      />
      <SegmentedFilter
        label="구매 요청 상태 필터"
        value={query.status}
        onChange={(status) => update({ status })}
        options={[
          { value: 'all', label: uiText.all, count: result.statusCounts.all },
          ...PURCHASE_STATUSES.map((s) => ({ value: s, label: purchaseStatusMeta[s].label, count: result.statusCounts[s] })),
        ]}
      />
      <Toolbar
        label="구매 요청 검색"
        end={
          <>
            <span className="erp-num">{uiText.count(result.filteredTotal)}</span>
            {!isDefaultPurchaseFilter(query) && (
              <Button size="sm" variant="ghost" icon="refresh" onClick={resetFilters}>
                {uiText.resetFilters}
              </Button>
            )}
          </>
        }
      >
        <SearchInput
          label="요청번호, 제목, 요청자, 품목 검색"
          placeholder="요청번호·제목·요청자·품목"
          value={query.keyword}
          onChange={(keyword) => update({ keyword })}
        />
        <select className="erp-select" aria-label="요청 부서" value={query.department} onChange={(e) => update({ department: e.target.value })}>
          <option value="">부서 전체</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </Toolbar>
      <DataTable
        caption="구매 요청 목록"
        columns={columns}
        rows={result.rows}
        getRowKey={(r) => r.id}
        renderCard={(r) => (
          <>
            <div className="erp-card__row">
              <button type="button" className="erp-link erp-mono" onClick={() => onOpenRequest(r.id)}>
                {r.id}
              </button>
              <span className="erp-card__end">
                <StatusBadge {...purchaseStatusMeta[r.status]} />
              </span>
            </div>
            <p className="erp-card__title pur-card__title">{r.title}</p>
            <div className="erp-card__row erp-card__meta">
              <span>
                {r.department} · {r.requester}
              </span>
              <span className="erp-card__end erp-card__amount erp-num">{formatCurrency(purchaseTotal(r.lines))}</span>
            </div>
            <div className="erp-card__row erp-card__note erp-num pur-card__dates">
              <span>필요일 {formatDate(r.neededBy)}</span>
              <NeededByTag request={r} today={today} />
              <span className="erp-card__end">처리 {formatDateTime(r.updatedAt)}</span>
            </div>
          </>
        )}
        sort={query.sort}
        onSortChange={(sort) => {
          if (sortKeys.includes(sort.key as PurchaseSortKey)) update({ sort: sort as SortState<PurchaseSortKey> })
        }}
        bodyState={
          state === 'ready' ? undefined : (
            <StateView
              kind={state}
              onRetry={onRetry}
              onResetFilters={resetFilters}
              title={state === 'empty' ? '아직 구매 요청이 없습니다' : undefined}
              action={state === 'empty' ? createButton : undefined}
            />
          )
        }
      />
      {state === 'ready' && (
        <Pagination
          page={result.page}
          pageSize={query.pageSize}
          total={result.filteredTotal}
          onPageChange={(page) => update({ page })}
          note={`필요일 표시는 오늘(${formatDate(today)}) 기준, 처리 중인 요청만`}
        />
      )}
    </div>
  )
}

