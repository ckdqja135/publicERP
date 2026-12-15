import { useId, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'

/**
 * 선·막대 차트가 함께 쓰는 틀: 세로축 눈금, 가는 눈금선, x축 라벨, 마우스·키보드로 고르는 위치, 툴팁.
 * - 위치 i의 가로 위치는 칸 가운데((i + 0.5) / count)다.
 * - 그림은 퍼센트로 놓으므로 폭을 재지 않고도 화면 크기에 맞게 늘어난다 (서버 렌더링에서도 같은 모양).
 * - 키보드: 차트에 포커스를 두고 ← → Home End로 값을 하나씩 읽는다. 읽은 값은 스크린리더에도 알린다.
 */
export interface XYFrameProps {
  count: number
  /** x축 라벨 (짧게) */
  labels: string[]
  ticks: number[]
  formatTick: (value: number) => string
  /** 그림 영역 높이(px). x축 라벨은 이 높이 밖에 놓인다. */
  height: number
  /** 스크린리더용 한 줄 요약 */
  summary: string
  /** 고른 위치의 툴팁 내용 */
  renderTooltip: (index: number) => ReactNode
  /** 고른 위치를 글로 (키보드로 옮길 때 스크린리더에 알린다) */
  describe: (index: number) => string
  /** 고른 위치에 세로선을 그린다 (선 차트) */
  crosshair?: boolean
  /** 그림 층. 고른 위치(없으면 null)를 받아 그린다. */
  children: (active: number | null) => ReactNode
}

/** 위치 i의 가로 위치(%) */
export const xPercent = (index: number, count: number) => ((index + 0.5) / count) * 100

/** 라벨이 겹치지 않게 몇 칸마다 적을지. 마지막(가장 최근) 칸은 항상 적는다. */
function labelStep(count: number, max: number) {
  return Math.max(1, Math.ceil(count / max))
}

export function XYFrame({ count, labels, ticks, formatTick, height, summary, renderTooltip, describe, crosshair, children }: XYFrameProps) {
  const hintId = useId()
  const [active, setActive] = useState<number | null>(null)
  const [announce, setAnnounce] = useState('')
  const top = ticks.at(-1) || 1
  const wideStep = labelStep(count, 12)
  const narrowStep = labelStep(count, 6)

  function pick(index: number, fromKeyboard: boolean) {
    const next = Math.min(count - 1, Math.max(0, index))
    setActive(next)
    if (fromKeyboard) setAnnounce(describe(next))
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    if (rect.width === 0) return
    pick(Math.floor(((event.clientX - rect.left) / rect.width) * count), false)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = active ?? count - 1
    const moves: Record<string, number> = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: count - 1 }
    const next = moves[event.key]
    if (next === undefined) return
    event.preventDefault()
    pick(active === null ? count - 1 : next, true)
  }

  const tipX = active === null ? 0 : xPercent(active, count)
  // 툴팁은 고른 위치의 오른쪽에, 오른쪽 절반에서는 왼쪽에 띄워 세로선과 점을 가리지 않는다.
  const tipSide = tipX > 55 ? 'before' : 'after'

  return (
    <div className="chr-xy">
      <div className="chr-xy__ticks erp-num" style={{ height }} aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} style={{ bottom: `${(t / top) * 100}%` }}>
            {formatTick(t)}
          </span>
        ))}
      </div>
      <div className="chr-xy__main">
        <div
          className="chr-xy__plot"
          style={{ height }}
          tabIndex={0}
          role="group"
          aria-roledescription="차트"
          aria-label={summary}
          aria-describedby={hintId}
          onPointerMove={onPointerMove}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKeyDown}
          onFocus={(event) => {
            if (event.currentTarget.matches(':focus-visible')) pick(count - 1, true)
          }}
          onBlur={() => {
            setActive(null)
            setAnnounce('')
          }}
        >
          <div className="chr-xy__grid" aria-hidden="true">
            {ticks.map((t) => (
              <span key={t} style={{ bottom: `${(t / top) * 100}%` }} />
            ))}
          </div>
          <div className="chr-xy__layer" aria-hidden="true">
            {crosshair && active !== null && <span className="chr-xy__cross" style={{ left: `${tipX}%` }} />}
            {children(active)}
          </div>
          {active !== null && (
            <div className={`chr-tip chr-tip--${tipSide}`} style={{ left: `${tipX}%` }} aria-hidden="true">
              {renderTooltip(active)}
            </div>
          )}
        </div>
        <div className="chr-xy__labels erp-num" aria-hidden="true">
          {labels.map((label, i) => {
            const wide = (count - 1 - i) % wideStep === 0
            const narrow = (count - 1 - i) % narrowStep === 0
            if (!wide && !narrow) return null
            const only = wide && !narrow ? ' chr-xy__label--wide' : !wide && narrow ? ' chr-xy__label--narrow' : ''
            return (
              <span key={`${label}-${i}`} className={`chr-xy__label${only}`} style={{ left: `${xPercent(i, count)}%` }}>
                {label}
              </span>
            )
          })}
        </div>
      </div>
      <span id={hintId} className="erp-visually-hidden">
        왼쪽·오른쪽 화살표 키로 값을 하나씩 읽습니다. 모든 값은 ‘표로 보기’에서도 볼 수 있습니다.
      </span>
      <span className="erp-visually-hidden" aria-live="polite">
        {announce}
      </span>
    </div>
  )
}

export interface TooltipRow {
  name: string
  value: string
  color?: string
}

/** 툴팁 내용: 제목, 계열별 값 (값을 굵게, 이름은 뒤에), 색은 짧은 선으로 표시 */
export function TooltipContent({ title, rows, footer }: { title: string; rows: TooltipRow[]; footer?: ReactNode }) {
  return (
    <>
      <span className="chr-tip__title">{title}</span>
      {rows.map((row) => (
        <span key={row.name} className="chr-tip__row">
          {row.color && <span className="chr-tip__key" style={{ background: row.color }} />}
          <strong className="erp-num">{row.value}</strong>
          <span className="chr-tip__name">{row.name}</span>
        </span>
      ))}
      {footer && <span className="chr-tip__footer">{footer}</span>}
    </>
  )
}
