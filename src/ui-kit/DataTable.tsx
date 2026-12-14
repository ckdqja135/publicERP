import { useId, type ReactNode } from 'react'
import { Icon } from './Icon'
import { uiText } from './locale'

export type SortDirection = 'asc' | 'desc'

export interface SortState<K extends string = string> {
  key: K
  direction: SortDirection
}

export interface Column<T> {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  align?: 'start' | 'end' | 'center'
  width?: string
  /** 정렬 가능 열. 정렬 자체는 표 바깥(데이터를 가진 쪽)에서 한다. */
  sortable?: boolean
  /** 처음 이 열로 정렬할 때의 방향. 날짜·금액은 보통 'desc'. */
  firstSortDirection?: SortDirection
  /** 좁은 화면에서 가로로 스크롤해도 보이게 고정한다. 주요 액션 열은 'end'. */
  sticky?: 'start' | 'end'
  /** 이 열의 셀을 행 머리글(th scope=row)로 렌더링한다. */
  rowHeader?: boolean
}

interface DataTableProps<T> {
  /** 표의 이름. 화면에는 숨기고 스크린리더에만 읽힌다. */
  caption: string
  columns: Column<T>[]
  rows: T[]
  getRowKey: (row: T) => string
  sort?: SortState
  onSortChange?: (sort: SortState) => void
  isRowSelected?: (row: T) => boolean
  /** 경고가 필요한 행을 표시한다. 행 안에는 반드시 문구로 된 상태도 함께 넣는다. */
  getRowTone?: (row: T) => 'warning' | 'danger' | undefined
  /** 로딩·오류·데이터 없음 등. 지정하면 행 대신 표 본문 자리에 보여준다. */
  bodyState?: ReactNode
  density?: 'compact' | 'comfortable'
  /**
   * 좁은 화면(폭 720px 이하)에서 표 대신 보여줄 카드 한 장. 주면 그 폭에서 행이 카드 목록으로 바뀌고,
   * 정렬 가능한 열이 있으면 표 머리글 대신 쓸 정렬 선택 상자가 카드 위에 나온다.
   */
  renderCard?: (row: T) => ReactNode
}

export function DataTable<T>({
  caption,
  columns,
  rows,
  getRowKey,
  sort,
  onSortChange,
  isRowSelected,
  getRowTone,
  bodyState,
  density = 'compact',
  renderCard,
}: DataTableProps<T>) {
  const sortId = useId()
  function toggleSort(column: Column<T>) {
    if (!onSortChange) return
    if (sort?.key === column.key) {
      onSortChange({ key: column.key, direction: sort.direction === 'asc' ? 'desc' : 'asc' })
    } else {
      onSortChange({ key: column.key, direction: column.firstSortDirection ?? 'asc' })
    }
  }

  // 로딩·오류·데이터 없음일 때는 좁은 화면에서도 표 안의 상태 안내를 그대로 보여준다.
  const cards = renderCard && !bodyState
  const sortColumns = onSortChange ? columns.filter((c) => c.sortable) : []

  const table = (
    <div className={cards ? 'erp-table-wrap erp-table-wrap--has-cards' : 'erp-table-wrap'} role="region" aria-label={caption} tabIndex={0}>
      <table className={`erp-table erp-table--${density}`}>
        <caption className="erp-visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => {
              const active = sort?.key === column.key
              const ariaSort = column.sortable
                ? active
                  ? sort.direction === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none'
                : undefined
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={ariaSort}
                  style={column.width ? { width: column.width } : undefined}
                  className={cellClass(column)}
                >
                  {column.sortable && onSortChange ? (
                    <button type="button" className="erp-table__sort" onClick={() => toggleSort(column)}>
                      {column.header}
                      <Icon
                        name={active ? (sort.direction === 'asc' ? 'chevronUp' : 'chevronDown') : 'sort'}
                        size={14}
                        className={active ? undefined : 'erp-table__sort-idle'}
                      />
                      <span className="erp-visually-hidden">
                        {active
                          ? sort.direction === 'asc'
                            ? uiText.sortAscending
                            : uiText.sortDescending
                          : uiText.sortable}
                      </span>
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {bodyState ? (
            <tr className="erp-table__state-row">
              <td colSpan={columns.length}>{bodyState}</td>
            </tr>
          ) : (
            rows.map((row) => {
              const tone = getRowTone?.(row)
              const selected = isRowSelected?.(row)
              const rowClass = [tone && `erp-table__row--${tone}`, selected && 'erp-table__row--selected']
                .filter(Boolean)
                .join(' ')
              return (
                <tr key={getRowKey(row)} className={rowClass || undefined}>
                  {columns.map((column) =>
                    column.rowHeader ? (
                      <th key={column.key} scope="row" className={cellClass(column)}>
                        {column.cell(row)}
                      </th>
                    ) : (
                      <td key={column.key} className={cellClass(column)}>
                        {column.cell(row)}
                      </td>
                    ),
                  )}
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
  if (!cards) return table

  return (
    <>
      {table}
      <div className="erp-cards">
        {sortColumns.length > 0 && (
          <div className="erp-cards__sort">
            <label htmlFor={sortId}>{uiText.sortBy}</label>
            <select
              id={sortId}
              className="erp-select erp-select--sm"
              value={sort ? `${sort.key}:${sort.direction}` : ''}
              onChange={(e) => {
                const [key = '', direction] = e.target.value.split(':')
                onSortChange?.({ key, direction: direction === 'asc' ? 'asc' : 'desc' })
              }}
            >
              {!sort && <option value="">-</option>}
              {sortColumns.flatMap((column) => {
                const name = typeof column.header === 'string' ? column.header : column.key
                const directions: SortDirection[] = column.firstSortDirection === 'desc' ? ['desc', 'asc'] : ['asc', 'desc']
                return directions.map((direction) => (
                  <option key={`${column.key}:${direction}`} value={`${column.key}:${direction}`}>
                    {uiText.sortOption(name, direction)}
                  </option>
                ))
              })}
            </select>
          </div>
        )}
        <ul className="erp-cards__list" aria-label={caption}>
          {rows.map((row) => (
            <li key={getRowKey(row)} className="erp-card">
              {renderCard(row)}
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

function cellClass<T>(column: Column<T>) {
  return (
    [
      column.align && column.align !== 'start' && `erp-table__cell--${column.align}`,
      column.sticky && `erp-table__cell--sticky-${column.sticky}`,
    ]
      .filter(Boolean)
      .join(' ') || undefined
  )
}
