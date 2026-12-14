import { useId, useState } from 'react'
import { Button } from '../../ui-kit/Button'
import { DataTable, type Column, type SortState } from '../../ui-kit/DataTable'
import { addDaysToKey, formatCurrency, formatDateTime, toDateKey, uiText } from '../../ui-kit/locale'
import { PageHeader } from '../../ui-kit/PageHeader'
import { Pagination } from '../../ui-kit/Pagination'
import { getCollectionState, StateView } from '../../ui-kit/StateView'
import { StatusBadge } from '../../ui-kit/StatusBadge'
import { SearchInput, SegmentedFilter, Toolbar, type SegmentOption } from '../../ui-kit/Toolbar'
import { defaultOrderListQuery, isDefaultOrderFilter, queryOrders, type OrderListQuery, type OrderSortKey } from './query'
import { ORDER_STATUSES, orderStatusMeta } from './status'
import type { Order, OrderStatus } from './types'

export interface OrderListPageProps {
  /** 보여줄 주문 전체. 필터·정렬·페이지 나누기는 화면이 한다. */
  orders: Order[]
  /** 주문번호를 눌렀을 때. 라우터 이동이나 상세 패널 열기를 여기서 한다. */
  onOpenOrder: (orderId: string) => void
  loading?: boolean
  /** 불러오기 실패 메시지. 있으면 오류 상태로 보여준다. */
  error?: string | null
  onRetry?: () => void
  /** 처음 열 때의 조회 조건 (상세에서 돌아왔을 때 조건을 유지하려면 onQueryChange와 함께 쓴다) */
  initialQuery?: Partial<OrderListQuery>
  onQueryChange?: (query: OrderListQuery) => void
  title?: string
}

const sortableColumns: OrderSortKey[] = ['orderedAt', 'totalAmount', 'customerName']

/** 첫 상품 이름과 나머지 상품 수 ('외 2건'은 흐리게) */
function ItemsSummary({ order }: { order: Order }) {
  const first = order.items[0]
  if (!first) return <span className="erp-muted">-</span>
  const more = order.items.length - 1
  return (
    <>
      {first.name}
      {more > 0 && <span className="erp-muted"> 외 {more}건</span>}
    </>
  )
}

export function OrderListPage({
  orders,
  onOpenOrder,
  loading,
  error,
  onRetry,
  initialQuery,
  onQueryChange,
  title = '주문 관리',
}: OrderListPageProps) {
  const [query, setQuery] = useState<OrderListQuery>(() => ({ ...defaultOrderListQuery, ...initialQuery }))
  const dateId = useId()
  // 기간 버튼의 기준일. 렌더링마다 시각을 다시 읽지 않도록 처음 한 번만 정한다.
  const [today] = useState(() => toDateKey(new Date()))

  function update(patch: Partial<OrderListQuery>) {
    // 조회 조건이 바뀌면 첫 페이지로 돌아간다. 페이지 이동 자체는 예외.
    const next = { ...query, page: 1, ...patch }
    setQuery(next)
    onQueryChange?.(next)
  }
  // 정렬과 페이지 크기는 유지하고 검색·필터 조건만 비운다.
  const resetFilters = () => update({ keyword: '', status: 'all', dateFrom: '', dateTo: '' })

  const result = queryOrders(orders, query)
  const state = getCollectionState({
    loading,
    error,
    totalCount: orders.length,
    visibleCount: result.filteredTotal,
  })

  const statusOptions: SegmentOption<OrderStatus | 'all'>[] = [
    { value: 'all', label: uiText.all, count: result.statusCounts.all },
    ...ORDER_STATUSES.map((s) => ({ value: s, label: orderStatusMeta[s].label, count: result.statusCounts[s] })),
  ]

  const presets = [
    { label: '오늘', from: today, to: today },
    { label: '7일', from: addDaysToKey(today, -6), to: today },
    { label: '30일', from: addDaysToKey(today, -29), to: today },
  ]

  const columns: Column<Order>[] = [
    {
      key: 'id',
      header: '주문번호',
      rowHeader: true,
      sticky: 'start',
      cell: (o) => (
        <button type="button" className="erp-link erp-mono" onClick={() => onOpenOrder(o.id)}>
          {o.id}
        </button>
      ),
    },
    { key: 'status', header: '상태', cell: (o) => <StatusBadge {...orderStatusMeta[o.status]} /> },
    {
      key: 'orderedAt',
      header: '주문일시',
      sortable: true,
      firstSortDirection: 'desc',
      cell: (o) => <span className="erp-num">{formatDateTime(o.orderedAt)}</span>,
    },
    { key: 'customerName', header: '고객', sortable: true, cell: (o) => o.customerName },
    { key: 'channel', header: '판매 채널', cell: (o) => o.channel },
    {
      key: 'items',
      header: '주문 상품',
      cell: (o) => {
        const first = o.items[0]
        if (!first) return <span className="erp-muted">-</span>
        const label = o.items.length > 1 ? `${first.name} 외 ${o.items.length - 1}건` : first.name
        return (
          <span className="erp-truncate" title={label}>
            <ItemsSummary order={o} />
          </span>
        )
      },
    },
    {
      key: 'totalAmount',
      header: '결제 금액',
      align: 'end',
      sortable: true,
      firstSortDirection: 'desc',
      cell: (o) => formatCurrency(o.totalAmount),
    },
  ]

  return (
    <div className="erp-page">
      <PageHeader
        title={title}
        description="상태별 건수로 처리할 주문을 고르고, 주문번호를 눌러 상세에서 상태를 변경합니다."
      />

      <SegmentedFilter
        label="주문 상태 필터"
        options={statusOptions}
        value={query.status}
        onChange={(status) => update({ status })}
      />

      <Toolbar
        label="주문 검색"
        end={
          <>
            <span className="erp-num">{uiText.count(result.filteredTotal)}</span>
            {!isDefaultOrderFilter(query) && (
              <Button size="sm" variant="ghost" icon="refresh" onClick={resetFilters}>
                {uiText.resetFilters}
              </Button>
            )}
          </>
        }
      >
        <SearchInput
          label="주문번호, 고객, 상품, 채널 검색"
          placeholder="주문번호·고객·상품 검색"
          value={query.keyword}
          onChange={(keyword) => update({ keyword })}
        />
        <div className="erp-cluster" role="group" aria-label="주문 기간">
          <label className="erp-visually-hidden" htmlFor={`${dateId}-from`}>
            {uiText.dateFrom}
          </label>
          <input
            id={`${dateId}-from`}
            type="date"
            className="erp-input"
            value={query.dateFrom}
            max={query.dateTo || undefined}
            onChange={(e) => update({ dateFrom: e.target.value })}
          />
          <span aria-hidden="true">~</span>
          <label className="erp-visually-hidden" htmlFor={`${dateId}-to`}>
            {uiText.dateTo}
          </label>
          <input
            id={`${dateId}-to`}
            type="date"
            className="erp-input"
            value={query.dateTo}
            min={query.dateFrom || undefined}
            onChange={(e) => update({ dateTo: e.target.value })}
          />
          {presets.map((p) => (
            <Button
              key={p.label}
              size="sm"
              variant="ghost"
              aria-pressed={query.dateFrom === p.from && query.dateTo === p.to}
              onClick={() => update({ dateFrom: p.from, dateTo: p.to })}
            >
              {p.label}
            </Button>
          ))}
        </div>
      </Toolbar>

      <DataTable
        caption="주문 목록"
        columns={columns}
        rows={result.rows}
        getRowKey={(o) => o.id}
        sort={query.sort}
        onSortChange={(sort) => {
          if (sortableColumns.includes(sort.key as OrderSortKey)) update({ sort: sort as SortState<OrderSortKey> })
        }}
        renderCard={(o) => (
          <>
            <div className="erp-card__row">
              <button type="button" className="erp-link erp-mono" onClick={() => onOpenOrder(o.id)}>
                {o.id}
              </button>
              <span className="erp-card__end">
                <StatusBadge {...orderStatusMeta[o.status]} />
              </span>
            </div>
            <p className="erp-card__title">
              <ItemsSummary order={o} />
            </p>
            <div className="erp-card__row erp-card__meta">
              <span>
                {o.customerName} · {o.channel}
              </span>
              <span className="erp-card__end erp-card__amount erp-num">{formatCurrency(o.totalAmount)}</span>
            </div>
            <p className="erp-card__note erp-num">{formatDateTime(o.orderedAt)}</p>
          </>
        )}
        bodyState={
          state === 'ready' ? undefined : (
            <StateView
              kind={state}
              onRetry={onRetry}
              onResetFilters={resetFilters}
              title={state === 'empty' ? '아직 접수된 주문이 없습니다' : undefined}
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
          pageSizeOptions={[20, 50, 100]}
          onPageSizeChange={(pageSize) => update({ pageSize })}
        />
      )}
    </div>
  )
}
