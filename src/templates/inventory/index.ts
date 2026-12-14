// 재고 템플릿의 공개 진입점.
export type { StockItem, StockMovement, MovementInput, MovementType } from './types'
export {
  getStockLevel,
  countStockLevels,
  stockLevelMeta,
  movementReasons,
  movementTypeMeta,
  validateMovement,
  applyStockMovement,
  StockMovementError,
} from './stock'
export { queryStock, defaultStockListQuery, type StockListQuery } from './query'
export { InventoryPage, type InventoryPageProps } from './InventoryPage'
export { createMockInventory } from './mockInventory'
