/**
 * 타임라인의 표시 범위와 눈금 계산. 화면 크기와 상관없는 순수 함수다.
 * 하루의 폭(px)은 보기 단위(일·주·월)로 정하고, 날짜 위치 = 범위 시작부터의 일 수 × 하루 폭이다.
 */
import { addDaysToKey } from '../../ui-kit/locale'
import { daysBetween, taskDates } from './schedule'
import type { ScheduleTask } from './types'

export type TimelineZoom = 'day' | 'week' | 'month'

export const zoomOptions: { value: TimelineZoom; label: string; dayWidth: number }[] = [
  { value: 'day', label: '일', dayWidth: 36 },
  { value: 'week', label: '주', dayWidth: 14 },
  { value: 'month', label: '월', dayWidth: 5 },
]

export function dayWidth(zoom: TimelineZoom): number {
  return zoomOptions.find((z) => z.value === zoom)?.dayWidth ?? 36
}

export interface TimelineRange {
  /** 첫날 'YYYY-MM-DD' */
  start: string
  /** 보여줄 일 수 */
  days: number
}

function parts(key: string): [number, number, number] {
  return key.split('-').map(Number) as [number, number, number]
}
/** 0 = 월요일 … 6 = 일요일 */
export function weekday(key: string): number {
  const [y, m, d] = parts(key)
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7
}
const monthStart = (key: string) => `${key.slice(0, 7)}-01`
function monthEnd(key: string): string {
  const [y, m] = parts(key)
  return addDaysToKey(`${y + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, '0')}-01`, -1)
}

// 앞뒤 여유와 최소 길이 (작업이 적어도 화면을 채우도록)
const padding: Record<TimelineZoom, { before: number; after: number; min: number }> = {
  day: { before: 7, after: 14, min: 70 },
  week: { before: 14, after: 35, min: 182 },
  month: { before: 31, after: 62, min: 400 },
}

/** 모든 작업과 오늘을 담는 표시 범위. 일·주 보기는 월요일부터, 월 보기는 1일부터 시작한다. */
export function timelineRange(tasks: ScheduleTask[], today: string, zoom: TimelineZoom): TimelineRange {
  let min = today
  let max = today
  for (const t of tasks) {
    const d = taskDates(t)
    if (!d) continue
    if (d.start < min) min = d.start
    if (d.end > max) max = d.end
  }
  const pad = padding[zoom]
  const from = addDaysToKey(min, -pad.before)
  let to = addDaysToKey(max, pad.after)
  const start = zoom === 'month' ? monthStart(from) : addDaysToKey(from, -weekday(from))
  if (daysBetween(start, to) + 1 < pad.min) to = addDaysToKey(start, pad.min - 1)
  const end = zoom === 'month' ? monthEnd(to) : addDaysToKey(to, 6 - weekday(to))
  return { start, days: daysBetween(start, end) + 1 }
}

export interface ScaleCell {
  key: string
  label: string
  /** 범위 시작부터의 일 수 */
  offset: number
  /** 칸이 차지하는 일 수 */
  span: number
  /** 토·일 (일 보기) */
  weekend?: boolean
  /** 오늘이 들어 있는 칸 */
  today?: boolean
}

/** 머리의 두 줄 눈금. 일 보기: 월 / 날짜, 주 보기: 월 / 주(월요일 날짜), 월 보기: 연 / 월 */
export function timelineScale(range: TimelineRange, zoom: TimelineZoom, today: string): { top: ScaleCell[]; bottom: ScaleCell[] } {
  const keys = Array.from({ length: range.days }, (_, i) => addDaysToKey(range.start, i))
  const groupBy = (keyOf: (k: string) => string, labelOf: (k: string) => string): ScaleCell[] => {
    const cells: ScaleCell[] = []
    keys.forEach((k, i) => {
      const id = keyOf(k)
      const last = cells.at(-1)
      if (last && last.key === id) last.span += 1
      else cells.push({ key: id, label: labelOf(k), offset: i, span: 1 })
      if (k === today) (cells.at(-1) as ScaleCell).today = true
    })
    return cells
  }
  const month = (k: string) => k.slice(0, 7)
  const monthLabel = (k: string) => `${parts(k)[0]}년 ${parts(k)[1]}월`

  if (zoom === 'day') {
    return {
      top: groupBy(month, monthLabel),
      bottom: keys.map((k, i) => ({ key: k, label: String(parts(k)[2]), offset: i, span: 1, weekend: weekday(k) >= 5, today: k === today })),
    }
  }
  if (zoom === 'week') {
    return {
      top: groupBy(month, monthLabel),
      bottom: groupBy(
        (k) => addDaysToKey(k, -weekday(k)),
        (k) => {
          const [, m, d] = parts(addDaysToKey(k, -weekday(k)))
          return `${m}.${d}`
        },
      ),
    }
  }
  return {
    top: groupBy(
      (k) => k.slice(0, 4),
      (k) => `${parts(k)[0]}년`,
    ),
    bottom: groupBy(month, (k) => `${parts(k)[1]}월`),
  }
}

/** 날짜 → 범위 시작부터의 일 수 */
export function dayOffset(range: TimelineRange, key: string): number {
  return daysBetween(range.start, key)
}

/** 짧은 날짜: '2026-12-03' → '12.3' */
export function shortDate(key: string): string {
  const [, m, d] = parts(key)
  return `${m}.${d}`
}
