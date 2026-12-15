import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '../../ui-kit/Button'
import { ConfirmDialog } from '../../ui-kit/Dialog'
import { focusFirstInvalid, SelectField, TextField } from '../../ui-kit/Field'
import { Icon } from '../../ui-kit/Icon'
import { addDaysToKey, uiText } from '../../ui-kit/locale'
import { Notice } from '../../ui-kit/Notice'
import {
  durationDays,
  groupTasks,
  hasDraftErrors,
  isOverdue,
  normalizeDraft,
  taskDates,
  taskStatuses,
  taskStatusMeta,
  TITLE_MAX,
  validateTaskDraft,
  type TaskDraftErrors,
} from './schedule'
import { shortDate } from './timeline'
import type { ScheduleTask, TaskDraft, TaskStatus } from './types'

export interface TaskPanelProps {
  /** 고칠 작업. 없으면 새 작업을 만든다. */
  task?: ScheduleTask
  /** 새 작업의 묶음 기본값 */
  initialGroup?: string
  /** 선행 작업 선택지와 검증에 쓰는 전체 작업 */
  tasks: ScheduleTask[]
  groups: string[]
  assignees: string[]
  today: string
  onClose: () => void
  /** 검증을 통과한 값만 온다. 예외 메시지는 패널 안에 오류로 보여준다. */
  onSave: (draft: TaskDraft) => Promise<void>
  onDelete?: () => Promise<void>
}

const NEW_TASK_DAYS = 5

function toDraft(task: ScheduleTask): TaskDraft {
  return {
    title: task.title,
    group: task.group,
    ...(task.assignee ? { assignee: task.assignee } : {}),
    status: task.status,
    start: task.start,
    end: task.end,
    ...(task.milestone ? { milestone: true } : {}),
    dependsOn: task.dependsOn,
  }
}

/** 작업 상세·편집. 넓은 화면에서는 타임라인 옆 패널, 좁은 화면에서는 시트 안에 놓인다. */
export function TaskPanel({ task, initialGroup, tasks, groups, assignees, today, onClose, onSave, onDelete }: TaskPanelProps) {
  const [draft, setDraft] = useState<TaskDraft>(() =>
    task
      ? toDraft(task)
      : {
          title: '',
          group: initialGroup ?? groups[0] ?? '',
          status: 'todo',
          start: today,
          end: addDaysToKey(today, NEW_TASK_DAYS - 1),
          dependsOn: [],
        },
  )
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  // 끌어서 날짜를 바꾸는 등 작업이 바깥에서 바뀌면 입력란을 새 값으로 다시 채운다.
  // 다시 마운트하지 않으므로 키보드로 막대를 옮기는 동안에도 포커스가 막대에 남는다.
  const version = task ? `${task.updatedAt ?? ''}:${task.start}:${task.end}` : ''
  const [syncedVersion, setSyncedVersion] = useState(version)
  if (task && version !== syncedVersion) {
    setSyncedVersion(version)
    setDraft(toDraft(task))
    setSubmitted(false)
    setSaveError(null)
  }
  const formRef = useRef<HTMLFormElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const headingId = useId()
  const depsId = useId()

  // 열리면 제목으로 포커스를 옮기고, 닫힐 때 포커스가 갈 곳을 잃었으면 연 자리로 돌려준다.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    headingRef.current?.focus()
    return () => {
      if (!document.activeElement || document.activeElement === document.body) previous?.focus()
    }
  }, [])

  const errors: TaskDraftErrors = submitted ? validateTaskDraft(draft, { tasks, id: task?.id }) : {}
  const errorCount = Object.keys(errors).length
  const set = (patch: Partial<TaskDraft>) => setDraft((d) => ({ ...d, ...patch }))
  const undated = draft.start === null && draft.end === null
  const dates = taskDates({ start: draft.start, end: draft.milestone ? draft.start : draft.end })
  const byId = new Map(tasks.map((t) => [t.id, t]))
  const lateDeps = draft.start
    ? draft.dependsOn.flatMap((id) => {
        const end = byId.get(id)?.end
        return end && end >= (draft.start as string) ? [{ id, title: byId.get(id)?.title ?? id, end }] : []
      })
    : []

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    const found = validateTaskDraft(draft, { tasks, id: task?.id })
    if (hasDraftErrors(found)) {
      // 오류 문구가 그려진 뒤 첫 오류 입력으로 옮긴다.
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
      return
    }
    setBusy(true)
    setSaveError(null)
    try {
      // 서랍은 모든 항목을 보낸다. 비운 항목도 지워지도록 undefined로 넘긴다 (updateTask는 넘긴 항목만 바꾼다).
      await onSave({ assignee: undefined, milestone: undefined, ...normalizeDraft(draft) })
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

  const candidates = groupTasks(tasks.filter((t) => t.id !== task?.id), groups)
  let depsHint: ReactNode = null
  if (errors.dependsOn) {
    depsHint = (
      <p className="erp-field__error">
        <Icon name="error" size={14} />
        {errors.dependsOn}
      </p>
    )
  } else if (lateDeps.length > 0) {
    depsHint = (
      <p className="gnt-panel__warn">
        <Icon name="alert" size={14} />
        {lateDeps.map((d) => `‘${d.title}’(${shortDate(d.end)} 종료)`).join(', ')}이 끝나기 전에 시작합니다. 시작일을 미루거나 선행 작업을
        다시 고르세요.
      </p>
    )
  }

  return (
    <section className="gnt-panel" aria-labelledby={headingId} onKeyDown={(e) => e.key === 'Escape' && !confirmDelete && onClose()}>
      <header className="gnt-panel__head">
        <div>
          <p className="gnt-panel__eyebrow erp-mono">{task ? task.id : '새 작업'}</p>
          <h2 id={headingId} ref={headingRef} tabIndex={-1} className="gnt-panel__title">
            {task ? task.title : '작업 추가'}
          </h2>
        </div>
        <Button variant="ghost" size="sm" icon="x" aria-label={uiText.close} onClick={onClose} />
      </header>

      <form ref={formRef} className="gnt-panel__form" noValidate onSubmit={submit}>
        <div className="gnt-panel__body">
          {submitted && errorCount > 0 && (
            <Notice tone="danger" title={uiText.formErrorSummary(errorCount)}>
              표시된 항목을 고친 뒤 다시 저장하세요.
            </Notice>
          )}
          {saveError && <Notice tone="danger">{saveError}</Notice>}
          {task && isOverdue(task, today) && (
            <Notice tone="warning" title="종료일이 지났습니다">
              완료로 바꾸거나 종료일을 다시 정하세요.
            </Notice>
          )}

          <TextField
            label="작업 이름"
            required
            value={draft.title}
            maxLength={TITLE_MAX}
            error={errors.title}
            onChange={(e) => set({ title: e.target.value })}
          />
          <div className="gnt-panel__row">
            <SelectField
              label="묶음"
              required
              value={draft.group}
              error={errors.group}
              options={groups.map((g) => ({ value: g, label: g }))}
              onChange={(e) => set({ group: e.target.value })}
            />
            <SelectField
              label="상태"
              value={draft.status}
              options={taskStatuses.map((s) => ({ value: s, label: taskStatusMeta[s].label }))}
              onChange={(e) => set({ status: e.target.value as TaskStatus })}
            />
          </div>
          <SelectField
            label="담당자"
            value={draft.assignee ?? ''}
            options={[{ value: '', label: '미지정' }, ...assignees.map((a) => ({ value: a, label: a }))]}
            onChange={(e) => set({ assignee: e.target.value || undefined })}
          />

          <fieldset className="gnt-panel__fieldset">
            <legend>일정</legend>
            <div className="gnt-panel__checks">
              <label className="gnt-check">
                <input
                  type="checkbox"
                  checked={undated}
                  onChange={(e) =>
                    set(
                      e.target.checked
                        ? { start: null, end: null }
                        : { start: today, end: draft.milestone ? today : addDaysToKey(today, NEW_TASK_DAYS - 1) },
                    )
                  }
                />
                날짜 미정
              </label>
              <label className="gnt-check">
                <input
                  type="checkbox"
                  checked={Boolean(draft.milestone)}
                  onChange={(e) => set(e.target.checked ? { milestone: true, end: draft.start } : { milestone: undefined, end: draft.start })}
                />
                마일스톤 (하루짜리 기준점)
              </label>
            </div>
            {!undated && (
              <div className="gnt-panel__row">
                <TextField
                  label={draft.milestone ? '날짜' : '시작일'}
                  type="date"
                  value={draft.start ?? ''}
                  error={errors.dates}
                  onChange={(e) => set({ start: e.target.value || null, ...(draft.milestone ? { end: e.target.value || null } : {}) })}
                />
                {!draft.milestone && (
                  <TextField
                    label="종료일"
                    type="date"
                    value={draft.end ?? ''}
                    min={draft.start ?? undefined}
                    onChange={(e) => set({ end: e.target.value || null })}
                  />
                )}
              </div>
            )}
            {dates && !errors.dates && dates.end >= dates.start && (
              <p className="gnt-panel__hint erp-num">
                {draft.milestone ? `${shortDate(dates.start)} 하루` : `${shortDate(dates.start)} ~ ${shortDate(dates.end)} · ${durationDays(dates)}일 (주말 포함)`}
              </p>
            )}
            {undated && <p className="gnt-panel__hint">타임라인에서 그 줄을 눌러도 날짜를 정할 수 있습니다.</p>}
          </fieldset>

          <fieldset className="gnt-panel__fieldset" aria-describedby={depsId}>
            <legend>선행 작업</legend>
            <p id={depsId} className="gnt-panel__hint">
              고른 작업이 끝나야 이 작업을 시작할 수 있습니다. 타임라인에 화살표로 이어집니다.
            </p>
            <div className="gnt-deps">
              {candidates
                .filter((g) => g.tasks.length > 0)
                .map((g) => (
                  <div key={g.name} className="gnt-deps__group" role="group" aria-label={g.name}>
                    <p className="gnt-deps__title" aria-hidden="true">
                      {g.name}
                    </p>
                    {g.tasks.map((t) => (
                      <label key={t.id} className="gnt-check gnt-deps__item">
                        <input
                          type="checkbox"
                          checked={draft.dependsOn.includes(t.id)}
                          aria-invalid={errors.dependsOn ? true : undefined}
                          onChange={(e) =>
                            set({ dependsOn: e.target.checked ? [...draft.dependsOn, t.id] : draft.dependsOn.filter((d) => d !== t.id) })
                          }
                        />
                        <span className="gnt-deps__name">{t.title}</span>
                        <span className="gnt-deps__meta erp-num">{t.end ? `${shortDate(t.end)} 종료` : '날짜 미정'}</span>
                      </label>
                    ))}
                  </div>
                ))}
            </div>
            {depsHint}
          </fieldset>
        </div>

        <footer className="gnt-panel__foot">
          {task && onDelete && (
            <Button variant="ghost" icon="trash" className="gnt-panel__delete" disabled={busy} onClick={() => setConfirmDelete(true)}>
              삭제
            </Button>
          )}
          <Button onClick={onClose} disabled={busy}>
            {uiText.cancel}
          </Button>
          <Button type="submit" variant="primary" busy={busy}>
            {task ? uiText.save : '추가'}
          </Button>
        </footer>
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="작업을 삭제할까요?"
        confirmLabel="삭제"
        tone="danger"
        busy={busy}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={remove}
      >
        <p>
          ‘{task?.title}’ 작업을 지웁니다. 이 작업을 선행 작업으로 둔 다른 작업에서도 빠집니다.
        </p>
      </ConfirmDialog>
    </section>
  )
}
