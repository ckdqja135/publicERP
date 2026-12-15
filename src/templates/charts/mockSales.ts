/**
 * 데모용 판매 기록 목업 생성기. 실제 데이터로 바꿀 때는 이 파일을 쓰지 않으면 된다.
 * 같은 기준 시각(now)이면 항상 같은 데이터를 만든다. 전년 비교가 되도록 최근 25개월을 만들고,
 * 오늘 기록은 지금 시각까지만 만든다. 시각은 한국 시간(+09:00)으로 적는다.
 */
import { addDaysToKey, toDateKey } from '../../ui-kit/locale'
import type { SalesRecord } from './types'

const channels = [
  // [이름, 하루 주문 비중, 평균 금액 배수, 취소율]
  ['자사몰', 0.38, 1, 0.05],
  ['오픈마켓', 0.32, 0.8, 0.08],
  ['B2B 도매', 0.14, 5.5, 0.02],
  ['전화 주문', 0.16, 1.4, 0.04],
] as const

const categories = [
  // [이름, 비중, 평균 금액]
  ['사무용품', 0.3, 38_000],
  ['생활용품', 0.22, 32_000],
  ['탕비실', 0.18, 41_000],
  ['청소용품', 0.14, 27_000],
  ['전자기기', 0.11, 64_000],
  ['가구', 0.05, 248_000],
] as const

/** 월별 계절성 (1월~12월): 새 학기·연말에 많고 설·여름휴가 무렵에 적다. */
const monthFactor = [0.92, 0.84, 1.12, 1.04, 1, 0.97, 0.9, 0.86, 1.02, 1.05, 1.1, 1.22]
/** 요일별 (월~일): 평일 위주, 주말은 개인 주문만 */
const weekdayFactor = [1.12, 1.08, 1.05, 1.04, 1.0, 0.7, 0.62]
/** 시간대별 주문 비중 (0~23시): 오전 10~11시, 오후 2~4시, 저녁 9시 무렵이 많다. */
const hourWeight = [0.3, 0.15, 0.1, 0.05, 0.05, 0.1, 0.3, 0.6, 1.1, 1.9, 2.6, 2.4, 1.6, 2, 2.5, 2.4, 2.1, 1.7, 1.3, 1.4, 1.8, 2, 1.5, 0.8]

/** 시드 고정 난수 (mulberry32) */
function createRandom(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pickWeighted<T extends readonly unknown[]>(list: readonly T[], weightAt: number, r: number): T {
  const total = list.reduce((sum, item) => sum + (item[weightAt] as number), 0)
  let acc = 0
  for (const item of list) {
    acc += (item[weightAt] as number) / total
    if (r < acc) return item
  }
  return list[list.length - 1] as T
}

const hourTotal = hourWeight.reduce((a, b) => a + b, 0)
function pickHour(r: number): number {
  let acc = 0
  for (let h = 0; h < 24; h++) {
    acc += (hourWeight[h] ?? 0) / hourTotal
    if (r < acc) return h
  }
  return 23
}

const DAYS = 760
const pad = (n: number) => String(n).padStart(2, '0')

/** 판매 채널 순서 (자주 쓰는 순) */
export const mockSalesChannels = channels.map(([name]) => name)

/** 채널별 월 매출 목표 (데모용 값) */
export const mockMonthlyTargets: Record<string, number> = {
  자사몰: 9_000_000,
  오픈마켓: 6_000_000,
  'B2B 도매': 8_000_000,
  '전화 주문': 4_500_000,
}

export function createMockSales(now: Date = new Date()): SalesRecord[] {
  const random = createRandom(20261215)
  const today = toDateKey(now)
  // 한국 시간 기준 지금 시각 (오늘 기록은 이 시각 전까지만 만든다)
  const nowHour = (now.getUTCHours() + 9) % 24
  const records: SalesRecord[] = []

  for (let back = DAYS - 1; back >= 0; back--) {
    const dateKey = addDaysToKey(today, -back)
    const [y, m, d] = dateKey.split('-').map(Number) as [number, number, number]
    const weekday = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7
    // 2년 동안 하루 7건 → 13건 정도로 늘어난다.
    const growth = 7 + (6 * (DAYS - back)) / DAYS
    const expected = growth * (monthFactor[m - 1] ?? 1) * (weekdayFactor[weekday] ?? 1)
    const count = Math.max(0, Math.round(expected * (0.75 + random() * 0.5)))
    const dayRecords: SalesRecord[] = []

    for (let i = 0; i < count; i++) {
      const hour = pickHour(random())
      if (back === 0 && hour >= nowHour) continue
      let channel = pickWeighted(channels, 1, random())
      // 주말·새벽에는 도매·전화 주문이 거의 없다.
      if ((weekday >= 5 || hour < 8 || hour > 19) && (channel[0] === 'B2B 도매' || channel[0] === '전화 주문')) {
        channel = channels[random() < 0.55 ? 0 : 1]
      }
      const [category, , baseAmount] = pickWeighted(categories, 1, random())
      const amount = Math.round((baseAmount * channel[2] * (0.55 + random() * 0.9)) / 100) * 100
      dayRecords.push({
        id: '',
        orderedAt: `${dateKey}T${pad(hour)}:${pad(Math.floor(random() * 60))}:00+09:00`,
        channel: channel[0],
        category,
        amount,
        ...(random() < channel[3] ? { cancelled: true } : {}),
      })
    }
    dayRecords.sort((a, b) => a.orderedAt.localeCompare(b.orderedAt))
    const day = dateKey.slice(2).replaceAll('-', '')
    dayRecords.forEach((r, i) => records.push({ ...r, id: `SL-${day}-${String(i + 1).padStart(3, '0')}` }))
  }
  return records
}
