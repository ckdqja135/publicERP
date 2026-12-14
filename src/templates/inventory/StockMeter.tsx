import { getStockLevel } from './stock'

interface StockMeterProps {
  quantity: number
  safetyStock: number
  size?: 'sm' | 'lg'
}

/**
 * 현재 수량 막대와 안전재고 눈금. 시각 보조용이라 스크린리더에서는 숨기고,
 * 수치와 '부족/품절' 문구는 항상 옆에 따로 보여준다.
 */
export function StockMeter({ quantity, safetyStock, size = 'sm' }: StockMeterProps) {
  const max = Math.max(quantity, safetyStock * 2, 1)
  const level = getStockLevel({ quantity, safetyStock })
  return (
    <span className={`inv-meter inv-meter--${size} inv-meter--${level}`} aria-hidden="true">
      <span className="inv-meter__fill" style={{ width: `${(quantity / max) * 100}%` }} />
      {safetyStock > 0 && <span className="inv-meter__mark" style={{ left: `${(safetyStock / max) * 100}%` }} />}
    </span>
  )
}
