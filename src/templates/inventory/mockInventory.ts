/**
 * 데모용 재고 목업 생성기. 실제 데이터로 바꿀 때는 이 파일을 쓰지 않으면 된다.
 * 같은 기준 시각(now)이면 항상 같은 데이터를 만든다. 품목마다 이력의 마지막 잔량이 현재 수량과 같다.
 */
import { movementReasons } from './stock'
import type { MovementType, StockItem, StockMovement } from './types'

// [SKU, 상품명, 분류, 단위, 안전재고]
const catalog: [string, string, string, string, number][] = [
  ['OFF-A4-80', 'A4 복사용지 80g (2,500매)', '사무용품', 'BOX', 40],
  ['OFF-A3-80', 'A3 복사용지 80g (1,250매)', '사무용품', 'BOX', 10],
  ['OFF-PEN-BK', '중성펜 0.5mm 검정 (12개입)', '사무용품', 'BOX', 30],
  ['OFF-PEN-RD', '중성펜 0.5mm 빨강 (12개입)', '사무용품', 'BOX', 10],
  ['OFF-NOTE-A5', '스프링 노트 A5', '사무용품', 'EA', 100],
  ['OFF-FILE-10', '클리어 파일 20매 (10개입)', '사무용품', 'BOX', 20],
  ['OFF-STAPLE', '스테이플러 침 33호', '사무용품', 'BOX', 50],
  ['OFF-MEMO-76', '점착 메모지 76×76', '사무용품', 'EA', 80],
  ['LIV-TIS-30', '각티슈 250매 (30개입)', '생활용품', 'BOX', 15],
  ['LIV-HAND-500', '핸드워시 500ml', '생활용품', 'EA', 40],
  ['LIV-CUP-1000', '종이컵 6.5oz (1,000개)', '생활용품', 'BOX', 12],
  ['LIV-TOWEL-5K', '핸드타월 (5,000매)', '생활용품', 'BOX', 10],
  ['KIT-COF-1KG', '원두커피 1kg 하우스 블렌드', '탕비실', 'EA', 20],
  ['KIT-TEA-100', '녹차 티백 (100개입)', '탕비실', 'BOX', 15],
  ['KIT-MIX-100', '커피믹스 (100개입)', '탕비실', 'BOX', 20],
  ['KIT-WATER-24', '생수 500ml (24병)', '탕비실', 'BOX', 30],
  ['ELC-MOU-WL', '무선 마우스', '전자기기', 'EA', 15],
  ['ELC-KB-USB', 'USB 키보드', '전자기기', 'EA', 10],
  ['ELC-HUB-7', 'USB 허브 7포트', '전자기기', 'EA', 8],
  ['ELC-CBL-C2', 'USB-C 케이블 2m', '전자기기', 'EA', 30],
  ['ELC-BAT-AA', 'AA 건전지 (20개입)', '전자기기', 'BOX', 12],
  ['ELC-MON-27', '27인치 모니터', '전자기기', 'EA', 4],
  ['FUR-CHAIR-M', '메시 사무용 의자', '가구', 'EA', 5],
  ['FUR-DESK-14', '사무용 책상 1400', '가구', 'EA', 3],
  ['FUR-CAB-3', '3단 서랍장', '가구', 'EA', 4],
  ['CLN-WIPE-10', '물티슈 80매 (10개입)', '청소용품', 'BOX', 20],
  ['CLN-BAG-50L', '쓰레기봉투 50L (100매)', '청소용품', 'BOX', 10],
  ['CLN-GLOVE-M', '니트릴 장갑 M (100매)', '청소용품', 'BOX', 8],
  ['CLN-DET-4L', '다목적 세정제 4L', '청소용품', 'EA', 6],
  ['CLN-MOP-R', '극세사 밀대 걸레 리필', '청소용품', 'EA', 10],
]

const zoneByCategory: Record<string, string> = {
  사무용품: 'A',
  생활용품: 'B',
  탕비실: 'B',
  청소용품: 'C',
  전자기기: 'D',
  가구: 'E',
}

// 일부 품목은 일부러 부족·품절 상태로 만든다 (경고 화면을 바로 볼 수 있도록).
const lowIndexes = new Set([2, 9, 13, 18, 26, 28])
const outIndexes = new Set([5, 21])

function createRandom(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const HOUR = 3_600_000

export function createMockInventory(now: Date = new Date()): { items: StockItem[]; movements: StockMovement[] } {
  const random = createRandom(4242)
  const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))
  const zoneCounters = new Map<string, number>()
  const items: StockItem[] = []
  const draftMovements: Omit<StockMovement, 'id'>[] = []

  catalog.forEach(([sku, name, category, unit, safetyStock], index) => {
    const zone = zoneByCategory[category] ?? 'A'
    const slot = (zoneCounters.get(zone) ?? 0) + 1
    zoneCounters.set(zone, slot)
    const location = `${zone}-${String(Math.ceil(slot / 4)).padStart(2, '0')}-${String(((slot - 1) % 4) + 1).padStart(2, '0')}`

    const quantity = outIndexes.has(index)
      ? 0
      : lowIndexes.has(index)
        ? int(1, Math.max(1, safetyStock - 1))
        : int(safetyStock, safetyStock * 3)

    // 현재 수량에서 거꾸로 거슬러 올라가며 이력을 만든다.
    const history: Omit<StockMovement, 'id'>[] = []
    let balance = quantity
    let at = now.getTime() - int(2, 40) * HOUR
    const count = int(3, 7)
    for (let k = 0; k < count; k++) {
      let type: MovementType = random() < 0.55 ? 'out' : 'in'
      let q = type === 'in' ? Math.min(balance, int(Math.ceil(safetyStock / 2), safetyStock * 2)) : 0
      if (type === 'in' && q <= 0) type = 'out'
      if (type === 'out') q = int(1, Math.max(2, Math.ceil(safetyStock * 0.6)))
      const reasons = movementReasons[type]
      history.push({
        sku,
        type,
        quantity: q,
        balanceAfter: balance,
        reason: type === 'in' ? (reasons[0] as string) : (reasons[random() < 0.7 ? 0 : 1] as string),
        at: new Date(at).toISOString(),
      })
      balance = type === 'in' ? balance - q : balance + q
      at -= int(10, 120) * HOUR
    }
    draftMovements.push(...history)
    items.push({
      sku,
      name,
      category,
      location,
      unit,
      quantity,
      safetyStock,
      updatedAt: history[0]?.at ?? now.toISOString(),
    })
  })

  // 이력 번호는 시간순 일련번호, 목록은 최신순.
  const movements = draftMovements
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((m, i) => ({ ...m, id: `MV-${String(i + 1).padStart(5, '0')}` }))
    .reverse()
  return { items, movements }
}
