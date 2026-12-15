// 칸반 보드 템플릿의 공개 진입점.
export type { BoardColumn, CardDraft, CardMove, CardPriority, KanbanCard } from './types'
export {
  defaultColumns,
  cardPriorities,
  priorityMeta,
  columnCards,
  nextOrder,
  nextCardId,
  validateCardDraft,
  hasDraftErrors,
  normalizeDraft,
  addCard,
  updateCard,
  removeCard,
  moveCard,
  addColumn,
  renameColumn,
  moveColumn,
  removeColumn,
  validateColumnTitle,
  isSameMove,
  resolveBeforeId,
  wipState,
  dueState,
  boardLanes,
  laneKey,
  matchesCard,
  BoardError,
  type CardDraftErrors,
  type DueState,
  type Lane,
  type LaneBy,
  type BoardFilter,
} from './board'
export { KanbanPage, defaultBoardView, type KanbanPageProps, type BoardView } from './KanbanPage'
export { KanbanBoard, type KanbanBoardProps, type BoardDrop } from './KanbanBoard'
export { ColumnDialog, type ColumnDialogProps } from './ColumnDialog'
export { createMockBoard, mockBoardLabels, mockBoardAssignees } from './mockBoard'
