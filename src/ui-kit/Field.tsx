import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { Icon } from './Icon'
import { uiText } from './locale'

interface FieldShellProps {
  label: string
  hint?: ReactNode
  error?: string
  required?: boolean
  /** 표 안의 입력처럼 시각적 라벨이 따로 있을 때 라벨을 화면에서만 숨긴다. */
  labelHidden?: boolean
  className?: string
}

export interface ControlProps {
  id: string
  /** 브라우저 기본 검증 말풍선 대신 화면의 오류 문구를 쓰므로 required 대신 aria-required를 쓴다. */
  'aria-required'?: true
  'aria-invalid'?: true
  'aria-describedby'?: string
}

interface FieldProps extends FieldShellProps {
  children: (control: ControlProps) => ReactNode
}

/** 라벨·도움말·오류 문구를 입력 요소와 연결한다. 어떤 입력 요소든 render prop으로 받는다. */
export function Field({ label, hint, error, required, labelHidden, className, children }: FieldProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined
  return (
    <div className={['erp-field', error && 'erp-field--invalid', className].filter(Boolean).join(' ')}>
      <label htmlFor={id} className={labelHidden ? 'erp-visually-hidden' : 'erp-field__label'}>
        {label}
        {required && (
          <span className="erp-field__required">
            <span aria-hidden="true"> *</span>
            <span className="erp-visually-hidden"> ({uiText.required})</span>
          </span>
        )}
      </label>
      {children({ id, 'aria-required': required ? true : undefined, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy })}
      {error && (
        <p id={errorId} className="erp-field__error">
          <Icon name="error" size={14} />
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className="erp-field__hint">
          {hint}
        </p>
      )}
    </div>
  )
}

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'required'>

export function TextField({ label, hint, error, required, labelHidden, className, ...input }: FieldShellProps & InputProps) {
  return (
    <Field label={label} hint={hint} error={error} required={required} labelHidden={labelHidden} className={className}>
      {(control) => <input {...input} {...control} className="erp-input" />}
    </Field>
  )
}

export interface SelectOption {
  value: string
  label: string
}

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'required'> & { options: SelectOption[] }

export function SelectField({
  label,
  hint,
  error,
  required,
  labelHidden,
  className,
  options,
  ...select
}: FieldShellProps & SelectProps) {
  return (
    <Field label={label} hint={hint} error={error} required={required} labelHidden={labelHidden} className={className}>
      {(control) => (
        <select {...select} {...control} className="erp-select">
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  )
}

type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id' | 'required'>

export function TextareaField({
  label,
  hint,
  error,
  required,
  labelHidden,
  className,
  ...textarea
}: FieldShellProps & TextareaProps) {
  return (
    <Field label={label} hint={hint} error={error} required={required} labelHidden={labelHidden} className={className}>
      {(control) => <textarea {...textarea} {...control} className="erp-textarea" />}
    </Field>
  )
}

/** 폼 제출 시 첫 번째 오류 입력으로 포커스를 옮긴다. */
export function focusFirstInvalid(form: HTMLElement | null) {
  form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}
