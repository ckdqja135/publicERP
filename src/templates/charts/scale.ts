/**
 * 차트 눈금과 숫자 표기. 화면과 상관없는 순수 함수라 서버나 다른 차트에서도 쓸 수 있다.
 */
import { formatNumber } from '../../ui-kit/locale'

/**
 * 0부터 max를 담는 눈금 (steps + 1개).
 * 칸 크기는 1·2·2.5·5 × 10ⁿ 중 max를 담는 가장 작은 값이다. max가 0 이하이면 0~1 눈금을 돌려준다.
 */
export function niceTicks(max: number, steps = 4): number[] {
  const raw = max > 0 ? max / steps : 1 / steps
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw - 1e-9) ?? 10 * pow
  return Array.from({ length: steps + 1 }, (_, i) => Number((step * i).toPrecision(12)))
}

const EOK = 100_000_000
const MAN = 10_000

/** 소수점 이하를 최대 digits자리까지, 뒤의 0은 지운다. */
function trim(value: number, digits: number): string {
  return formatNumber(Number(value.toFixed(digits)))
}

/** 원 단위 금액을 짧게: 123,456,789 → '1.23억', 34,500,000 → '3,450만', 9,800 → '9,800' */
export function formatCompactNumber(value: number): string {
  const sign = value < 0 ? '−' : ''
  const abs = Math.abs(value)
  if (abs >= EOK) return `${sign}${trim(abs / EOK, 2)}억`
  if (abs >= MAN) return `${sign}${trim(abs / MAN, 0)}만`
  return `${sign}${formatNumber(Math.round(abs))}`
}

/** 원 단위 금액을 짧게, 단위 붙여: '1.23억 원', '3,450만 원', '9,800원' */
export function formatCompactWon(value: number): string {
  const text = formatCompactNumber(value)
  return /[억만]$/.test(text) ? `${text} 원` : `${text}원`
}

/**
 * 눈금 라벨 형식. 한 축 안에서는 단위를 섞지 않도록 가장 큰 눈금으로 단위를 정한다.
 * (예: 최대 1.5억 → 0 · 0.5억 · 1억 · 1.5억, 최대 2,000만 → 0 · 500만 · 1,000만 …)
 */
export function axisFormatter(maxTick: number): (value: number) => string {
  if (maxTick >= EOK) return (v) => (v === 0 ? '0' : `${trim(v / EOK, 2)}억`)
  if (maxTick >= MAN) return (v) => (v === 0 ? '0' : `${trim(v / MAN, 0)}만`)
  return (v) => formatNumber(v)
}

/** 0.1234 → '12.3%' */
export function formatPercent(ratio: number, digits = 1): string {
  return `${trim(ratio * 100, digits)}%`
}

/**
 * 변화 표기: 0.123 → '+12.3%', -0.04 → '−4%'. 0이면 '0%'.
 * unit이 '%p'이면 비율끼리의 차이(퍼센트포인트)로 적는다: 0.008 → '+0.8%p'
 */
export function formatChange(change: number, digits = 1, unit: '%' | '%p' = '%'): string {
  const rounded = Number((change * 100).toFixed(digits))
  if (rounded === 0) return `0${unit}`
  return `${rounded > 0 ? '+' : '−'}${formatNumber(Math.abs(rounded))}${unit}`
}

/** 이전 값 대비 변화율. 이전 값이 0이면 비교할 수 없으므로 null. */
export function changeRatio(current: number, previous: number): number | null {
  if (previous === 0) return null
  return (current - previous) / Math.abs(previous)
}
