import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '../../ui-kit/Button'
import { Dialog } from '../../ui-kit/Dialog'
import { SelectField, TextField } from '../../ui-kit/Field'
import { uiText } from '../../ui-kit/locale'
import { Notice } from '../../ui-kit/Notice'
import { COLUMN_TITLE_MAX, validateColumnTitle } from './board'
import type { BoardColumn } from './types'

export interface ColumnDialogProps {
  column: BoardColumn
  columns: BoardColumn[]
  /** 이 열에 있는 카드 수 (지울 때 옮길 열을 물을지 정한다) */
  cardCount: number
  onClose: () => void
  /** 없으면 이름 바꾸기 없이 삭제만 묻는다 */
  onRename?: (title: string) => Promise<void>
  /** 없거나 열이 하나뿐이면 삭제 버튼을 숨긴다. moveTo: 카드를 옮길 열 (카드가 없으면 null) */
  onDelete?: (moveTo: string | null) => Promise<void>
}

/** 열 편집: 이름 바꾸기와 삭제 (카드가 있으면 옮길 열을 고른 뒤 지운다). */
export function ColumnDialog({ column, columns, cardCount, onClose, onRename, onDelete }: ColumnDialogProps) {
  const others = columns.filter((c) => c.id !== column.id)
  const [mode, setMode] = useState<'edit' | 'delete'>(onRename ? 'edit' : 'delete')
  const [title, setTitle] = useState(column.title)
  // 카드를 옮길 열: 바로 왼쪽 열, 없으면 오른쪽 열
  const [moveTo, setMoveTo] = useState(() => {
    const index = columns.findIndex((c) => c.id === column.id)
    return (columns[index - 1] ?? columns[index + 1])?.id ?? ''
  })
  const [titleError, setTitleError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const formId = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const deleteRef = useRef<HTMLDivElement>(null)
  const switched = useRef(false)

  // 이름 바꾸기 ↔ 삭제 확인을 오갈 때 누른 버튼이 사라지므로 포커스를 새 내용으로 옮긴다.
  useEffect(() => {
    if (!switched.current) return
    if (mode === 'delete') deleteRef.current?.focus()
    else formRef.current?.querySelector('input')?.focus()
  }, [mode])

  function switchTo(next: 'edit' | 'delete') {
    switched.current = true
    setSaveError(null)
    setMode(next)
  }

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setSaveError(null)
    try {
      await action()
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : '저장하지 못했습니다.')
      setBusy(false)
    }
  }

  function save(event: FormEvent) {
    event.preventDefault()
    if (!onRename) return
    if (title.trim() === column.title) return onClose()
    const problem = validateColumnTitle(columns, title, column.id)
    if (problem) return setTitleError(problem)
    void run(() => onRename(title.trim()))
  }

  if (mode === 'delete' && onDelete) {
    return (
      <Dialog
        open
        title={`‘${column.title}’ 열을 삭제할까요?`}
        onClose={onClose}
        footer={
          <>
            <Button onClick={onRename ? () => switchTo('edit') : onClose} disabled={busy}>
              {uiText.cancel}
            </Button>
            <Button variant="danger" busy={busy} onClick={() => void run(() => onDelete(cardCount > 0 ? moveTo : null))}>
              열 삭제
            </Button>
          </>
        }
      >
        <div ref={deleteRef} tabIndex={-1} className="kb-col-dialog">
          {saveError && <Notice tone="danger">{saveError}</Notice>}
          {cardCount > 0 ? (
            <>
              <p>이 열에 있는 카드 {cardCount}장을 고른 열의 맨 끝으로 옮긴 뒤 열을 지웁니다.</p>
              <SelectField
                label="카드를 옮길 열"
                value={moveTo}
                options={others.map((c) => ({ value: c.id, label: c.title }))}
                onChange={(e) => setMoveTo(e.target.value)}
              />
            </>
          ) : (
            <p>빈 열입니다. 지운 뒤에는 되돌릴 수 없습니다.</p>
          )}
        </div>
      </Dialog>
    )
  }

  return (
    <Dialog
      open
      title="열 편집"
      onClose={onClose}
      footer={
        <>
          {onDelete && others.length > 0 && (
            <Button variant="ghost" icon="trash" className="kb-panel__delete" disabled={busy} onClick={() => switchTo('delete')}>
              열 삭제
            </Button>
          )}
          <Button onClick={onClose} disabled={busy}>
            {uiText.cancel}
          </Button>
          <Button type="submit" form={formId} variant="primary" busy={busy}>
            {uiText.save}
          </Button>
        </>
      }
    >
      <form ref={formRef} id={formId} className="kb-col-dialog" noValidate onSubmit={save}>
        {saveError && <Notice tone="danger">{saveError}</Notice>}
        <TextField
          label="열 이름"
          required
          value={title}
          maxLength={COLUMN_TITLE_MAX}
          error={titleError ?? undefined}
          onChange={(e) => {
            setTitle(e.target.value)
            setTitleError(null)
          }}
        />
      </form>
    </Dialog>
  )
}
