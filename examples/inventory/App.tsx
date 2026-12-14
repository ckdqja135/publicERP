// 재고 화면 최소 예제: 품목 목록 + 선택 품목 패널 + 입출고 등록.
// 파일 위치: 내 프로젝트의 src/App.tsx, 가져온 코드는 src/erp/ 아래에 둔다.
import { useState } from 'react'
import './erp/ui-kit/ui-kit.css'
import './erp/templates/inventory/inventory.css'
import { InventoryPage } from './erp/templates/inventory/InventoryPage'
import { applyStockMovement } from './erp/templates/inventory/stock'
import type { MovementInput, StockItem, StockMovement } from './erp/templates/inventory/types'

// 내 시스템의 품목·재고를 StockItem 모양으로 바꿔 넣는다.
const initialItems: StockItem[] = [
  { sku: 'BOX-S', name: '택배 상자 소', category: '포장재', location: 'A-01-01', unit: 'EA', quantity: 120, safetyStock: 100, updatedAt: '2026-12-14T09:00:00+09:00' },
  { sku: 'TAPE-48', name: '박스 테이프 48mm', category: '포장재', location: 'A-01-02', unit: 'EA', quantity: 8, safetyStock: 20, updatedAt: '2026-12-14T09:00:00+09:00' },
  { sku: 'LABEL-A4', name: '송장 라벨지 A4', category: '소모품', location: 'B-02-01', unit: 'BOX', quantity: 0, safetyStock: 5, updatedAt: '2026-12-13T17:30:00+09:00' },
]

export default function App() {
  const [items, setItems] = useState(initialItems)
  const [movements, setMovements] = useState<StockMovement[]>([])
  const [selectedSku, setSelectedSku] = useState<string | null>(null)

  // 실제 API를 쓴다면 여기서 서버에 저장하고, 응답으로 받은 품목·이력으로 상태를 바꾼다.
  // 예외를 던지면 화면이 그 메시지를 오류로 보여준다.
  function registerMovement(input: MovementInput) {
    const item = items.find((i) => i.sku === input.sku)
    if (!item) throw new Error('품목을 찾을 수 없습니다.')
    const result = applyStockMovement(item, input, { id: `MV-${movements.length + 1}` })
    setItems((prev) => prev.map((i) => (i.sku === item.sku ? result.item : i)))
    setMovements((prev) => [result.movement, ...prev])
  }

  return (
    <InventoryPage
      items={items}
      movements={movements}
      selectedSku={selectedSku}
      onSelectSku={setSelectedSku}
      onRegisterMovement={registerMovement}
    />
  )
}
