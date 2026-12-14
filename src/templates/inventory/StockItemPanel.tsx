import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '../../ui-kit/Button'
import { DataTable, type Column } from '../../ui-kit/DataTable'
import { focusFirstInvalid, SelectField, TextField } from '../../ui-kit/Field'
import { Icon } from '../../ui-kit/Icon'
import { formatDateTime, formatNumber } from '../../ui-kit/locale'
import { Notice } from '../../ui-kit/Notice'
import { DescriptionList } from '../../ui-kit/Panel'
import { StatusBadge } from '../../ui-kit/StatusBadge'
import { getStockLevel, movementReasons, movementTypeMeta, stockLevelMeta, validateMovement } from './stock'
import { StockMeter } from './StockMeter'
import type { MovementInput, MovementType, StockItem, StockMovement } from './types'

interface StockItemPanelProps {
  item: StockItem | undefined
  /** 선택을 요청한 SKU (item이 없으면 '찾을 수 없음'을 보여준다) */
  requestedSku: string | null
  /** 이 품목의 이력 (최신순) */
  movements: StockMovement[]
  onClose: () => void
  onRegisterMovement: (input: MovementInput) => void | Promise<void>
}

const HISTORY_LIMIT = 10

export function StockItemPanel({ item, requestedSku, movements, onClose, onRegisterMovement }: StockItemPanelProps) {
  if (!item) {
    return (
      <aside className="erp-panel inv-panel inv-panel--empty" aria-label="선택한 품목">
        <Icon name="box" size={28} />
        {requestedSku ? (
          <>
            <p className="inv-panel__empty-title">품목 {requestedSku}을(를) 찾을 수 없습니다</p>
            <Button size="sm" onClick={onClose}>
              선택 해제
            </Button>
          </>
        ) : (
          <>
            <p className="inv-panel__empty-title">품목을 선택하세요</p>
            <p className="erp-muted">목록에서 SKU를 누르면 현재 수량과 이력을 보고 입고·출고를 등록할 수 있습니다.</p>
          </>
        )}
      </aside>
    )
  }
  // 품목이 바뀌면 입력값·알림을 새로 시작한다.
  return <SelectedItem key={item.sku} item={item} movements={movements} onClose={onClose} onRegisterMovement={onRegisterMovement} />
}

function SelectedItem({
  item,
  movements,
  onClose,
  onRegisterMovement,
}: {
  item: StockItem
  movements: StockMovement[]
  onClose: () => void
  onRegisterMovement: (input: MovementInput) => void | Promise<void>
}) {
  const titleId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; message: string } | null>(null)
  const level = getStockLevel(item)
  const gap = item.quantity - item.safetyStock

  useEffect(() => {
    // 품목을 고르면 패널 제목으로 포커스를 옮긴다. 좁은 화면에서는 패널 위치로 스크롤된다.
    headingRef.current?.focus()
  }, [])

  async function register(input: Omit<MovementInput, 'sku'>) {
    setFeedback(null)
    const after = item.quantity + (input.type === 'in' ? input.quantity : -input.quantity)
    try {
      await onRegisterMovement({ ...input, sku: item.sku })
      setFeedback({
        tone: 'success',
        message: `${movementTypeMeta[input.type].label} ${formatNumber(input.quantity)} ${item.unit}를 등록했습니다. 현재 수량 ${formatNumber(after)} ${item.unit}`,
      })
    } catch (e) {
      setFeedback({ tone: 'danger', message: e instanceof Error ? e.message : '등록하지 못했습니다.' })
      throw e
    }
  }

  const historyColumns: Column<StockMovement>[] = [
    { key: 'at', header: '일시', cell: (m) => <span className="erp-num">{formatDateTime(m.at)}</span> },
    { key: 'type', header: '구분', cell: (m) => <StatusBadge {...movementTypeMeta[m.type]} /> },
    {
      key: 'quantity',
      header: '수량',
      align: 'end',
      cell: (m) => `${m.type === 'in' ? '+' : '−'}${formatNumber(m.quantity)}`,
    },
    { key: 'balance', header: '잔량', align: 'end', cell: (m) => formatNumber(m.balanceAfter) },
    {
      key: 'reason',
      header: '사유',
      cell: (m) => (
        <span className="erp-truncate inv-reason" title={m.memo ? `${m.reason} · ${m.memo}` : m.reason}>
          {m.reason}
          {m.memo && ` · ${m.memo}`}
        </span>
      ),
    },
  ]

  return (
    <aside className={`erp-panel inv-panel inv-panel--${level}`} aria-labelledby={titleId}>
      <div className="erp-panel__header">
        <div>
          <h2 id={titleId} ref={headingRef} tabIndex={-1} className="erp-panel__title inv-panel__title">
            {item.name}
          </h2>
          <p className="inv-panel__sku erp-mono">{item.sku}</p>
        </div>
        <button type="button" className="erp-btn erp-btn--ghost erp-btn--sm" onClick={onClose}>
          <Icon name="x" />
          <span className="erp-visually-hidden">패널 닫기</span>
        </button>
      </div>
      <div className="erp-panel__body erp-stack">
        <div className="inv-figures">
          <div className="inv-figure inv-figure--main">
            <span className="inv-figure__label">현재 수량</span>
            <span className="inv-figure__value">
              {formatNumber(item.quantity)}
              <small>{item.unit}</small>
            </span>
          </div>
          <div className="inv-figure">
            <span className="inv-figure__label">안전재고</span>
            <span className="inv-figure__value">{formatNumber(item.safetyStock)}</span>
          </div>
          <div className="inv-figure">
            <span className="inv-figure__label">안전재고 대비</span>
            <span className={`inv-figure__value inv-figure__value--${gap < 0 ? 'negative' : 'positive'}`}>
              {gap > 0 ? '+' : gap < 0 ? '−' : ''}
              {formatNumber(Math.abs(gap))}
            </span>
          </div>
        </div>
        <div className="inv-level inv-level--wide">
          <StockMeter quantity={item.quantity} safetyStock={item.safetyStock} size="lg" />
          <StatusBadge {...stockLevelMeta[level]} size="md" />
        </div>
        {level !== 'ok' && (
          <Notice tone={level === 'out' ? 'danger' : 'warning'}>
            {level === 'out'
              ? '재고가 없습니다. 출고할 수 없으며 입고가 필요합니다.'
              : `안전재고보다 ${formatNumber(-gap)} ${item.unit} 적습니다. 입고를 검토하세요.`}
          </Notice>
        )}
        <DescriptionList
          items={[
            { label: '분류', value: item.category },
            { label: '위치', value: <span className="erp-mono">{item.location}</span> },
            { label: '최근 변동', value: formatDateTime(item.updatedAt), wide: true },
          ]}
        />

        {feedback && (
          <Notice key={feedback.message} tone={feedback.tone} live onDismiss={() => setFeedback(null)}>
            {feedback.message}
          </Notice>
        )}

        <section className="inv-section" aria-labelledby={`${titleId}-form`}>
          <h3 id={`${titleId}-form`} className="inv-section__title">
            입고·출고 등록
          </h3>
          <MovementForm item={item} onSubmit={register} />
        </section>

        <section className="inv-section" aria-labelledby={`${titleId}-history`}>
          <h3 id={`${titleId}-history`} className="inv-section__title">
            재고 이력{' '}
            <span className="erp-muted">
              {movements.length > HISTORY_LIMIT ? `최근 ${HISTORY_LIMIT}건 / 전체 ${movements.length}건` : `${movements.length}건`}
            </span>
          </h3>
          {movements.length === 0 ? (
            <p className="erp-muted">기록된 입출고가 없습니다.</p>
          ) : (
            <DataTable
              caption={`${item.sku} 재고 이력`}
              columns={historyColumns}
              rows={movements.slice(0, HISTORY_LIMIT)}
              getRowKey={(m) => m.id}
            />
          )}
        </section>
      </div>
    </aside>
  )
}

function MovementForm({ item, onSubmit }: { item: StockItem; onSubmit: (input: Omit<MovementInput, 'sku'>) => Promise<void> }) {
  const id = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const [type, setType] = useState<MovementType>('in')
  const [quantityText, setQuantityText] = useState('')
  const [reason, setReason] = useState(movementReasons.in[0] ?? '')
  const [memo, setMemo] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState(false)

  const quantity = quantityText.trim() === '' ? Number.NaN : Number(quantityText)
  const errors = validateMovement(item, { type, quantity, reason, memo })
  // 수량 오류(초과 출고 등)는 입력하는 즉시 보여주고, 빈 값 오류는 제출 후에만 보여준다.
  const quantityError = submitted || quantityText !== '' ? errors.quantity : undefined
  const after = item.quantity + (type === 'in' ? quantity : -quantity)
  const showPreview = !errors.quantity

  async function submit() {
    setSubmitted(true)
    if (errors.quantity || errors.reason) {
      // 오류 문구가 그려진 뒤 첫 오류 입력으로 포커스를 옮긴다.
      requestAnimationFrame(() => focusFirstInvalid(formRef.current))
      return
    }
    setBusy(true)
    try {
      await onSubmit({ type, quantity, reason, memo })
      setQuantityText('')
      setMemo('')
      setSubmitted(false)
    } catch {
      // 오류 문구는 패널 위쪽 알림에 표시된다. 입력값은 그대로 둔다.
    } finally {
      setBusy(false)
    }
  }

  return (
    <form
      ref={formRef}
      className="inv-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <fieldset className="inv-type">
        <legend className="erp-visually-hidden">구분</legend>
        {(['in', 'out'] as const).map((t) => (
          <label key={t} className="inv-type__option">
            <input
              type="radio"
              name={`${id}-type`}
              value={t}
              checked={type === t}
              onChange={() => {
                setType(t)
                setReason(movementReasons[t][0] ?? '')
              }}
            />
            <Icon name={t === 'in' ? 'inbound' : 'outbound'} />
            {movementTypeMeta[t].label}
          </label>
        ))}
      </fieldset>
      <div className="inv-form__row">
        <TextField
          label={`수량 (${item.unit})`}
          required
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={quantityText}
          onChange={(e) => setQuantityText(e.target.value)}
          error={quantityError}
          hint={type === 'out' ? `출고 가능: ${formatNumber(item.quantity)} ${item.unit}` : undefined}
        />
        <SelectField
          label="사유"
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          options={movementReasons[type].map((r) => ({ value: r, label: r }))}
          error={submitted ? errors.reason : undefined}
        />
      </div>
      <TextField label="메모 (선택)" value={memo} maxLength={100} onChange={(e) => setMemo(e.target.value)} placeholder="예: 거래명세서 번호" />
      <div className="inv-form__footer">
        <p className="inv-preview" aria-live="polite">
          {showPreview ? (
            <>
              등록 후 재고 <strong className="erp-num">{formatNumber(item.quantity)}</strong> →{' '}
              <strong className="erp-num">
                {formatNumber(after)} {item.unit}
              </strong>
              {after < item.safetyStock && <span className="inv-preview__warn"> (안전재고 미만)</span>}
            </>
          ) : (
            <span className="erp-muted">수량을 입력하면 등록 후 재고를 미리 보여줍니다.</span>
          )}
        </p>
        <Button type="submit" variant="primary" icon={type === 'in' ? 'inbound' : 'outbound'} busy={busy}>
          {movementTypeMeta[type].label} 등록
        </Button>
      </div>
    </form>
  )
}
