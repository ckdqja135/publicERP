import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../../ui-kit/Button'
import { focusFirstInvalid, SelectField, TextField } from '../../ui-kit/Field'
import { Icon } from '../../ui-kit/Icon'
import { formatDateTime, formatNumber } from '../../ui-kit/locale'
import { Notice } from '../../ui-kit/Notice'
import { getStockLevel, movementReasons, movementTypeMeta, validateMovement } from './stock'
import { meterMax, StockMeter } from './StockMeter'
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

/**
 * 좁은 화면에서 품목 패널을 화면 아래에서 올라오는 시트로 연다.
 * 브라우저의 <dialog>를 써서 포커스 가두기와 Esc 닫기를 얻고, 닫히면 열기 전 위치(누른 SKU)로 포커스를 돌려준다.
 */
export function StockItemSheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)

  // 패널 제목으로 포커스를 옮기는 효과(useEffect)보다 먼저 열어야 해서 useLayoutEffect를 쓴다.
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    dialog.showModal()
    return () => {
      dialog.close()
      previouslyFocused?.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className="inv-sheet"
      aria-label="선택한 품목"
      onCancel={(event) => {
        // Esc: 선택 상태는 부모가 관리하므로 브라우저가 직접 닫지 않게 하고 onClose로 알린다.
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        // 시트 바깥(어두운 배경)을 누르면 닫는다. 시트 안쪽은 패널이 꽉 채우므로 여기에 닿지 않는다.
        if (event.target === event.currentTarget) onClose()
      }}
    >
      {children}
    </dialog>
  )
}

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
  // 안전재고까지 모자란 수량 (모자라지 않으면 0)
  const shortage = Math.max(0, item.safetyStock - item.quantity)
  const max = meterMax(item.quantity, item.safetyStock)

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

  return (
    <aside className={`erp-panel inv-panel inv-panel--${level}`} aria-labelledby={titleId}>
      <div className="erp-panel__header">
        <div className="inv-panel__heading">
          <p className="inv-panel__sku erp-mono">{item.sku}</p>
          <h2 id={titleId} ref={headingRef} tabIndex={-1} className="erp-panel__title inv-panel__title">
            {item.name}
          </h2>
          <p className="inv-panel__meta">
            {item.category} · 위치 <span className="erp-mono">{item.location}</span> · 단위 {item.unit}
          </p>
        </div>
        <button type="button" className="erp-btn erp-btn--secondary erp-btn--sm inv-panel__close" onClick={onClose}>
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
          <div className={`inv-figure inv-figure--shortage${shortage > 0 ? ' inv-figure--short' : ''}`}>
            <span className="inv-figure__label">부족분</span>
            <span className="inv-figure__value">
              {shortage > 0 ? (
                formatNumber(shortage)
              ) : (
                <>
                  <span aria-hidden="true">—</span>
                  <span className="erp-visually-hidden">없음</span>
                </>
              )}
            </span>
          </div>
        </div>
        <div className="inv-gauge">
          <StockMeter quantity={item.quantity} safetyStock={item.safetyStock} size="lg" />
          {/* 막대 눈금 값. 같은 수치를 위 칸에서 읽을 수 있어 스크린리더에서는 숨긴다. */}
          <div className="inv-gauge__scale erp-num" aria-hidden="true">
            <span>0</span>
            {item.safetyStock > 0 && (
              <span className="inv-gauge__safety" style={{ left: `${(item.safetyStock / max) * 100}%` }}>
                안전재고 {formatNumber(item.safetyStock)}
              </span>
            )}
            <span>{formatNumber(max)}</span>
          </div>
        </div>
        {level !== 'ok' && (
          <Notice tone={level === 'out' ? 'danger' : 'warning'}>
            {level === 'out'
              ? '재고가 없습니다. 출고할 수 없으며 입고가 필요합니다.'
              : `안전재고보다 ${formatNumber(shortage)} ${item.unit} 적습니다. 입고를 검토하세요.`}
          </Notice>
        )}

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
            <ol className="inv-history">
              {movements.slice(0, HISTORY_LIMIT).map((m) => (
                <li key={m.id} className="inv-history__item">
                  <span className={`inv-history__type inv-history__type--${m.type}`}>{movementTypeMeta[m.type].label}</span>
                  <span className="inv-history__reason" title={m.memo ? `${m.reason} · ${m.memo}` : m.reason}>
                    {m.reason}
                    {m.memo && ` · ${m.memo}`}
                  </span>
                  <span className="inv-history__delta erp-num">
                    {m.type === 'in' ? '+' : '−'}
                    {formatNumber(m.quantity)}
                  </span>
                  <span className="inv-history__meta erp-num">
                    {formatDateTime(m.at)} · 잔량 {formatNumber(m.balanceAfter)}
                  </span>
                </li>
              ))}
            </ol>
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
