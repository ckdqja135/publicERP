import { describe, expect, it } from 'vitest'
import { createMockSales } from './mockSales'
import { buildSalesReport, goalAttainment, prepareRecords, reportBuckets } from './report'
import { axisFormatter, changeRatio, formatChange, formatCompactWon, niceTicks } from './scale'
import type { SalesRecord } from './types'

describe('눈금과 숫자 표기', () => {
  it('0부터 최댓값을 담는 깔끔한 눈금을 만든다', () => {
    expect(niceTicks(87)).toEqual([0, 25, 50, 75, 100])
    expect(niceTicks(1_230_000)).toEqual([0, 500_000, 1_000_000, 1_500_000, 2_000_000])
    expect(niceTicks(0)).toEqual([0, 0.25, 0.5, 0.75, 1])
  })

  it('한 축 안에서는 단위를 섞지 않는다', () => {
    const format = axisFormatter(150_000_000)
    expect([0, 50_000_000, 100_000_000, 150_000_000].map(format)).toEqual(['0', '0.5억', '1억', '1.5억'])
    expect(axisFormatter(20_000_000)(5_000_000)).toBe('500만')
  })

  it('금액과 변화를 짧게 적는다', () => {
    expect(formatCompactWon(123_456_789)).toBe('1.23억 원')
    expect(formatCompactWon(34_500_000)).toBe('3,450만 원')
    expect(formatCompactWon(9_800)).toBe('9,800원')
    expect(formatChange(0.1234)).toBe('+12.3%')
    expect(formatChange(-0.04)).toBe('−4%')
    expect(formatChange(0.0004)).toBe('0%')
    expect(formatChange(0.008, 1, '%p')).toBe('+0.8%p')
    expect(changeRatio(120, 100)).toBeCloseTo(0.2)
    expect(changeRatio(5, 0)).toBeNull()
  })
})

describe('리포트 기간', () => {
  it('일·주 보기는 끝 날짜(포함)까지 같은 길이의 비교 기간을 붙인다', () => {
    const { current, previous } = reportBuckets('7d', '2026-12-14')
    expect(current.map((b) => b.from)).toEqual(['2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'])
    expect(previous[0]?.from).toBe('2026-12-01')
    expect(previous.at(-1)?.to).toBe('2026-12-07')

    const weeks = reportBuckets('13w', '2026-12-14').current
    expect(weeks).toHaveLength(13)
    expect(weeks.at(-1)).toMatchObject({ from: '2026-12-08', to: '2026-12-14' })
    expect(weeks[0]?.from).toBe('2026-09-15')
  })

  it('12개월 보기는 달력 월로 나누고, 비교 기간은 전년 같은 달이다', () => {
    const { current, previous } = reportBuckets('12m', '2026-12-14')
    expect(current[0]).toMatchObject({ from: '2026-01-01', to: '2026-01-31', partial: false })
    expect(current.at(-1)).toMatchObject({ from: '2026-12-01', to: '2026-12-14', partial: true })
    expect(previous.at(-1)).toMatchObject({ from: '2025-12-01', to: '2025-12-14' })
    expect(reportBuckets('12m', '2026-02-28').current.at(-1)?.partial).toBe(false)
  })
})

describe('판매 실적 집계', () => {
  const at = (date: string, hour: number) => `${date}T${String(hour).padStart(2, '0')}:00:00+09:00`
  const records: SalesRecord[] = [
    { id: '1', orderedAt: at('2026-12-14', 10), channel: '자사몰', category: '음료', amount: 30_000 },
    { id: '2', orderedAt: at('2026-12-14', 23), channel: '오픈마켓', category: '간식', amount: 10_000 },
    { id: '3', orderedAt: at('2026-12-13', 9), channel: '자사몰', category: '간식', amount: 20_000, cancelled: true },
    { id: '4', orderedAt: at('2026-12-07', 9), channel: '자사몰', category: '음료', amount: 25_000 },
    { id: '5', orderedAt: at('2026-11-01', 9), channel: '자사몰', category: '음료', amount: 99_000 },
  ]

  it('이번 기간과 비교 기간을 나눠 합계·취소율·채널·분류·요일×시간을 낸다', () => {
    const report = buildSalesReport(prepareRecords(records), { period: '7d', end: '2026-12-14' })
    expect(report.current).toMatchObject({ revenue: 40_000, orders: 2, averageOrder: 20_000, cancelled: 1 })
    expect(report.current.cancelRate).toBeCloseTo(1 / 3)
    expect(report.previous).toMatchObject({ revenue: 25_000, orders: 1, cancelled: 0 })
    expect(report.trend.revenue.at(-1)).toBe(40_000)
    expect(report.previousRevenue.at(-1)).toBe(25_000)
    expect(report.channels.map((c) => [c.name, c.revenue, c.share])).toEqual([
      ['자사몰', 30_000, 0.75],
      ['오픈마켓', 10_000, 0.25],
    ])
    expect(report.categories.map((c) => c.name)).toEqual(['음료', '간식'])
    // 2026-12-14는 월요일(0). 서울 시각 기준 10시·23시
    expect(report.heatmap[0]?.[10]).toBe(1)
    expect(report.heatmap[0]?.[23]).toBe(1)
    expect(report.days).toBe(7)
  })

  it('목표 달성률은 월 목표를 기간 일수로 환산한다', () => {
    const report = buildSalesReport(prepareRecords(records), { period: '30d', end: '2026-12-14' })
    const [mall] = goalAttainment(report.channels, { 자사몰: 60_000 }, report.days)
    expect(mall).toMatchObject({ name: '자사몰', actual: 55_000, target: 60_000 })
    expect(mall?.rate).toBeCloseTo(55 / 60)
  })

  it('목업은 같은 날짜로 만들면 같은 값이고, 오늘은 지금 시각까지만 담는다', () => {
    const now = new Date('2026-12-15T03:30:00.000Z') // 서울 12:30
    const a = createMockSales(now)
    expect(createMockSales(now)).toEqual(a)
    expect(a.length).toBeGreaterThan(5000)
    expect(a.every((r) => Date.parse(r.orderedAt) <= now.getTime())).toBe(true)
    expect(new Set(a.map((r) => r.id)).size).toBe(a.length)
  })
})
