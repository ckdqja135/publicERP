import { useRef, useState } from 'react'
import { Button } from '../../ui-kit/Button'
import { focusFirstInvalid, SelectField, TextareaField, TextField } from '../../ui-kit/Field'
import { Icon } from '../../ui-kit/Icon'
import { addDaysToKey, formatCurrency, toDateKey, uiText } from '../../ui-kit/locale'
import { Notice } from '../../ui-kit/Notice'
import { Panel } from '../../ui-kit/Panel'
import { PageHeader } from '../../ui-kit/PageHeader'
import { StateView } from '../../ui-kit/StateView'
import type { PurchaseDraft, PurchaseRequest } from './types'
import {
  canEditPurchase,
  countDraftErrors,
  departments,
  draftFromRequest,
  purchaseStatusMeta,
  purchaseTotal,
  validatePurchaseDraft,
  type PurchaseDraftErrors,
} from './workflow'

export type PurchaseSubmitIntent = 'save' | 'submit'

export interface PurchaseFormPageProps {
  /** 'edit'이면 request를 수정한다. request가 없으면 '찾을 수 없음'을 보여준다. */
  mode?: 'create' | 'edit'
  request?: PurchaseRequest
  /** 새 요청의 요청자 기본값 (로그인한 사용자 이름 등) */
  defaultRequester?: string
  onCancel: () => void
  /**
   * 저장. intent가 'submit'이면 저장 후 바로 승인 요청한다.
   * 화면은 validatePurchaseDraft를 통과한 값만 보낸다. 예외가 나면 그 메시지를 보여준다.
   */
  onSubmit: (draft: PurchaseDraft, intent: PurchaseSubmitIntent) => void | Promise<void>
  loading?: boolean
  error?: string | null
  onRetry?: () => void
}

/** 입력 중인 품목 행. 숫자는 지우고 다시 쓸 수 있도록 문자열로 들고 있는다. */
interface LineInput {
  id: string
  name: string
  spec: string
  quantity: string
  unitPrice: string
}

const toNumber = (text: string) => (text.trim() === '' ? Number.NaN : Number(text))

export function PurchaseFormPage({
  mode = 'create',
  request,
  defaultRequester = '',
  onCancel,
  onSubmit,
  loading,
  error,
  onRetry,
}: PurchaseFormPageProps) {
  const isEdit = mode === 'edit'
  const title = isEdit ? `${request?.id ?? '구매 요청'} 수정` : '구매 요청 등록'
  const cancelButton = (
    <Button icon="arrowLeft" onClick={onCancel}>
      {uiText.cancel}
    </Button>
  )

  if (loading || error || (isEdit && (!request || !canEditPurchase(request)))) {
    return (
      <div className="erp-page">
        <PageHeader title={title} actions={cancelButton} />
        <div className="erp-panel">
          {loading ? (
            <StateView kind="loading" />
          ) : error ? (
            <StateView kind="error" description={error} onRetry={onRetry} />
          ) : (
            <StateView
              kind="not-found"
              title={request ? '수정할 수 없는 요청입니다' : '구매 요청을 찾을 수 없습니다'}
              description={
                request
                  ? `'${purchaseStatusMeta[request.status].label}' 상태의 요청은 수정할 수 없습니다. 작성 중인 요청만 수정할 수 있습니다.`
                  : undefined
              }
            />
          )}
        </div>
      </div>
    )
  }
  return <PurchaseForm key={request?.id ?? 'new'} request={isEdit ? request : undefined} defaultRequester={defaultRequester} title={title} onCancel={onCancel} onSubmit={onSubmit} />
}

function PurchaseForm({
  request,
  defaultRequester,
  title,
  onCancel,
  onSubmit,
}: {
  request?: PurchaseRequest
  defaultRequester: string
  title: string
  onCancel: () => void
  onSubmit: PurchaseFormPageProps['onSubmit']
}) {
  const formRef = useRef<HTMLFormElement>(null)
  // 새 품목 행의 임시 id 번호. 이벤트 처리 중에만 늘린다.
  const lineSeq = useRef(1)
  const blankLine = (id: string): LineInput => ({ id, name: '', spec: '', quantity: '1', unitPrice: '' })
  const addLine = () => {
    lineSeq.current += 1
    const id = `new-${lineSeq.current}`
    setLines((prev) => [...prev, blankLine(id)])
  }

  const [today] = useState(() => toDateKey(new Date()))
  const [fields, setFields] = useState(() => {
    const d = request ? draftFromRequest(request) : null
    return {
      title: d?.title ?? '',
      department: d?.department ?? '',
      requester: d?.requester ?? defaultRequester,
      neededBy: d?.neededBy ?? addDaysToKey(today, 7),
      vendor: d?.vendor ?? '',
      reason: d?.reason ?? '',
    }
  })
  const [lines, setLines] = useState<LineInput[]>(() =>
    request
      ? request.lines.map((l) => ({ id: l.id, name: l.name, spec: l.spec ?? '', quantity: String(l.quantity), unitPrice: String(l.unitPrice) }))
      : [blankLine('new-1')],
  )
  const [attempted, setAttempted] = useState(false)
  const [busy, setBusy] = useState<PurchaseSubmitIntent | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const draft: PurchaseDraft = {
    ...fields,
    lines: lines.map((l) => ({ id: l.id, name: l.name, spec: l.spec, quantity: toNumber(l.quantity), unitPrice: toNumber(l.unitPrice) })),
  }
  const errors: PurchaseDraftErrors = attempted ? validatePurchaseDraft(draft, today) : { lineErrors: {} }
  const errorCount = countDraftErrors(errors)
  const total = purchaseTotal(draft.lines.map((l) => ({ quantity: l.quantity || 0, unitPrice: l.unitPrice || 0 })))

  const setField = (key: keyof typeof fields) => (e: { target: { value: string } }) =>
    setFields((prev) => ({ ...prev, [key]: e.target.value }))
  const setLine = (id: string, key: keyof Omit<LineInput, 'id'>, value: string) =>
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, [key]: value } : l)))

  async function submit(intent: PurchaseSubmitIntent) {
    setAttempted(true)
    setSaveError(null)
    if (countDraftErrors(validatePurchaseDraft(draft, today)) > 0) {
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
      return
    }
    setBusy(intent)
    try {
      await onSubmit(draft, intent)
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : '저장하지 못했습니다.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="erp-page">
      <PageHeader
        title={title}
        description="필수 항목(*)을 채우고 저장하세요. 저장한 요청은 ‘승인 요청’ 전까지 수정할 수 있습니다."
        actions={
          <Button icon="arrowLeft" onClick={onCancel} disabled={busy !== null}>
            {uiText.cancel}
          </Button>
        }
      />

      {attempted && errorCount > 0 && (
        <Notice tone="danger" title={uiText.formErrorSummary(errorCount)} live>
          빨간색으로 표시된 항목을 고친 뒤 다시 저장하세요.
        </Notice>
      )}
      {saveError && (
        <Notice tone="danger" live focusOnMount onDismiss={() => setSaveError(null)}>
          {saveError}
        </Notice>
      )}

      <form
        ref={formRef}
        className="pur-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void submit('submit')
        }}
      >
        <Panel title="요청 정보">
          <div className="pur-form__grid">
            <TextField
              className="pur-form__wide"
              label="요청 제목"
              required
              maxLength={80}
              value={fields.title}
              onChange={setField('title')}
              error={errors.title}
              placeholder="예: 신규 입사자 업무용 주변기기"
            />
            <SelectField
              label="요청 부서"
              required
              value={fields.department}
              onChange={setField('department')}
              error={errors.department}
              options={[{ value: '', label: '선택하세요' }, ...departments.map((d) => ({ value: d, label: d }))]}
            />
            <TextField label="요청자" required value={fields.requester} onChange={setField('requester')} error={errors.requester} />
            <TextField
              label="필요일"
              required
              type="date"
              min={today}
              value={fields.neededBy}
              onChange={setField('neededBy')}
              error={errors.neededBy}
            />
            <TextField label="희망 공급처" value={fields.vendor} onChange={setField('vendor')} hint="정해진 곳이 없으면 비워 두세요." />
            <TextareaField
              className="pur-form__wide"
              label="구매 사유"
              required
              rows={3}
              maxLength={500}
              value={fields.reason}
              onChange={setField('reason')}
              error={errors.reason}
              placeholder="왜 필요한지, 언제까지 필요한지 결재자가 판단할 수 있게 적어 주세요."
            />
          </div>
        </Panel>

        <Panel
          title={`품목 ${lines.length}건`}
          flush
          actions={
            <Button size="sm" icon="plus" onClick={addLine}>
              품목 추가
            </Button>
          }
        >
          {errors.lines && (
            <div className="pur-lines__error">
              <Notice tone="danger">{errors.lines}</Notice>
            </div>
          )}
          <div className="erp-table-wrap pur-lines" role="region" aria-label="품목 입력" tabIndex={0}>
            <table className="erp-table erp-table--compact">
              <thead>
                <tr>
                  <th scope="col" className="pur-lines__no">
                    #
                  </th>
                  <th scope="col">
                    품명 <span className="erp-field__required" aria-hidden="true">*</span>
                  </th>
                  <th scope="col">규격</th>
                  <th scope="col" className="erp-table__cell--end">
                    수량 <span className="erp-field__required" aria-hidden="true">*</span>
                  </th>
                  <th scope="col" className="erp-table__cell--end">
                    예상 단가(원) <span className="erp-field__required" aria-hidden="true">*</span>
                  </th>
                  <th scope="col" className="erp-table__cell--end">
                    금액
                  </th>
                  <th scope="col">
                    <span className="erp-visually-hidden">삭제</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line, index) => {
                  const e = errors.lineErrors[line.id] ?? {}
                  const qty = toNumber(line.quantity)
                  const price = toNumber(line.unitPrice)
                  const n = index + 1
                  return (
                    <tr key={line.id}>
                      <td className="pur-lines__no erp-num">{n}</td>
                      <td>
                        <TextField
                          label={`${n}번 품목 품명`}
                          labelHidden
                          required
                          value={line.name}
                          onChange={(ev) => setLine(line.id, 'name', ev.target.value)}
                          error={e.name}
                        />
                      </td>
                      <td>
                        <TextField label={`${n}번 품목 규격`} labelHidden value={line.spec} onChange={(ev) => setLine(line.id, 'spec', ev.target.value)} />
                      </td>
                      <td className="pur-lines__num">
                        <TextField
                          label={`${n}번 품목 수량`}
                          labelHidden
                          required
                          type="number"
                          inputMode="numeric"
                          min={1}
                          step={1}
                          value={line.quantity}
                          onChange={(ev) => setLine(line.id, 'quantity', ev.target.value)}
                          error={e.quantity}
                        />
                      </td>
                      <td className="pur-lines__num pur-lines__price">
                        <TextField
                          label={`${n}번 품목 예상 단가`}
                          labelHidden
                          required
                          type="number"
                          inputMode="numeric"
                          min={0}
                          step={1}
                          value={line.unitPrice}
                          onChange={(ev) => setLine(line.id, 'unitPrice', ev.target.value)}
                          error={e.unitPrice}
                        />
                      </td>
                      <td className="erp-table__cell--end erp-num">
                        {Number.isFinite(qty) && Number.isFinite(price) ? formatCurrency(qty * price) : '-'}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="erp-btn erp-btn--ghost erp-btn--sm"
                          onClick={() => setLines((prev) => prev.filter((l) => l.id !== line.id))}
                        >
                          <Icon name="trash" />
                          <span className="erp-visually-hidden">{n}번 품목 삭제</span>
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {lines.length === 0 && <p className="erp-muted pur-lines__empty">품목이 없습니다. ‘품목 추가’를 눌러 추가하세요.</p>}
        </Panel>

        <div className="pur-form__actions">
          <p className="pur-form__total">
            예상 합계 <strong className="erp-num">{formatCurrency(total)}</strong>
          </p>
          <div className="erp-cluster">
            <Button onClick={onCancel} disabled={busy !== null}>
              {uiText.cancel}
            </Button>
            <Button icon="file" onClick={() => void submit('save')} busy={busy === 'save'} disabled={busy === 'submit'}>
              작성 중으로 저장
            </Button>
            <Button type="submit" variant="primary" icon="send" busy={busy === 'submit'} disabled={busy === 'save'}>
              저장하고 승인 요청
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
