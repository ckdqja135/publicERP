import { useId, type ReactNode } from 'react'
import { Icon } from './Icon'
import { formatNumber } from './locale'

interface ToolbarProps {
  /** 스크린리더에서 이 검색 영역을 부르는 이름 (예: '주문 검색') */
  label: string
  children: ReactNode
  /** 오른쪽 끝에 놓을 요소 (결과 건수, 초기화 버튼 등) */
  end?: ReactNode
}

/** 목록 위의 검색·필터 영역. */
export function Toolbar({ label, children, end }: ToolbarProps) {
  return (
    <div className="erp-toolbar" role="search" aria-label={label}>
      <div className="erp-toolbar__main">{children}</div>
      {end && <div className="erp-toolbar__end">{end}</div>}
    </div>
  )
}

interface SearchInputProps {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

export function SearchInput({ label, value, onChange, placeholder }: SearchInputProps) {
  const id = useId()
  return (
    <div className="erp-search">
      <label htmlFor={id} className="erp-visually-hidden">
        {label}
      </label>
      <Icon name="search" className="erp-search__icon" />
      <input
        id={id}
        type="search"
        className="erp-input erp-search__input"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

export interface SegmentOption<V extends string> {
  value: V
  label: string
  count?: number
}

interface SegmentedFilterProps<V extends string> {
  label: string
  options: SegmentOption<V>[]
  value: V
  onChange: (value: V) => void
}

/** 상태별 건수를 함께 보여주는 필터 버튼 묶음. 선택 상태는 aria-pressed로 전달한다. */
export function SegmentedFilter<V extends string>({ label, options, value, onChange }: SegmentedFilterProps<V>) {
  return (
    <div className="erp-segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="erp-segmented__item"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {option.count !== undefined && <span className="erp-segmented__count">{formatNumber(option.count)}</span>}
        </button>
      ))}
    </div>
  )
}
