import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { Button } from '../../ui-kit/Button'
import { ConfirmDialog } from '../../ui-kit/Dialog'
import { focusFirstInvalid, SelectField, TextareaField, TextField } from '../../ui-kit/Field'
import { formatDateTime, uiText } from '../../ui-kit/locale'
import { Notice } from '../../ui-kit/Notice'
import {
  cardPriorities,
  dueState,
  hasDraftErrors,
  LABEL_MAX,
  normalizeDraft,
  priorityMeta,
  TITLE_MAX,
  validateCardDraft,
  type CardDraftErrors,
} from './board'
import type { BoardColumn, CardDraft, CardPriority, KanbanCard } from './types'

export interface CardPanelProps {
  /** 고칠 카드. 없으면 새 카드 */
  card?: KanbanCard
  /** 새 카드의 처음 값 (열, 담당자 등) */
  initial?: Partial<CardDraft>
  columns: BoardColumn[]
  /** 담당자·검수자 선택지 */
  assignees: string[]
  labels: string[]
  today: string
  onClose: () => void
  onSave: (draft: CardDraft) => Promise<void>
  onDelete?: () => Promise<void>
}

function toDraft(card: KanbanCard): CardDraft {
  return {
    title: card.title,
    status: card.status,
    ...(card.assignee ? { assignee: card.assignee } : {}),
    ...(card.reviewer ? { reviewer: card.reviewer } : {}),
    priority: card.priority,
    labels: card.labels,
    ...(card.start ? { start: card.start } : {}),
    due: card.due,
    ...(card.description ? { description: card.description } : {}),
  }
}

/** 카드 상세·편집. 보드 위 옆 서랍(CardSheet) 안에 놓인다. */
export function CardPanel({ card, initial, columns, assignees, labels, today, onClose, onSave, onDelete }: CardPanelProps) {
  const [draft, setDraft] = useState<CardDraft>(() =>
    card ? toDraft(card) : { title: '', status: columns[0]?.id ?? '', priority: 'medium', labels: [], due: null, ...initial },
  )
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  // 이 서랍에서 만든 꼬리표: 체크를 풀어도 닫기 전까지는 선택지에 남긴다.
  const [createdLabels, setCreatedLabels] = useState<string[]>([])
  const formRef = useRef<HTMLFormElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const headingId = useId()

  // 열리면 제목으로 포커스를 옮긴다 (닫힐 때는 서랍이 연 자리로 돌려준다).
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const errors: CardDraftErrors = submitted ? validateCardDraft(draft, columns) : {}
  const errorCount = Object.keys(errors).length
  const set = (patch: Partial<CardDraft>) => setDraft((d) => ({ ...d, ...patch }))
  const due = card ? dueState(card, today, columns) : null

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (hasDraftErrors(validateCardDraft(draft, columns))) {
      // 오류 문구가 그려진 뒤 첫 오류 입력으로 옮긴다.
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
      return
    }
    setBusy(true)
    setSaveError(null)
    try {
      // 서랍은 모든 항목을 보낸다. 비운 항목도 지워지도록 undefined로 넘긴다 (updateCard는 넘긴 항목만 바꾼다).
      await onSave({ assignee: undefined, reviewer: undefined, start: undefined, description: undefined, ...normalizeDraft(draft) })
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : '저장하지 못했습니다.')
      setBusy(false)
    }
  }

  async function remove() {
    if (!onDelete) return
    setBusy(true)
    setSaveError(null)
    try {
      await onDelete()
    } catch (error) {
      setConfirmDelete(false)
      setSaveError(error instanceof Error ? error.message : '삭제하지 못했습니다.')
      setBusy(false)
    }
  }

  /** 새 꼬리표를 만들어 이 카드에 붙인다. 이미 있는 이름이면 그 꼬리표를 고른다. */
  function addLabel() {
    const name = newLabel.trim()
    if (!name) return
    setCreatedLabels((prev) => (prev.includes(name) ? prev : [...prev, name]))
    if (!draft.labels.includes(name)) set({ labels: [...draft.labels, name] })
    setNewLabel('')
  }

  // 고를 수 있는 꼬리표·사람: 정한 목록 + 이 카드에만 있는 것. 꼬리표 색은 이 순서를 따른다.
  const labelOptions = [...new Set([...labels, ...createdLabels, ...draft.labels])]
  const people = [...new Set([...assignees, draft.assignee, draft.reviewer])].filter((p): p is string => Boolean(p))
  const peopleOptions = [{ value: '', label: '미지정' }, ...people.map((p) => ({ value: p, label: p }))]

  return (
    <section className="kb-panel" aria-labelledby={headingId}>
      <header className="kb-panel__head">
        <div>
          <p className="kb-panel__eyebrow erp-mono">{card ? card.id : '새 카드'}</p>
          <h2 id={headingId} ref={headingRef} tabIndex={-1} className="kb-panel__title">
            {card ? card.title : '카드 추가'}
          </h2>
        </div>
        <Button variant="ghost" size="sm" icon="x" aria-label={uiText.close} onClick={onClose} />
      </header>

      <form ref={formRef} className="kb-panel__form" noValidate onSubmit={submit}>
        <div className="kb-panel__body">
          {submitted && errorCount > 0 && (
            <Notice tone="danger" title={uiText.formErrorSummary(errorCount)}>
              표시된 항목을 고친 뒤 다시 저장하세요.
            </Notice>
          )}
          {saveError && <Notice tone="danger">{saveError}</Notice>}
          {due?.tone === 'overdue' && (
            <Notice tone="warning" title={`기한이 지났습니다 (${due.text})`}>
              끝났다면 완료 열로 옮기고, 아니면 기한을 다시 정하세요.
            </Notice>
          )}

          <TextField
            label="제목"
            required
            value={draft.title}
            maxLength={TITLE_MAX}
            error={errors.title}
            onChange={(e) => set({ title: e.target.value })}
          />
          <div className="kb-panel__row">
            <SelectField
              label="상태"
              value={draft.status}
              error={errors.status}
              options={columns.map((c) => ({ value: c.id, label: c.title }))}
              onChange={(e) => set({ status: e.target.value })}
            />
            <SelectField
              label="우선순위"
              value={draft.priority}
              options={cardPriorities.map((p) => ({ value: p, label: priorityMeta[p].label }))}
              onChange={(e) => set({ priority: e.target.value as CardPriority })}
            />
          </div>
          <div className="kb-panel__row">
            <SelectField
              label="담당자"
              value={draft.assignee ?? ''}
              options={peopleOptions}
              onChange={(e) => set({ assignee: e.target.value || undefined })}
            />
            <SelectField
              label="검수자"
              value={draft.reviewer ?? ''}
              error={errors.reviewer}
              options={peopleOptions}
              onChange={(e) => set({ reviewer: e.target.value || undefined })}
            />
          </div>
          <div className="kb-panel__row">
            <TextField
              label="시작일"
              type="date"
              value={draft.start ?? ''}
              error={errors.start}
              onChange={(e) => set({ start: e.target.value || undefined })}
            />
            <TextField
              label="기한"
              type="date"
              value={draft.due ?? ''}
              error={errors.due}
              onChange={(e) => set({ due: e.target.value || null })}
            />
          </div>

          <fieldset className="kb-panel__fieldset">
            <legend>꼬리표</legend>
            <div className="kb-panel__labels">
              {labelOptions.map((l, i) => (
                <label key={l} className="kb-label-check" style={{ '--kb-c': `var(--kb-hue-${(i % 6) + 1})` } as CSSProperties}>
                  <input
                    type="checkbox"
                    checked={draft.labels.includes(l)}
                    onChange={(e) => set({ labels: e.target.checked ? [...draft.labels, l] : draft.labels.filter((x) => x !== l) })}
                  />
                  {l}
                </label>
              ))}
            </div>
            <div className="kb-label-new">
              <input
                className="erp-input kb-label-new__input"
                aria-label="새 꼬리표 이름"
                placeholder="새 꼬리표 이름"
                value={newLabel}
                maxLength={LABEL_MAX}
                autoComplete="off"
                onChange={(e) => setNewLabel(e.target.value)}
                onKeyDown={(e) => {
                  // 서랍 전체가 저장되지 않도록 Enter는 여기서 막는다. 한글 조합 중 Enter는 글자 확정이므로 건너뛴다.
                  if (e.key !== 'Enter') return
                  e.preventDefault()
                  if (!e.nativeEvent.isComposing) addLabel()
                }}
              />
              <Button size="sm" icon="plus" disabled={!newLabel.trim()} onClick={addLabel}>
                꼬리표 추가
              </Button>
            </div>
            {errors.labels && (
              <p className="erp-field__error" role="alert">
                {errors.labels}
              </p>
            )}
          </fieldset>

          <TextareaField
            label="설명"
            rows={5}
            value={draft.description ?? ''}
            placeholder="배경, 할 일, 참고 링크 등을 적습니다."
            onChange={(e) => set({ description: e.target.value || undefined })}
          />

          {card && (card.createdAt || card.updatedAt) && (
            <dl className="kb-panel__meta">
              {card.createdAt && (
                <>
                  <dt>만든 시각</dt>
                  <dd>{formatDateTime(card.createdAt)}</dd>
                </>
              )}
              {card.updatedAt && (
                <>
                  <dt>바꾼 시각</dt>
                  <dd>{formatDateTime(card.updatedAt)}</dd>
                </>
              )}
            </dl>
          )}
        </div>

        <footer className="kb-panel__foot">
          {card && onDelete && (
            <Button variant="ghost" icon="trash" className="kb-panel__delete" disabled={busy} onClick={() => setConfirmDelete(true)}>
              삭제
            </Button>
          )}
          <Button onClick={onClose} disabled={busy}>
            {uiText.cancel}
          </Button>
          <Button type="submit" variant="primary" busy={busy}>
            {card ? uiText.save : '추가'}
          </Button>
        </footer>
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="카드를 삭제할까요?"
        confirmLabel="삭제"
        tone="danger"
        busy={busy}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={remove}
      >
        <p>‘{card?.title}’ 카드를 지웁니다. 지운 뒤에는 되돌릴 수 없습니다.</p>
      </ConfirmDialog>
    </section>
  )
}
