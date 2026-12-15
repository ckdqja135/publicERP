import { useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '../../ui-kit/Button'
import { Panel } from '../../ui-kit/Panel'
import type { ChartColor } from './types'

/**
 * 색 번호 → CSS 색 (charts.css의 변수).
 * 'accent'는 --chr-accent를 따로 정하지 않으면 그 자리의 ui-kit 주요 색(--erp-color-primary)을 쓴다.
 * (:root에서 var()로 이어 두면 테마를 바꾼 영역에서도 :root 값이 그대로 내려오므로 쓰는 자리에서 읽는다.)
 */
export function chartColor(color: ChartColor): string {
  return color === 'accent' ? 'var(--chr-accent, var(--erp-color-primary))' : `var(--chr-${color})`
}

/** 마크(선·막대·점)에 색을 넘기는 인라인 스타일. 글자에는 쓰지 않는다 (글자는 항상 본문 색). */
export function colorStyle(color: ChartColor): CSSProperties {
  return { '--chr-c': chartColor(color) } as CSSProperties
}

export interface LegendItem {
  name: string
  color: ChartColor
  /** 선 차트는 'line', 막대·면은 'box'(기본) */
  shape?: 'line' | 'box'
}

/** 범례. 계열이 둘 이상일 때 항상 보여준다 (색만으로 구분하지 않도록 이름을 함께 적는다). */
export function Legend({ items }: { items: LegendItem[] }) {
  return (
    <ul className="chr-legend" aria-label="범례">
      {items.map((item) => (
        <li key={item.name}>
          <span className={`chr-key chr-key--${item.shape ?? 'box'}`} style={colorStyle(item.color)} aria-hidden="true" />
          {item.name}
        </li>
      ))}
    </ul>
  )
}

export interface ChartCardProps {
  title: string
  /** 제목 아래 한 줄 (기간·단위·기준) */
  description?: ReactNode
  legend?: LegendItem[]
  /** ‘표로 보기’를 눌렀을 때 차트 대신 보여줄 표. 차트의 모든 값을 담는다. */
  table?: ReactNode
  /** 차트 아래 설명 */
  footnote?: ReactNode
  className?: string
  children: ReactNode
}

/** 차트 한 장의 틀: 제목, 범례, 차트 ↔ 표 전환. 표는 툴팁 없이도 모든 값을 읽을 수 있게 하는 대체 수단이다. */
export function ChartCard({ title, description, legend, table, footnote, className, children }: ChartCardProps) {
  const [showTable, setShowTable] = useState(false)
  return (
    <Panel
      className={['chr-card', className].filter(Boolean).join(' ')}
      title={title}
      actions={
        table && (
          <Button size="sm" variant="ghost" icon="table" aria-pressed={showTable} onClick={() => setShowTable((v) => !v)}>
            표로 보기
          </Button>
        )
      }
    >
      {description && <p className="chr-card__description">{description}</p>}
      {legend && legend.length > 1 && !showTable && <Legend items={legend} />}
      {showTable ? <div className="chr-card__table">{table}</div> : children}
      {footnote && <p className="chr-card__footnote">{footnote}</p>}
    </Panel>
  )
}

export interface ChartTableProps {
  caption: string
  columns: string[]
  /** 첫 칸은 행 제목, 나머지는 값 (형식화한 문자열) */
  rows: string[][]
}

/** 차트의 값을 그대로 옮긴 표. 첫 열은 행 제목, 나머지 열은 오른쪽 정렬 숫자다. */
export function ChartTable({ caption, columns, rows }: ChartTableProps) {
  return (
    <div className="erp-table-wrap chr-table">
      <table className="erp-table erp-table--compact">
        <caption className="erp-visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={c} scope="col" className={i > 0 ? 'erp-table__cell--end' : undefined}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([head, ...cells]) => (
            <tr key={head}>
              <th scope="row">{head}</th>
              {cells.map((cell, i) => (
                <td key={columns[i + 1] ?? i} className="erp-table__cell--end erp-num">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
