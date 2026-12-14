import { useRef, useState, type ReactNode } from 'react'
import { Button } from '../../ui-kit/Button'
import { DataTable, type Column } from '../../ui-kit/DataTable'
import { ConfirmDialog } from '../../ui-kit/Dialog'
import { focusFirstInvalid, TextareaField } from '../../ui-kit/Field'
import { Icon } from '../../ui-kit/Icon'
import { formatCurrency, formatDate, formatDateTime, formatNumber, toDateKey, uiText } from '../../ui-kit/locale'
import { Notice } from '../../ui-kit/Notice'
import { DescriptionList, Panel } from '../../ui-kit/Panel'
import { PageHeader } from '../../ui-kit/PageHeader'
import { StateView } from '../../ui-kit/StateView'
import { StatusBadge } from '../../ui-kit/StatusBadge'
import { Timeline } from '../../ui-kit/Timeline'
import type { PurchaseAction, PurchaseLine, PurchaseRequest } from './types'
import { canEditPurchase, checkPurchaseAction, purchaseEventMeta, purchaseStatusMeta, purchaseTotal } from './workflow'

export interface PurchaseDetailPageProps {
  /** 없으면 '찾을 수 없음'을 보여준다. */
  request: PurchaseRequest | undefined
  onBack: () => void
  onEdit: (id: string) => void
  /**
   * 승인 요청·승인·반려·다시 작성. 화면은 checkPurchaseAction을 통과한 처리만 보낸다.
   * Promise를 돌려주면 끝날 때까지 버튼을 잠그고, 예외가 나면 그 메시지를 보여준다.
   */
  onAction: (id: string, action: PurchaseAction) => void | Promise<void>
  /** 현재 사용자가 승인·반려할 수 있는지. 권한 판단은 바깥(서버)의 몫이다. 기본값 true. */
  canApprove?: boolean
  /** 결재 영역에 덧붙일 안내 (예: 데모 시뮬레이션 안내) */
  approvalNote?: ReactNode
  loading?: boolean
  error?: string | null
  onRetry?: () => void
}

const doneMessage: Record<PurchaseAction['type'], string> = {
  submit: '승인 요청했습니다. 결재자가 승인 또는 반려하면 이력에 기록됩니다.',
  approve: '요청을 승인했습니다.',
  reject: '요청을 반려했습니다.',
  reopen: '다시 작성 상태로 바꿨습니다. 내용을 고친 뒤 다시 승인 요청하세요.',
}

export function PurchaseDetailPage({
  request,
  onBack,
  onEdit,
  onAction,
  canApprove = true,
  approvalNote,
  loading,
  error,
  onRetry,
}: PurchaseDetailPageProps) {
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; message: string } | null>(null)
  const [today] = useState(() => toDateKey(new Date()))
  const backButton = (
    <Button icon="arrowLeft" onClick={onBack}>
      {uiText.back}
    </Button>
  )

  if (loading || error || !request) {
    return (
      <div className="erp-page">
        <PageHeader title="구매 요청 상세" actions={backButton} />
        <div className="erp-panel">
          {loading ? (
            <StateView kind="loading" />
          ) : error ? (
            <StateView kind="error" description={error} onRetry={onRetry} />
          ) : (
            <StateView kind="not-found" title="구매 요청을 찾을 수 없습니다" />
          )}
        </div>
      </div>
    )
  }

  async function run(action: PurchaseAction) {
    if (!request) return
    setFeedback(null)
    try {
      await onAction(request.id, action)
      setFeedback({ tone: 'success', message: doneMessage[action.type] })
    } catch (e) {
      setFeedback({ tone: 'danger', message: e instanceof Error ? e.message : '처리하지 못했습니다.' })
      throw e
    }
  }

  const total = purchaseTotal(request.lines)
  const lineColumns: Column<PurchaseLine>[] = [
    { key: 'name', header: '품명', rowHeader: true, cell: (l) => l.name },
    { key: 'spec', header: '규격', cell: (l) => l.spec ?? '-' },
    { key: 'quantity', header: '수량', align: 'end', cell: (l) => formatNumber(l.quantity) },
    { key: 'unitPrice', header: '예상 단가', align: 'end', cell: (l) => formatCurrency(l.unitPrice) },
    { key: 'amount', header: '금액', align: 'end', cell: (l) => formatCurrency(l.quantity * l.unitPrice) },
  ]
  const overdue = request.status !== 'approved' && request.neededBy < today

  return (
    <div className="erp-page">
      <PageHeader
        title={request.title}
        meta={<StatusBadge {...purchaseStatusMeta[request.status]} size="md" />}
        description={`${request.id} · ${request.department} ${request.requester} · ${formatDateTime(request.createdAt)} 작성`}
        actions={
          <>
            {backButton}
            {canEditPurchase(request) && (
              <Button icon="edit" onClick={() => onEdit(request.id)}>
                수정
              </Button>
            )}
          </>
        }
      />

      {feedback && (
        <Notice key={feedback.message} tone={feedback.tone} live focusOnMount onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </Notice>
      )}

      <ApprovalSteps request={request} />

      <div className="erp-split pur-detail">
        <div className="erp-stack">
          <Panel title="요청 내용">
            <DescriptionList
              items={[
                { label: '요청 부서', value: request.department },
                { label: '요청자', value: request.requester },
                {
                  label: '필요일',
                  value: (
                    <>
                      {formatDate(request.neededBy)}
                      {overdue && <span className="pur-overdue"> (필요일 지남)</span>}
                    </>
                  ),
                },
                { label: '희망 공급처', value: request.vendor ?? '-' },
                { label: '구매 사유', value: <span className="pur-multiline">{request.reason}</span>, wide: true },
              ]}
            />
          </Panel>
          <Panel title={`품목 ${request.lines.length}건`} flush>
            <DataTable caption="구매 품목" columns={lineColumns} rows={request.lines} getRowKey={(l) => l.id} />
            <p className="pur-total">
              예상 합계 <strong className="erp-num">{formatCurrency(total)}</strong>
            </p>
          </Panel>
        </div>

        <div className="erp-stack">
          <ActionPanel request={request} canApprove={canApprove} approvalNote={approvalNote} onEdit={onEdit} run={run} />
          <Panel title="처리 이력">
            <Timeline
              label="구매 요청 처리 이력"
              items={request.history.map((e) => ({
                id: e.id,
                label: purchaseEventMeta[e.type].label,
                tone: purchaseEventMeta[e.type].tone,
                time: formatDateTime(e.at),
                actor: e.actor,
                description: e.comment,
              }))}
            />
          </Panel>
        </div>
      </div>
    </div>
  )
}

/** 작성 → 승인 요청 → 승인/반려 진행 표시 */
function ApprovalSteps({ request }: { request: PurchaseRequest }) {
  const { status } = request
  const steps = [
    { label: '작성', state: status === 'draft' ? 'current' : 'done' },
    { label: '승인 요청', state: status === 'submitted' ? 'current' : status === 'draft' ? 'todo' : 'done' },
    {
      label: status === 'rejected' ? '반려' : '승인',
      state: status === 'approved' ? 'done' : status === 'rejected' ? 'rejected' : 'todo',
    },
  ] as const
  const stateText = { done: '완료', current: '현재 단계', todo: '예정', rejected: '반려됨' }
  return (
    <ol className="pur-steps" aria-label="결재 진행 단계">
      {steps.map((step, i) => (
        <li key={step.label} className={`pur-steps__item pur-steps__item--${step.state}`} aria-current={step.state === 'current' ? 'step' : undefined}>
          <span className="pur-steps__marker" aria-hidden="true">
            {step.state === 'done' ? <Icon name="check" size={14} /> : step.state === 'rejected' ? <Icon name="x" size={14} /> : i + 1}
          </span>
          <span>
            {step.label}
            <span className="erp-visually-hidden"> ({stateText[step.state]})</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

type DialogKind = 'submit' | 'approve' | 'reject' | null

function ActionPanel({
  request,
  canApprove,
  approvalNote,
  onEdit,
  run,
}: {
  request: PurchaseRequest
  canApprove: boolean
  approvalNote?: ReactNode
  onEdit: (id: string) => void
  run: (action: PurchaseAction) => Promise<void>
}) {
  const commentRef = useRef<HTMLDivElement>(null)
  const [comment, setComment] = useState('')
  const [commentError, setCommentError] = useState<string | undefined>()
  const [dialog, setDialog] = useState<DialogKind>(null)
  const [busy, setBusy] = useState(false)

  async function perform(action: PurchaseAction) {
    setBusy(true)
    try {
      await run(action)
      setComment('')
    } catch {
      // 오류 문구는 화면 위쪽 알림에 표시된다.
    } finally {
      setBusy(false)
      setDialog(null)
    }
  }

  function askReject() {
    const check = checkPurchaseAction(request, { type: 'reject', comment })
    if (!check.allowed) {
      setCommentError(check.reason)
      requestAnimationFrame(() => focusFirstInvalid(commentRef.current))
      return
    }
    setCommentError(undefined)
    setDialog('reject')
  }

  const lastRejection = [...request.history].reverse().find((e) => e.type === 'rejected')

  let body: ReactNode
  if (request.status === 'draft') {
    body = (
      <>
        <p className="pur-action__text">작성 중인 요청입니다. 내용을 확인한 뒤 승인 요청하세요. 승인 요청 후에는 수정할 수 없습니다.</p>
        <div className="erp-cluster">
          <Button icon="edit" onClick={() => onEdit(request.id)}>
            수정
          </Button>
          <Button variant="primary" icon="send" onClick={() => setDialog('submit')}>
            승인 요청
          </Button>
        </div>
      </>
    )
  } else if (request.status === 'submitted') {
    body = canApprove ? (
      <>
        {approvalNote && <Notice tone="info">{approvalNote}</Notice>}
        <div ref={commentRef}>
          <TextareaField
            label="결재 의견"
            rows={3}
            maxLength={300}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value)
              if (commentError) setCommentError(undefined)
            }}
            error={commentError}
            hint="승인할 때는 선택, 반려할 때는 필수입니다."
          />
        </div>
        <div className="pur-action__buttons">
          <Button variant="danger" icon="x" onClick={askReject}>
            반려
          </Button>
          <Button variant="primary" icon="check" onClick={() => setDialog('approve')}>
            승인
          </Button>
        </div>
      </>
    ) : (
      <p className="pur-action__text">결재자의 승인을 기다리고 있습니다. 처리되면 이력에 기록됩니다.</p>
    )
  } else if (request.status === 'approved') {
    body = (
      <Notice tone="success" title="승인된 요청입니다">
        이 템플릿은 승인 이후 발주서를 자동으로 만들지 않습니다. 발주 연동이 필요하면 onAction에서 처리하세요.
      </Notice>
    )
  } else {
    body = (
      <>
        <Notice tone="danger" title="반려된 요청입니다">
          {lastRejection?.comment ?? '반려 사유가 기록되지 않았습니다.'}
        </Notice>
        <div className="erp-cluster">
          <Button icon="undo" busy={busy} onClick={() => void perform({ type: 'reopen' })}>
            다시 작성하기
          </Button>
        </div>
      </>
    )
  }

  const dialogConfig = {
    submit: { title: '승인 요청할까요?', label: '승인 요청', tone: 'primary' as const, text: '승인 요청 후에는 내용을 수정할 수 없습니다.' },
    approve: { title: '이 요청을 승인할까요?', label: '승인', tone: 'primary' as const, text: comment.trim() ? `결재 의견: ${comment.trim()}` : '결재 의견 없이 승인합니다.' },
    reject: { title: '이 요청을 반려할까요?', label: '반려', tone: 'danger' as const, text: `반려 사유: ${comment.trim()}` },
  }
  const current = dialog ? dialogConfig[dialog] : null

  return (
    <Panel title="결재 처리" className="pur-action">
      <div className="erp-stack">{body}</div>
      <ConfirmDialog
        open={dialog !== null}
        title={current?.title ?? ''}
        confirmLabel={current?.label ?? uiText.confirm}
        tone={current?.tone}
        busy={busy}
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          if (dialog === 'submit') void perform({ type: 'submit' })
          if (dialog === 'approve') void perform({ type: 'approve', comment })
          if (dialog === 'reject') void perform({ type: 'reject', comment })
        }}
      >
        <p>{current?.text}</p>
      </ConfirmDialog>
    </Panel>
  )
}
