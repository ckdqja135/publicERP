import type { SortState } from '../../ui-kit/DataTable'
import { PURCHASE_STATUSES, purchaseTotal } from './workflow'
import type { PurchaseRequest, PurchaseStatus } from './types'

export type PurchaseSortKey = 'updatedAt' | 'neededBy' | 'total'

export interface PurchaseListQuery {
  keyword: string
  status: PurchaseStatus | 'all'
  department: string
  sort: SortState<PurchaseSortKey>
  page: number
  pageSize: number
}

export const defaultPurchaseListQuery: PurchaseListQuery = {
  keyword: '',
  status: 'all',
  department: '',
  sort: { key: 'updatedAt', direction: 'desc' },
  page: 1,
  pageSize: 20,
}

export function queryPurchases(requests: PurchaseRequest[], query: PurchaseListQuery) {
  const k = query.keyword.trim().toLowerCase()
  const base = requests.filter(
    (r) =>
      (!query.department || r.department === query.department) &&
      (!k ||
        r.id.toLowerCase().includes(k) ||
        r.title.toLowerCase().includes(k) ||
        r.requester.toLowerCase().includes(k) ||
        r.lines.some((l) => l.name.toLowerCase().includes(k))),
  )
  const statusCounts = { all: base.length } as Record<PurchaseStatus | 'all', number>
  for (const s of PURCHASE_STATUSES) statusCounts[s] = 0
  for (const r of base) statusCounts[r.status] += 1

  const filtered = query.status === 'all' ? base : base.filter((r) => r.status === query.status)
  const factor = query.sort.direction === 'asc' ? 1 : -1
  const sorted = [...filtered].sort((a, b) => {
    let diff = 0
    if (query.sort.key === 'updatedAt') diff = a.updatedAt.localeCompare(b.updatedAt)
    else if (query.sort.key === 'neededBy') diff = a.neededBy.localeCompare(b.neededBy)
    else diff = purchaseTotal(a.lines) - purchaseTotal(b.lines)
    return diff * factor || b.id.localeCompare(a.id)
  })
  const lastPage = Math.max(1, Math.ceil(sorted.length / query.pageSize))
  const page = Math.min(Math.max(1, query.page), lastPage)
  const start = (page - 1) * query.pageSize
  return { rows: sorted.slice(start, start + query.pageSize), filteredTotal: sorted.length, statusCounts, page }
}

export function countPurchasesByStatus(requests: PurchaseRequest[]): Record<PurchaseStatus, number> {
  const counts = Object.fromEntries(PURCHASE_STATUSES.map((s) => [s, 0])) as Record<PurchaseStatus, number>
  for (const r of requests) counts[r.status] += 1
  return counts
}

export function isDefaultPurchaseFilter(query: PurchaseListQuery) {
  return query.keyword === '' && query.status === 'all' && query.department === ''
}
