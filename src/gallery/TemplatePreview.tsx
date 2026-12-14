import { useLayoutEffect, useRef, useState } from 'react'
import { InventoryPage } from '../templates/inventory/InventoryPage'
import { getStockLevel } from '../templates/inventory/stock'
import { OrderListPage } from '../templates/orders/OrderListPage'
import { PurchaseDetailPage } from '../templates/purchases/PurchaseDetailPage'
import type { DemoData } from './demoStore'
import type { TemplateId } from './router'

const CANVAS_WIDTH = 1280
const noop = () => {}

/**
 * 실제 템플릿 컴포넌트를 축소해 그린 미리보기.
 * 조작할 수 없도록 inert로 막고, 같은 내용이 옆에 글로 있으므로 스크린리더에서는 숨긴다.
 */
export function TemplatePreview({ id, data, height = 220 }: { id: TemplateId; data: DemoData; height?: number }) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.28)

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
        selectedSku={focus?.sku ?? null}
        onSelectSku={noop}
        onRegisterMovement={noop}
      />
    )
  } else {
    const request = data.purchases.find((p) => p.status === 'submitted') ?? data.purchases[0]
    page = <PurchaseDetailPage request={request} onBack={noop} onEdit={noop} onAction={noop} />
  }

  return (
    <div ref={frameRef} className="gal-preview" style={{ height }} aria-hidden="true" inert>
      <div className="gal-preview__canvas" style={{ width: CANVAS_WIDTH, transform: `scale(${scale})` }}>
        {page}
      </div>
    </div>
  )
}
