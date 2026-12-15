import { useId, useState, type KeyboardEvent, type PointerEvent } from 'react'

export interface HeatmapProps {
  /** 행 라벨 (예: 요일) */
  rows: readonly string[]
  /** 열 라벨 (예: 0~23시) */
  columns: readonly string[]
  /** values[행][열] */
  values: number[][]
  formatValue: (value: number) => string
  /** 칸 이름 (툴팁·스크린리더, 예: ‘화요일 14시’) */
  cellTitle: (row: number, column: number) => string
  /** 스크린리더용 한 줄 요약 */
  summary: string
  /** 열 라벨을 몇 칸마다 적을지 (기본 3) */
  columnLabelEvery?: number
  /** 색 단계 수 (기본 5). 0은 빈 칸 색이다. */
  levels?: number
}

/** 값의 크기를 한 가지 색의 진하기로 보여주는 격자. 마우스·키보드(화살표 키)로 칸 값을 읽는다. */
export function Heatmap({ rows, columns, values, formatValue, cellTitle, summary, columnLabelEvery = 3, levels = 5 }: HeatmapProps) {
  const hintId = useId()
  const [active, setActive] = useState<[number, number] | null>(null)
  const [announce, setAnnounce] = useState('')
  const max = Math.max(0, ...values.flat())
  const level = (v: number) => (v <= 0 || max === 0 ? 0 : Math.min(levels, Math.ceil((v / max) * levels)))
  const describe = (r: number, c: number) => `${cellTitle(r, c)} ${formatValue(values[r]?.[c] ?? 0)}`

  function pick(r: number, c: number, fromKeyboard: boolean) {
    const next: [number, number] = [Math.min(rows.length - 1, Math.max(0, r)), Math.min(columns.length - 1, Math.max(0, c))]
    setActive(next)
    if (fromKeyboard) setAnnounce(describe(...next))
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-cell]')
    if (!cell) return
    const [r, c] = (cell.dataset.cell ?? '0-0').split('-').map(Number) as [number, number]
    pick(r, c, false)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const [r, c] = active ?? [0, 0]
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [r, c - 1],
      ArrowRight: [r, c + 1],
      ArrowUp: [r - 1, c],
      ArrowDown: [r + 1, c],
      Home: [r, 0],
      End: [r, columns.length - 1],
    }
    const next = moves[event.key]
    if (!next) return
    event.preventDefault()
    pick(...(active ? next : ([0, 0] as [number, number])), true)
  }

  return (
    <div className="chr-heat">
      <div
        className="chr-heat__grid"
        style={{ gridTemplateColumns: `auto repeat(${columns.length}, minmax(0, 1fr))` }}
        tabIndex={0}
        role="group"
        aria-roledescription="히트맵"
        aria-label={summary}
        aria-describedby={hintId}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKeyDown}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) pick(0, 0, true)
        }}
        onBlur={() => {
          setActive(null)
          setAnnounce('')
        }}
      >
        <span aria-hidden="true" />
        {columns.map((c, i) => (
          <span key={c} className="chr-heat__col erp-num" aria-hidden="true">
            {i % columnLabelEvery === 0 ? c : ''}
          </span>
        ))}
        {rows.map((row, r) => (
          <div key={row} className="chr-heat__row" aria-hidden="true">
            <span className="chr-heat__rowlabel">{row}</span>
            {columns.map((col, c) => {
              const isActive = active?.[0] === r && active[1] === c
              return (
                <span
                  key={col}
                  data-cell={`${r}-${c}`}
                  className={`chr-heat__cell chr-heat__cell--${level(values[r]?.[c] ?? 0)}${isActive ? ' chr-heat__cell--active' : ''}`}
                >
                  {isActive && (
                    <span className={`chr-tip chr-tip--${c < columns.length * 0.22 ? 'start' : c > columns.length * 0.78 ? 'end' : 'center'} chr-heat__tip`}>
                      <span className="chr-tip__title">{cellTitle(r, c)}</span>
                      <strong className="erp-num">{formatValue(values[r]?.[c] ?? 0)}</strong>
                    </span>
                  )}
                </span>
              )
            })}
          </div>
        ))}
      </div>
      <div className="chr-heat__scale" aria-hidden="true">
        <span>적음</span>
        {Array.from({ length: levels + 1 }, (_, i) => (
          <span key={i} className={`chr-heat__cell chr-heat__cell--${i}`} />
        ))}
        <span>많음 (최대 {formatValue(max)})</span>
      </div>
      <span id={hintId} className="erp-visually-hidden">
        화살표 키로 칸을 옮기며 값을 읽습니다. 모든 값은 ‘표로 보기’에서도 볼 수 있습니다.
      </span>
      <span className="erp-visually-hidden" aria-live="polite">
        {announce}
      </span>
    </div>
  )
}
