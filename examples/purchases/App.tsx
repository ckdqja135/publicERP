// 구매 요청 최소 예제: 목록 → 등록 폼 → 상세(승인 요청·승인·반려)를 라우터 없이 상태로 전환한다.
// 파일 위치: 내 프로젝트의 src/App.tsx, 가져온 코드는 src/erp/ 아래에 둔다.
import { useState } from 'react'
import './erp/ui-kit/ui-kit.css'
import './erp/templates/purchases/purchases.css'
import { toDateKey } from './erp/ui-kit/locale'
import { PurchaseDetailPage } from './erp/templates/purchases/PurchaseDetailPage'
import { PurchaseFormPage } from './erp/templates/purchases/PurchaseFormPage'
import { PurchaseListPage } from './erp/templates/purchases/PurchaseListPage'
import type { PurchaseAction, PurchaseDraft, PurchaseRequest } from './erp/templates/purchases/types'
import {
  applyPurchaseAction,
  createPurchaseRequest,
  nextPurchaseId,
  updatePurchaseRequest,
} from './erp/templates/purchases/workflow'

type View = { name: 'list' } | { name: 'new' } | { name: 'detail'; id: string } | { name: 'edit'; id: string }

// 로그인한 사용자 이름 등. 실제 권한 확인은 서버에서 해야 한다.
const CURRENT_USER = '구매 담당자'
const APPROVER = '결재자'

export default function App() {
  const [requests, setRequests] = useState<PurchaseRequest[]>([])
  const [view, setView] = useState<View>({ name: 'list' })
  const find = (id: string) => requests.find((r) => r.id === id)

  // 실제 API를 쓴다면 이 두 함수에서 서버를 호출하면 된다. 예외를 던지면 화면이 오류로 보여준다.
  function save(draft: PurchaseDraft, submit: boolean, editId?: string) {
    const existing = editId ? find(editId) : undefined
    let request = existing
      ? updatePurchaseRequest(existing, draft, { actor: CURRENT_USER })
      : createPurchaseRequest(draft, { id: nextPurchaseId(requests, toDateKey(new Date())), actor: CURRENT_USER })
    if (submit) request = applyPurchaseAction(request, { type: 'submit' }, { actor: CURRENT_USER })
    setRequests((prev) => [request, ...prev.filter((r) => r.id !== request.id)])
    setView({ name: 'detail', id: request.id })
  }

  function act(id: string, action: PurchaseAction) {
    const target = find(id)
    if (!target) throw new Error('구매 요청을 찾을 수 없습니다.')
    const actor = action.type === 'approve' || action.type === 'reject' ? APPROVER : CURRENT_USER
    const updated = applyPurchaseAction(target, action, { actor })
    setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)))
  }

  if (view.name === 'new' || view.name === 'edit') {
    const editId = view.name === 'edit' ? view.id : undefined
    return (
      <PurchaseFormPage
        mode={view.name === 'edit' ? 'edit' : 'create'}
        request={editId ? find(editId) : undefined}
        defaultRequester={CURRENT_USER}
        onCancel={() => setView(editId ? { name: 'detail', id: editId } : { name: 'list' })}
        onSubmit={(draft, intent) => save(draft, intent === 'submit', editId)}
      />
    )
  }
  if (view.name === 'detail') {
    return (
      <PurchaseDetailPage
        request={find(view.id)}
        onBack={() => setView({ name: 'list' })}
        onEdit={(id) => setView({ name: 'edit', id })}
        onAction={act}
      />
    )
  }
  return (
    <PurchaseListPage
      requests={requests}
      onOpenRequest={(id) => setView({ name: 'detail', id })}
      onCreate={() => setView({ name: 'new' })}
    />
  )
}
