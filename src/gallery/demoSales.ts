/**
 * 판매 실적 데모의 판매 기록. 고칠 수 없는 읽기 전용 데이터(7천여 건)라 데모 저장소(localStorage)에 넣지 않고,
 * 처음 쓸 때 오늘 날짜를 기준으로 한 번 만들어 둔다. 날짜가 바뀌면 다시 만든다.
 */
import { createMockSales } from '../templates/charts/mockSales'
import type { SalesRecord } from '../templates/charts/types'
import { toDateKey } from '../ui-kit/locale'

let cache: { day: string; records: SalesRecord[] } | null = null

export function getDemoSales(now: Date = new Date()): SalesRecord[] {
  const day = toDateKey(now)
  if (cache?.day !== day) cache = { day, records: createMockSales(now) }
  return cache.records
}
