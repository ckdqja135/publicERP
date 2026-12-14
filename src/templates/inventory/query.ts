import type { SortState } from '../../ui-kit/DataTable'
import { localeConfig } from '../../ui-kit/locale'
import { getStockLevel, getZone } from './stock'
import type { StockItem } from './types'

/** below = 안전재고 미만(부족+품절) */
export type StockLevelFilter = 'all' | 'below' | 'out' | 'ok'
export type StockSortKey = 'sku' | 'name' | 'quantity' | 'safetyStock' | 'ratio'

export interface StockListQuery {
  keyword: string
  level: StockLevelFilter
  /** 보관 구역 ('' = 전체) */
  zone: string
  category: string
  sort: SortState<StockSortKey>
  page: number
  pageSize: number
}

export const defaultStockListQuery: StockListQuery = {
  keyword: '',
  level: 'all',
  zone: '',
  category: '',
  // 기본은 재고율이 낮은 품목부터: 경고가 먼저 보이게 한다.
  sort: { key: 'ratio', direction: 'asc' },
  page: 1,
  pageSize: 20,
}

/** 안전재고 대비 현재 수량 비율. 안전재고가 0이면 무한대로 본다. */
export function stockRatio(item: Pick<StockItem, 'quantity' | 'safetyStock'>) {
  return item.safetyStock > 0 ? item.quantity / item.safetyStock : Number.POSITIVE_INFINITY
}

function matchesLevel(item: StockItem, level: StockLevelFilter) {
  const l = getStockLevel(item)
  if (level === 'all') return true
  if (level === 'below') return l !== 'ok'
  return l === level
}

export function sortStock(items: StockItem[], sort: SortState<StockSortKey>) {
  const factor = sort.direction === 'asc' ? 1 : -1
  return [...items].sort((a, b) => {
    let diff = 0
    if (sort.key === 'sku') diff = a.sku.localeCompare(b.sku)
    else if (sort.key === 'name') diff = a.name.localeCompare(b.name, localeConfig.locale)
    else if (sort.key === 'quantity') diff = a.quantity - b.quantity
    else if (sort.key === 'safetyStock') diff = a.safetyStock - b.safetyStock
    else diff = stockRatio(a) - stockRatio(b)
    return diff * factor || a.sku.localeCompare(b.sku)
  })
}

export function queryStock(items: StockItem[], query: StockListQuery) {
  const k = query.keyword.trim().toLowerCase()
  const filtered = items.filter(
    (item) =>
      matchesLevel(item, query.level) &&
      (!query.zone || getZone(item.location) === query.zone) &&
      (!query.category || item.category === query.category) &&
      (!k ||
        item.sku.toLowerCase().includes(k) ||
        item.name.toLowerCase().includes(k) ||
        item.location.toLowerCase().includes(k)),
  )
  const sorted = sortStock(filtered, query.sort)
  const lastPage = Math.max(1, Math.ceil(sorted.length / query.pageSize))
  const page = Math.min(Math.max(1, query.page), lastPage)
  const start = (page - 1) * query.pageSize
  return { rows: sorted.slice(start, start + query.pageSize), filteredTotal: sorted.length, page }
}

export function isDefaultStockFilter(query: StockListQuery) {
  return query.keyword === '' && query.level === 'all' && query.zone === '' && query.category === ''
}
