import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { mockMonthlyTargets } from '../templates/charts/mockSales'
import { ReportPage } from '../templates/charts/ReportPage'
import { InventoryPage } from '../templates/inventory/InventoryPage'
import { KanbanPage } from '../templates/kanban/KanbanPage'
import { mockBoardLabels } from '../templates/kanban/mockBoard'
import { getStockLevel } from '../templates/inventory/stock'
import { OrderListPage } from '../templates/orders/OrderListPage'
import { PurchaseDetailPage } from '../templates/purchases/PurchaseDetailPage'
import { SchedulePage } from '../templates/schedule/SchedulePage'
import { getDemoSales } from './demoSales'
import type { DemoData } from './demoStore'
import type { TemplateId } from './router'

const CANVAS_WIDTH = 1280
const noop = () => {}

// 재고 템플릿은 화면 폭 720px 이하에서 품목 패널을 모달 시트로 연다. 미리보기 안에서 모달이 열리면
// (inert라 조작도 못 하는) 시트가 화면 전체를 막으므로, 그 폭에서는 품목을 고르지 않은 목록만 그린다.
const NARROW_QUERY = '(max-width: 720px)'
function subscribeNarrow(onChange: () => void) {
  const list = window.matchMedia(NARROW_QUERY)
  list.addEventListener('change', onChange)
  return () => list.removeEventListener('change', onChange)
}
const isNarrow = () => window.matchMedia(NARROW_QUERY).matches

/**
 * 실제 템플릿 컴포넌트를 축소해 그린 미리보기.
 * 조작할 수 없도록 inert로 막고, 같은 내용이 옆에 글로 있으므로 스크린리더에서는 숨긴다.
 */
export function TemplatePreview({ id, data, height = 220 }: { id: TemplateId; data: DemoData; height?: number }) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.28)
  const narrow = useSyncExternalStore(subscribeNarrow, isNarrow)

  useLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const update = () => setScale(frame.clientWidth / CANVAS_WIDTH)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [])

  let page
  if (id === 'orders') {
    page = <OrderListPage orders={data.orders} onOpenOrder={noop} />
  } else if (id === 'inventory') {
    const focus = data.stockItems.find((i) => getStockLevel(i) === 'low') ?? data.stockItems[0]
    page = (
      <InventoryPage
        items={data.stockItems}
        movements={data.stockMovements}
        selectedSku={narrow ? null : (focus?.sku ?? null)}
        onSelectSku={noop}
        onRegisterMovement={noop}
      />
    )
  } else if (id === 'purchases') {
    const request = data.purchases.find((p) => p.status === 'submitted') ?? data.purchases[0]
    page = <PurchaseDetailPage request={request} onBack={noop} onEdit={noop} onAction={noop} />
  } else if (id === 'charts') {
    page = <ReportPage records={getDemoSales()} monthlyTargets={mockMonthlyTargets} />
  } else if (id === 'schedule') {
    page = (
      <SchedulePage tasks={data.tasks} selectedTaskId={null} onSelectTask={noop} onCreateTask={noop} onUpdateTask={noop} />
    )
  } else {
    page = (
      <KanbanPage
        cards={data.cards}
        labels={mockBoardLabels}
        selectedCardId={null}
        onSelectCard={noop}
        onCreateCard={noop}
        onUpdateCard={noop}
        onMoveCard={noop}
      />
    )
  }

  return (
    <div ref={frameRef} className="gal-preview" style={{ height }} aria-hidden="true" inert>
      <div className="gal-preview__canvas" style={{ width: CANVAS_WIDTH, transform: `scale(${scale})` }}>
        {page}
      </div>
    </div>
  )
}
