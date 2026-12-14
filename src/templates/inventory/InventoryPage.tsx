import { useState, useSyncExternalStore } from 'react'
import { Button } from '../../ui-kit/Button'
import { DataTable, type Column, type SortState } from '../../ui-kit/DataTable'
import { formatNumber, uiText } from '../../ui-kit/locale'
import { Metric, MetricGroup } from '../../ui-kit/Metric'
import { PageHeader } from '../../ui-kit/PageHeader'
import { Pagination } from '../../ui-kit/Pagination'
import { getCollectionState, StateView } from '../../ui-kit/StateView'
import { StatusBadge } from '../../ui-kit/StatusBadge'
import { SearchInput, Toolbar } from '../../ui-kit/Toolbar'
import {
  defaultStockListQuery,
  isDefaultStockFilter,
  queryStock,
  type StockLevelFilter,
  type StockListQuery,
  type StockSortKey,
} from './query'
import { countStockLevels, getStockLevel, getZone, stockLevelMeta } from './stock'
import { StockItemPanel, StockItemSheet } from './StockItemPanel'
import { StockMeter } from './StockMeter'
import type { MovementInput, StockItem, StockMovement } from './types'

export interface InventoryPageProps {
  items: StockItem[]
  /** 입출고 이력 (최신순). 선택한 품목의 이력을 패널에 보여준다. */
  movements: StockMovement[]
  /** 오른쪽 패널에 열린 품목. 주소(URL)와 연결하려면 바깥에서 관리한다. */
  selectedSku: string | null
  onSelectSku: (sku: string | null) => void
  /**
   * 입고·출고 등록. 화면은 validateMovement를 통과한 값만 보낸다.
   * Promise를 돌려주면 끝날 때까지 버튼을 잠그고, 예외가 나면 그 메시지를 보여준다.
   */
  onRegisterMovement: (input: MovementInput) => void | Promise<void>
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  initialQuery?: Partial<StockListQuery>
  onQueryChange?: (query: StockListQuery) => void
  title?: string
}

const sortKeys: StockSortKey[] = ['sku', 'name', 'quantity', 'safetyStock', 'ratio']

// 이 폭 이하에서는 표 대신 카드 목록을 보여주고, 품목 패널을 화면 아래에서 올라오는 시트로 연다.
// ui-kit.css의 카드 목록 전환 폭(720px)과 같게 둔다.
const COMPACT_QUERY = '(max-width: 720px)'
function subscribeCompact(onChange: () => void) {
  const list = window.matchMedia(COMPACT_QUERY)
  list.addEventListener('change', onChange)
  return () => list.removeEventListener('change', onChange)
}
const isCompact = () => window.matchMedia(COMPACT_QUERY).matches
// 서버 렌더링에서는 넓은 화면으로 그린다.
const isCompactOnServer = () => false

export function InventoryPage({
  items,
  movements,
  selectedSku,
  onSelectSku,
  onRegisterMovement,
  loading,
  error,
  onRetry,
  initialQuery,
  onQueryChange,
  title = '상품·재고',
}: InventoryPageProps) {
  const [query, setQuery] = useState<StockListQuery>(() => ({ ...defaultStockListQuery, ...initialQuery }))
  const compact = useSyncExternalStore(subscribeCompact, isCompact, isCompactOnServer)

  function update(patch: Partial<StockListQuery>) {
    const next = { ...query, page: 1, ...patch }
    setQuery(next)
    onQueryChange?.(next)
  }
  const resetFilters = () => update({ keyword: '', level: 'all', zone: '', category: '' })

  const result = queryStock(items, query)
  const levels = countStockLevels(items)
  const state = getCollectionState({ loading, error, totalCount: items.length, visibleCount: result.filteredTotal })
  const zones = [...new Set(items.map((i) => getZone(i.location)))].sort()
  const categories = [...new Set(items.map((i) => i.category))].sort()
  const listShown = state === 'ready' || state === 'no-results'
  const selected = listShown ? items.find((i) => i.sku === selectedSku) : undefined

  const toggleLevel = (level: StockLevelFilter) => update({ level: query.level === level ? 'all' : level })

  const panel = (
    <StockItemPanel
      item={selected}
      requestedSku={selectedSku}
      movements={selected ? movements.filter((m) => m.sku === selected.sku) : []}
      onClose={() => onSelectSku(null)}
      onRegisterMovement={onRegisterMovement}
    />
  )

  const columns: Column<StockItem>[] = [
    {
      key: 'sku',
      header: 'SKU',
      rowHeader: true,
      sticky: 'start',
      sortable: true,
      cell: (item) => (
        <button
          type="button"
          className="erp-link erp-mono"
          aria-current={item.sku === selectedSku ? 'true' : undefined}
          onClick={() => onSelectSku(item.sku)}
        >
          {item.sku}
        </button>
      ),
    },
    {
      key: 'name',
      header: '상품명 · 위치',
      sortable: true,
      cell: (item) => (
        <span className="inv-name">
          <span className="erp-truncate" title={item.name}>
            {item.name}
          </span>
          <span className="inv-loc erp-mono">{item.location}</span>
        </span>
      ),
    },
    {
      key: 'quantity',
      header: '현재 수량',
      align: 'end',
      sortable: true,
      cell: (item) => (
        <span className="inv-qty">
          {formatNumber(item.quantity)} <span className="inv-unit">{item.unit}</span>
        </span>
      ),
    },
    { key: 'safetyStock', header: '안전재고', align: 'end', sortable: true, cell: (item) => formatNumber(item.safetyStock) },
    {
      key: 'ratio',
      header: '재고 수준',
      sortable: true,
      cell: (item) => (
        <span className="inv-level">
          <StockMeter quantity={item.quantity} safetyStock={item.safetyStock} />
          <StatusBadge {...stockLevelMeta[getStockLevel(item)]} />
        </span>
      ),
    },
  ]

  return (
    <div className="erp-page">
      <PageHeader
        title={title}
        description="안전재고보다 적은 품목이 먼저 보입니다. SKU를 눌러 오른쪽 패널에서 입고·출고를 등록하세요."
      />

      <MetricGroup label="재고 수준별 품목 수 (누르면 필터)">
        <Metric
          label="전체 품목"
          value={formatNumber(items.length)}
          hint="SKU"
          onClick={() => update({ level: 'all' })}
          pressed={query.level === 'all'}
        />
        <Metric
          label="안전재고 미만"
          tone={levels.low + levels.out > 0 ? 'warning' : 'default'}
          value={formatNumber(levels.low + levels.out)}
          hint="부족 + 품절"
          onClick={() => toggleLevel('below')}
          pressed={query.level === 'below'}
        />
        <Metric
          label="품절"
          tone={levels.out > 0 ? 'danger' : 'default'}
          value={formatNumber(levels.out)}
          hint="현재 수량 0"
          onClick={() => toggleLevel('out')}
          pressed={query.level === 'out'}
        />
        <Metric
          label="정상"
          tone="success"
          value={formatNumber(levels.ok)}
          hint="안전재고 이상"
          onClick={() => toggleLevel('ok')}
          pressed={query.level === 'ok'}
        />
      </MetricGroup>

      <Toolbar
        label="재고 검색"
        end={
          <>
            <span className="erp-num">{uiText.count(result.filteredTotal)}</span>
            {!isDefaultStockFilter(query) && (
              <Button size="sm" variant="ghost" icon="refresh" onClick={resetFilters}>
                {uiText.resetFilters}
              </Button>
            )}
          </>
        }
      >
        <SearchInput
          label="SKU, 상품명, 위치 검색"
          placeholder="SKU·상품명·위치 검색"
          value={query.keyword}
          onChange={(keyword) => update({ keyword })}
        />
        <select
          className="erp-select"
          aria-label="보관 구역"
          value={query.zone}
          onChange={(e) => update({ zone: e.target.value })}
        >
          <option value="">보관 구역 전체</option>
          {zones.map((z) => (
            <option key={z} value={z}>
              {z} 구역
            </option>
          ))}
        </select>
        <select
          className="erp-select"
          aria-label="분류"
          value={query.category}
          onChange={(e) => update({ category: e.target.value })}
        >
          <option value="">분류 전체</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </Toolbar>

      <div className="erp-split inv-split">
        <div className="erp-stack">
          <DataTable
            caption="재고 목록"
            columns={columns}
            rows={result.rows}
            getRowKey={(item) => item.sku}
            sort={query.sort}
            onSortChange={(sort) => {
              if (sortKeys.includes(sort.key as StockSortKey)) update({ sort: sort as SortState<StockSortKey> })
            }}
            isRowSelected={(item) => item.sku === selectedSku}
            renderCard={(item) => (
              <>
                <div className="erp-card__row">
                  <button
                    type="button"
                    className="erp-link erp-mono"
                    aria-current={item.sku === selectedSku ? 'true' : undefined}
                    onClick={() => onSelectSku(item.sku)}
                  >
                    {item.sku}
                  </button>
                  <span className="erp-card__end">
                    <StatusBadge {...stockLevelMeta[getStockLevel(item)]} />
                  </span>
                </div>
                <div className="erp-card__row">
                  <p className="erp-card__title">{item.name}</p>
                  <span className="erp-card__end inv-loc erp-mono">{item.location}</span>
                </div>
                <div className="erp-card__row">
                  <StockMeter quantity={item.quantity} safetyStock={item.safetyStock} />
                  <span className="erp-card__meta erp-num">
                    <span className="erp-visually-hidden">현재 수량 </span>
                    <strong className="inv-card__qty">{formatNumber(item.quantity)}</strong>
                    <span aria-hidden="true"> / </span>
                    <span className="erp-visually-hidden">, 안전재고 </span>
                    {formatNumber(item.safetyStock)} {item.unit}
                  </span>
                </div>
              </>
            )}
            getRowTone={(item) => {
              const level = getStockLevel(item)
              return level === 'out' ? 'danger' : level === 'low' ? 'warning' : undefined
            }}
            bodyState={
              state === 'ready' ? undefined : (
                <StateView
                  kind={state}
                  onRetry={onRetry}
                  onResetFilters={resetFilters}
                  title={state === 'empty' ? '등록된 재고 품목이 없습니다' : undefined}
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
              note="막대의 세로선이 안전재고"
            />
          )}
        </div>
        {compact ? (
          // 좁은 화면: 목록이 보이고 고른 품목이 있을 때만 시트로 연다 (불러오는 중·오류 안내를 가리지 않게).
          // 고르기 전 안내 패널은 보이지 않는다.
          selectedSku &&
          listShown && (
            <StockItemSheet onClose={() => onSelectSku(null)}>{panel}</StockItemSheet>
          )
        ) : (
          panel
        )}
      </div>
    </div>
  )
}
