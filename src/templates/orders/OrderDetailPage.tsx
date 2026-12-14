import { useId, useState } from 'react'
import { Button } from '../../ui-kit/Button'
import { DataTable, type Column } from '../../ui-kit/DataTable'
import { ConfirmDialog } from '../../ui-kit/Dialog'
import { Icon } from '../../ui-kit/Icon'
import { formatCurrency, formatDateTime, formatNumber, uiText } from '../../ui-kit/locale'
import { Notice } from '../../ui-kit/Notice'
import { DescriptionList, Panel } from '../../ui-kit/Panel'
import { PageHeader } from '../../ui-kit/PageHeader'
import { StateView } from '../../ui-kit/StateView'
import { StatusBadge } from '../../ui-kit/StatusBadge'
import { Timeline } from '../../ui-kit/Timeline'
import { checkOrderStatusChange, nextOrderStatuses, ORDER_FLOW, ORDER_STATUSES, orderStatusMeta } from './status'
import type { Order, OrderItem, OrderStatus } from './types'

export interface OrderDetailPageProps {
  /** 없으면 '주문을 찾을 수 없음'을 보여준다. */
  order: Order | undefined
  onBack: () => void
  /**
   * 상태 변경 요청. 화면은 checkOrderStatusChange로 허용된 변경만 호출한다.
   * Promise를 돌려주면 끝날 때까지 버튼을 잠그고, 예외가 나면 그 메시지를 오류로 보여준다.
   */
  onChangeStatus: (orderId: string, nextStatus: OrderStatus, note: string) => void | Promise<void>
  loading?: boolean
  error?: string | null
  onRetry?: () => void
}

type Feedback = { tone: 'success' | 'danger'; message: string } | null

export function OrderDetailPage({ order, onBack, onChangeStatus, loading, error, onRetry }: OrderDetailPageProps) {
  const [feedback, setFeedback] = useState<Feedback>(null)

  const backButton = (
    <Button icon="arrowLeft" onClick={onBack}>
      {uiText.back}
    </Button>
  )

  if (loading || error || !order) {
    return (
      <div className="erp-page">
        <PageHeader title="주문 상세" actions={backButton} />
        <div className="erp-panel">
          {loading ? (
            <StateView kind="loading" />
          ) : error ? (
            <StateView kind="error" description={error} onRetry={onRetry} />
          ) : (
            <StateView kind="not-found" title="주문을 찾을 수 없습니다" description="삭제되었거나 주문번호가 잘못되었습니다." />
          )}
        </div>
      </div>
    )
  }

  async function submitChange(next: OrderStatus, note: string) {
    if (!order) return
    setFeedback(null)
    try {
      await onChangeStatus(order.id, next, note)
      setFeedback({ tone: 'success', message: `주문 상태를 '${orderStatusMeta[next].label}'(으)로 변경했습니다.` })
    } catch (e) {
      setFeedback({ tone: 'danger', message: e instanceof Error ? e.message : '상태를 변경하지 못했습니다.' })
      throw e
    }
  }

  const itemColumns: Column<OrderItem & { key: string }>[] = [
    { key: 'name', header: '상품', rowHeader: true, cell: (i) => i.name },
    { key: 'sku', header: 'SKU', cell: (i) => <span className="erp-mono">{i.sku ?? '-'}</span> },
    { key: 'quantity', header: '수량', align: 'end', cell: (i) => formatNumber(i.quantity) },
    { key: 'unitPrice', header: '단가', align: 'end', cell: (i) => formatCurrency(i.unitPrice) },
    { key: 'amount', header: '금액', align: 'end', cell: (i) => formatCurrency(i.unitPrice * i.quantity) },
  ]
  const itemsTotal = order.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)
  const history = order.history ?? []

  return (
    <div className="erp-page">
      <PageHeader
        title={`주문 ${order.id}`}
        meta={<StatusBadge {...orderStatusMeta[order.status]} size="md" />}
        description={`${formatDateTime(order.orderedAt)} · ${order.channel} · ${order.customerName}`}
        actions={backButton}
      />

      {feedback && (
        // 처리 후 버튼이 사라질 수 있으므로 결과 알림으로 포커스를 옮긴다.
        <Notice key={feedback.message} tone={feedback.tone} live focusOnMount onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </Notice>
      )}

      <Panel title="진행 상태">
        <div className="ord-status">
          <OrderSteps status={order.status} />
          {/* 상태가 바뀌면 key가 바뀌어 선택값·메모가 새 상태 기준으로 초기화된다. */}
          <StatusChangeForm key={order.status} status={order.status} onSubmit={submitChange} />
        </div>
      </Panel>

      <div className="erp-split">
        <div className="erp-stack">
          <Panel title={`주문 상품 ${order.items.length}건`} flush>
            <DataTable
              caption="주문 상품"
              columns={itemColumns}
              rows={order.items.map((item, i) => ({ ...item, key: `${i}` }))}
              getRowKey={(i) => i.key}
            />
            <dl className="ord-amounts">
              <div>
                <dt>상품 합계</dt>
                <dd className="erp-num">{formatCurrency(itemsTotal)}</dd>
              </div>
              {order.totalAmount !== itemsTotal && (
                <div>
                  <dt>배송비·할인</dt>
                  <dd className="erp-num">
                    {order.totalAmount > itemsTotal ? '+' : '−'}
                    {formatCurrency(Math.abs(order.totalAmount - itemsTotal))}
                  </dd>
                </div>
              )}
              <div className="ord-amounts__total">
                <dt>결제 금액</dt>
                <dd className="erp-num">{formatCurrency(order.totalAmount)}</dd>
              </div>
            </dl>
          </Panel>
          <Panel title="주문 정보">
            <DescriptionList
              items={[
                { label: '고객', value: order.customerName },
                { label: '판매 채널', value: order.channel },
                { label: '주문일시', value: formatDateTime(order.orderedAt) },
                { label: '배송지', value: order.shippingAddress ?? '-', wide: true },
              ]}
            />
          </Panel>
        </div>
        <Panel title="상태 이력">
          <Timeline
            label="주문 상태 이력"
            emptyText="기록된 상태 변경이 없습니다."
            items={history.map((h, i) => ({
              id: `${h.at}-${i}`,
              label: h.from === null ? `주문 접수 · ${orderStatusMeta[h.to].label}` : orderStatusMeta[h.to].label,
              tone: orderStatusMeta[h.to].tone,
              time: formatDateTime(h.at),
              actor: h.from ? `${orderStatusMeta[h.from].label} → ${orderStatusMeta[h.to].label}` : undefined,
              description: h.note,
            }))}
          />
        </Panel>
      </div>
    </div>
  )
}

function OrderSteps({ status }: { status: OrderStatus }) {
  if (status === 'cancelled') {
    return (
      <p className="ord-status__cancelled">
        <StatusBadge {...orderStatusMeta.cancelled} size="md" /> 이 주문은 취소되어 더 진행되지 않습니다.
      </p>
    )
  }
  const current = ORDER_FLOW.indexOf(status)
  return (
    <ol className="ord-steps" aria-label="주문 진행 단계">
      {ORDER_FLOW.map((step, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo'
        return (
          <li key={step} className={`ord-steps__item ord-steps__item--${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="ord-steps__marker" aria-hidden="true">
              {state === 'done' ? <Icon name="check" size={14} /> : i + 1}
            </span>
            <span className="ord-steps__label">{orderStatusMeta[step].label}</span>
            <span className="erp-visually-hidden">
              {state === 'done' ? ' (완료)' : state === 'current' ? ' (현재 단계)' : ' (예정)'}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function StatusChangeForm({
  status,
  onSubmit,
}: {
  status: OrderStatus
  onSubmit: (next: OrderStatus, note: string) => Promise<void>
}) {
  const id = useId()
  const nextOptions = nextOrderStatuses(status)
  const candidates = ORDER_STATUSES.filter((s) => s !== status)
  const [target, setTarget] = useState<OrderStatus>(nextOptions[0] ?? candidates[0] ?? status)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  if (nextOptions.length === 0) {
    // 종료 상태: 어떤 상태로 바꾸든 같은 이유로 막히므로 그 이유를 바로 보여준다.
    const blocked = checkOrderStatusChange(status, candidates[0] as OrderStatus)
    return (
      <Notice tone="info" title="더 바꿀 수 있는 상태가 없습니다">
        {!blocked.allowed && blocked.reason}
      </Notice>
    )
  }

  const check = checkOrderStatusChange(status, target)
  const reasonId = `${id}-reason`

  async function apply() {
    setBusy(true)
    try {
      await onSubmit(target, note)
    } catch {
      // 오류 문구는 상위 화면이 보여준다. 입력값은 그대로 두어 다시 시도할 수 있게 한다.
    } finally {
      setBusy(false)
      setConfirmOpen(false)
    }
  }

  return (
    <form
      className="ord-change"
      onSubmit={(e) => {
        e.preventDefault()
        if (!check.allowed) return
        if (target === 'cancelled') setConfirmOpen(true)
        else void apply()
      }}
    >
      <div className="ord-change__row">
        <div className="erp-field">
          <label className="erp-field__label" htmlFor={`${id}-target`}>
            변경할 상태
          </label>
          <select
            id={`${id}-target`}
            className="erp-select"
            value={target}
            onChange={(e) => setTarget(e.target.value as OrderStatus)}
            aria-describedby={check.allowed ? undefined : reasonId}
          >
            {candidates.map((s) => (
              <option key={s} value={s}>
                {orderStatusMeta[s].label}
                {nextOptions.includes(s) ? '' : ' (변경 불가)'}
              </option>
            ))}
          </select>
        </div>
        <div className="erp-field ord-change__note">
          <label className="erp-field__label" htmlFor={`${id}-note`}>
            처리 메모 <span className="erp-muted">(선택)</span>
          </label>
          <input
            id={`${id}-note`}
            className="erp-input"
            value={note}
            maxLength={200}
            placeholder="예: 송장번호 1234-5678"
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <Button
          type="submit"
          variant={target === 'cancelled' ? 'danger' : 'primary'}
          disabled={!check.allowed}
          busy={busy && !confirmOpen}
          aria-describedby={check.allowed ? undefined : reasonId}
        >
          {target === 'cancelled' ? '주문 취소' : '상태 변경'}
        </Button>
      </div>
      {!check.allowed && (
        <div id={reasonId}>
          <Notice tone="warning" title={`'${orderStatusMeta[target].label}'(으)로 바꿀 수 없습니다`}>
            {check.reason}
          </Notice>
        </div>
      )}
      <ConfirmDialog
        open={confirmOpen}
        title="이 주문을 취소할까요?"
        confirmLabel="주문 취소"
        cancelLabel="돌아가기"
        tone="danger"
        busy={busy}
        onConfirm={() => void apply()}
        onCancel={() => setConfirmOpen(false)}
      >
        <p>취소한 주문은 다시 진행할 수 없습니다. 결제 환불 등 후속 처리는 이 화면에서 일어나지 않습니다.</p>
      </ConfirmDialog>
    </form>
  )
}
