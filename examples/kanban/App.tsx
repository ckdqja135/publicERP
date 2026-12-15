// 칸반 보드 최소 예제: 상태별 열 + 끌어서 옮기기 + 카드 상세 편집.
// 파일 위치: 내 프로젝트의 src/App.tsx, 가져온 코드는 src/erp/ 아래에 둔다.
import { useState } from 'react'
import './erp/ui-kit/ui-kit.css'
import './erp/templates/kanban/kanban.css'
import {
  addCard,
  addColumn,
  defaultColumns,
  moveCard,
  moveColumn,
  nextCardId,
  removeCard,
  removeColumn,
  renameColumn,
  updateCard,
} from './erp/templates/kanban/board'
import { KanbanPage } from './erp/templates/kanban/KanbanPage'
import type { CardDraft, CardMove, KanbanCard } from './erp/templates/kanban/types'

// 내 시스템의 업무를 KanbanCard 모양으로 바꿔 넣는다. status는 열 id(기본: todo · in_progress · review · done),
// order는 열 안의 순서, due는 'YYYY-MM-DD' 또는 null. 검수자(reviewer)와 시작일(start)은 카드 상세에서만 보인다.
const initialCards: KanbanCard[] = [
  { id: 'OPS-101', title: '거래처 단가표 갱신', status: 'todo', order: 0, assignee: '김하나', priority: 'high', labels: ['구매'], due: '2026-12-22' },
  { id: 'OPS-102', title: '반품 검수 기준 정리', status: 'todo', order: 1, priority: 'medium', labels: ['재고'], due: null },
  { id: 'OPS-103', title: '12월 세금계산서 확인', status: 'in_progress', order: 0, assignee: '이두리', priority: 'urgent', labels: ['정산'], start: '2026-12-12', due: '2026-12-16' },
  { id: 'OPS-104', title: '바코드 라벨 오류 수정', status: 'review', order: 0, assignee: '박세나', reviewer: '김하나', priority: 'medium', labels: ['시스템'], due: '2026-12-19' },
  { id: 'OPS-100', title: '11월 재고 실사 정리', status: 'done', order: 0, assignee: '김하나', priority: 'low', labels: ['재고'], due: '2026-12-08' },
]

export default function App() {
  const [cards, setCards] = useState(initialCards)
  // 열도 상태로 들고 있다가 열 머리의 + 로 추가하면 addColumn으로 늘린다 (완료 열 앞에 들어간다).
  // 연필 버튼으로 이름을 바꾸거나 지울 수 있다. 지우는 열의 카드는 고른 열(moveTo)로 옮긴다.
  // 열 머리를 끌면(또는 손잡이에서 Space와 ←→) 열 순서가 바뀐다.
  const [columns, setColumns] = useState(defaultColumns)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // 실제 API를 쓴다면 아래 함수에서 서버에 저장하고, 응답으로 받은 카드로 상태를 바꾼다.
  // 예외를 던지면 화면이 그 메시지를 오류로 보여주고, 끌어 옮긴 카드는 원래 자리로 돌아간다.
  function create(draft: CardDraft) {
    const id = nextCardId(cards)
    setCards((prev) => addCard(prev, draft, { id }))
    return id
  }
  function update(id: string, changes: Partial<CardDraft>) {
    setCards((prev) => updateCard(prev, id, changes))
  }
  function move(id: string, to: CardMove) {
    setCards((prev) => moveCard(prev, id, to))
  }
  function remove(id: string) {
    setCards((prev) => removeCard(prev, id))
  }
  function deleteColumn(id: string, moveTo: string | null) {
    const next = removeColumn(columns, cards, id, moveTo)
    setColumns(next.columns)
    setCards(next.cards)
  }

  return (
    <KanbanPage
      cards={cards}
      columns={columns}
      labels={['구매', '재고', '정산', '시스템']}
      selectedCardId={selectedId}
      onSelectCard={setSelectedId}
      onCreateCard={create}
      onUpdateCard={update}
      onMoveCard={move}
      onDeleteCard={remove}
      onCreateColumn={(title) => setColumns((prev) => addColumn(prev, title))}
      onRenameColumn={(id, title) => setColumns((prev) => renameColumn(prev, id, title))}
      onDeleteColumn={deleteColumn}
      onMoveColumn={(id, index) => setColumns((prev) => moveColumn(prev, id, index))}
    />
  )
}
