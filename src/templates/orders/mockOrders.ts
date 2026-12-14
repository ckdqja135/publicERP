/**
 * 데모용 주문 목업 생성기. 실제 데이터로 바꿀 때는 이 파일을 쓰지 않으면 된다.
 * 같은 기준 시각(now)이면 항상 같은 데이터를 만든다. 날짜는 now 기준 최근 45일에 흩어진다.
 */
import { toDateKey } from '../../ui-kit/locale'
import { ORDER_FLOW } from './status'
import type { Order, OrderItem, OrderStatus, OrderStatusChange } from './types'

const products = [
  { sku: 'OFF-A4-80', name: 'A4 복사용지 80g (2,500매)', price: 24900 },
  { sku: 'OFF-PEN-BK', name: '중성펜 0.5mm 검정 (12개입)', price: 8400 },
  { sku: 'OFF-NOTE-A5', name: '스프링 노트 A5', price: 3200 },
  { sku: 'OFF-FILE-10', name: '클리어 파일 20매 (10개입)', price: 12500 },
  { sku: 'LIV-TIS-30', name: '각티슈 250매 (30개입)', price: 21900 },
  { sku: 'LIV-HAND-500', name: '핸드워시 500ml', price: 6900 },
  { sku: 'LIV-CUP-1000', name: '종이컵 6.5oz (1,000개)', price: 15800 },
  { sku: 'KIT-COF-1KG', name: '원두커피 1kg 하우스 블렌드', price: 28000 },
  { sku: 'KIT-TEA-100', name: '녹차 티백 (100개입)', price: 9900 },
  { sku: 'ELC-MOU-WL', name: '무선 마우스', price: 19800 },
  { sku: 'ELC-KB-USB', name: 'USB 키보드', price: 24500 },
  { sku: 'ELC-HUB-7', name: 'USB 허브 7포트', price: 32000 },
  { sku: 'FUR-CHAIR-M', name: '메시 사무용 의자', price: 189000 },
  { sku: 'FUR-DESK-14', name: '사무용 책상 1400', price: 259000 },
  { sku: 'CLN-WIPE-10', name: '물티슈 80매 (10개입)', price: 11900 },
  { sku: 'CLN-BAG-50L', name: '쓰레기봉투 50L (100매)', price: 13500 },
]
const surnames = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신']
const givenNames = ['서연', '민준', '지우', '하은', '도윤', '수아', '예준', '지호', '서준', '하린', '유나', '시우', '은서', '건우']
const companies = ['한결상사', '누리오피스', '다온유통', '새봄디자인', '바른회계사무소', '온길물류', '초록카페']
const channels = ['자사몰', '오픈마켓', 'B2B 도매', '전화 주문']
const regions = ['서울 마포구', '서울 강남구', '경기 성남시 분당구', '부산 해운대구', '대전 유성구', '인천 연수구', '대구 수성구', '광주 북구']
const roads = ['중앙로', '한빛로', '새솔길', '푸른숲로', '누리대로']

/** 시드 고정 난수 (mulberry32) */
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

function pickStatus(ageHours: number, r: number): OrderStatus {
  if (ageHours < 24) return r < 0.4 ? 'pending' : r < 0.8 ? 'paid' : r < 0.95 ? 'preparing' : 'cancelled'
  if (ageHours < 72) return r < 0.1 ? 'pending' : r < 0.25 ? 'paid' : r < 0.55 ? 'preparing' : r < 0.95 ? 'shipped' : 'cancelled'
  if (ageHours < 168) return r < 0.4 ? 'shipped' : r < 0.9 ? 'delivered' : 'cancelled'
  return r < 0.88 ? 'delivered' : 'cancelled'
}

export function createMockOrders(now: Date = new Date(), count = 137): Order[] {
  const random = createRandom(20261214)
  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)] as T
  const nowMs = now.getTime()

  const drafts = Array.from({ length: count }, () => {
    // 최근 주문이 더 많도록 나이를 제곱 분포로 뽑는다.
    const ageHours = Math.max(0.3, random() ** 1.6 * 45 * 24)
    const orderedAtMs = nowMs - ageHours * HOUR
    const isB2B = random() < 0.25
    const channel = isB2B ? 'B2B 도매' : pick(channels.filter((c) => c !== 'B2B 도매'))
    const customerName = isB2B ? pick(companies) : pick(surnames) + pick(givenNames)

    const lineCount = 1 + Math.floor(random() * (isB2B ? 4 : 3))
    const items: OrderItem[] = []
    for (let i = 0; i < lineCount; i++) {
      const p = pick(products)
      if (items.some((it) => it.sku === p.sku)) continue
      const quantity = isB2B ? 5 + Math.floor(random() * 26) : 1 + Math.floor(random() * 3)
      items.push({ sku: p.sku, name: p.name, quantity, unitPrice: p.price })
    }
    const subtotal = items.reduce((s, it) => s + it.quantity * it.unitPrice, 0)
    const shippingFee = subtotal < 50000 ? 3000 : 0
    const discount = isB2B ? Math.round((subtotal * 0.05) / 10) * 10 : 0

    const status = pickStatus(ageHours, random())
    const history = buildHistory(status, orderedAtMs, nowMs, random)

    return {
      orderedAtMs,
      order: {
        id: '',
        orderedAt: new Date(orderedAtMs).toISOString(),
        customerName,
        channel,
        items,
        totalAmount: subtotal + shippingFee - discount,
        status,
        shippingAddress: `${pick(regions)} ${pick(roads)} ${10 + Math.floor(random() * 190)}`,
        history,
      } satisfies Order,
    }
  })

  // 주문번호는 주문일 기준 일련번호: SO-YYMMDD-NNN
  drafts.sort((a, b) => a.orderedAtMs - b.orderedAtMs)
  const perDay = new Map<string, number>()
  return drafts
    .map(({ order }) => {
      const day = toDateKey(order.orderedAt).slice(2).replaceAll('-', '')
      const seq = (perDay.get(day) ?? 0) + 1
      perDay.set(day, seq)
      return { ...order, id: `SO-${day}-${String(seq).padStart(3, '0')}` }
    })
    .reverse()
}

function buildHistory(status: OrderStatus, startMs: number, nowMs: number, random: () => number): OrderStatusChange[] {
  const path: OrderStatus[] =
    status === 'cancelled'
      ? [...ORDER_FLOW.slice(0, 1 + Math.floor(random() * 3)), 'cancelled']
      : ORDER_FLOW.slice(0, ORDER_FLOW.indexOf(status) + 1)
  const span = nowMs - startMs
  return path.map((to, i) => ({
    at: new Date(startMs + (span * i) / (path.length + 0.5)).toISOString(),
    from: i === 0 ? null : (path[i - 1] as OrderStatus),
    to,
    ...(to === 'shipped' ? { note: `송장번호 ${600000 + Math.floor(random() * 399999)}-${1000 + Math.floor(random() * 8999)}` } : {}),
    ...(to === 'cancelled' ? { note: '고객 요청으로 취소' } : {}),
  }))
}
