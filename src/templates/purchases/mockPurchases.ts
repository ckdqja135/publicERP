/**
 * 데모용 구매 요청 목업. 실제 데이터로 바꿀 때는 이 파일을 쓰지 않으면 된다.
 * 날짜는 기준 시각(now)에서 며칠 전·후로 계산한다.
 */
import { addDaysToKey, toDateKey } from '../../ui-kit/locale'
import type { PurchaseEvent, PurchaseEventType, PurchaseLine, PurchaseRequest, PurchaseStatus } from './types'

interface Seed {
  title: string
  department: string
  requester: string
  vendor?: string
  reason: string
  /** 며칠 전에 작성했는지 */
  createdDaysAgo: number
  /** 작성일로부터 며칠 뒤가 필요일인지 */
  neededAfterDays: number
  lines: [name: string, spec: string, quantity: number, unitPrice: number][]
  /** 작성 이후 이어진 처리. [종류, 작성 후 경과 시간(시간), 처리자, 의견] */
  flow: [PurchaseEventType, number, string, string?][]
}

const APPROVER = '정하은 (경영지원팀장)'

const seeds: Seed[] = [
  {
    title: '신규 입사자 업무용 주변기기',
    department: '개발팀',
    requester: '윤시우',
    vendor: '사내 지정 IT 공급처',
    reason: '12월 입사 예정 3명의 업무 환경 준비',
    createdDaysAgo: 1,
    neededAfterDays: 10,
    lines: [
      ['27인치 모니터', 'QHD, 높낮이 조절 스탠드', 3, 289000],
      ['무선 마우스', '저소음', 3, 19800],
      ['USB 키보드', '한/영 각인', 3, 24500],
    ],
    flow: [['submitted', 2, '윤시우']],
  },
  {
    title: '물류센터 안전 장갑 보충',
    department: '물류팀',
    requester: '강도윤',
    reason: '재고 부족 경고 — 니트릴 장갑 사용량 증가',
    createdDaysAgo: 2,
    neededAfterDays: 5,
    lines: [['니트릴 장갑', 'M 사이즈, 100매', 20, 7800]],
    flow: [['submitted', 1, '강도윤']],
  },
  {
    title: '영업팀 명함 인쇄',
    department: '영업팀',
    requester: '조예준',
    vendor: '동네 인쇄소',
    reason: '직급 변경자 4명 명함 재발급',
    createdDaysAgo: 3,
    neededAfterDays: 7,
    lines: [['명함 인쇄', '양면 컬러, 200매', 4, 18000]],
    flow: [['submitted', 5, '조예준']],
  },
  {
    title: '회의실 화상회의 장비',
    department: '경영지원팀',
    requester: '서은서',
    reason: '대회의실 화상회의 품질 개선',
    createdDaysAgo: 4,
    neededAfterDays: 14,
    lines: [
      ['화상회의 카메라', '광각, USB 연결', 1, 420000],
      ['회의용 스피커폰', '마이크 내장', 1, 310000],
    ],
    flow: [['submitted', 20, '서은서']],
  },
  {
    title: '1분기 사무용품 정기 구매',
    department: '경영지원팀',
    requester: '서은서',
    reason: '분기 정기 구매 (복사용지·필기구)',
    createdDaysAgo: 0,
    neededAfterDays: 12,
    lines: [
      ['A4 복사용지 80g', '2,500매 BOX', 30, 24900],
      ['중성펜 0.5mm 검정', '12개입', 20, 8400],
    ],
    flow: [],
  },
  {
    title: '전시회 홍보물 제작',
    department: '마케팅팀',
    requester: '한유나',
    reason: '2월 박람회 부스 홍보물',
    createdDaysAgo: 1,
    neededAfterDays: 30,
    lines: [
      ['배너 인쇄', '600×1800mm', 2, 65000],
      ['리플릿 인쇄', 'A4 3단, 1,000부', 1, 380000],
    ],
    flow: [['updated', 3, '한유나']],
  },
  {
    title: '창고 선반 추가 설치',
    department: '물류팀',
    requester: '강도윤',
    reason: 'E 구역 가구 보관 공간 부족',
    createdDaysAgo: 0,
    neededAfterDays: 20,
    lines: [['경량 랙 선반', '1200×600×1800, 5단', 4, 156000]],
    flow: [],
  },
  {
    title: '탕비실 원두·티백 보충',
    department: '경영지원팀',
    requester: '서은서',
    reason: '월간 탕비실 소모품',
    createdDaysAgo: 9,
    neededAfterDays: 4,
    lines: [
      ['원두커피 1kg', '하우스 블렌드', 6, 28000],
      ['녹차 티백', '100개입', 4, 9900],
    ],
    flow: [
      ['submitted', 1, '서은서'],
      ['approved', 6, APPROVER, '월간 예산 범위 내 승인'],
    ],
  },
  {
    title: '개발팀 테스트 기기',
    department: '개발팀',
    requester: '윤시우',
    reason: '모바일 화면 호환성 테스트',
    createdDaysAgo: 12,
    neededAfterDays: 10,
    lines: [
      ['테스트용 태블릿', '10인치, Wi-Fi', 2, 450000],
      ['USB-C 케이블', '2m', 4, 9900],
    ],
    flow: [
      ['submitted', 2, '윤시우'],
      ['approved', 30, APPROVER],
    ],
  },
  {
    title: '청소용품 월간 구매',
    department: '경영지원팀',
    requester: '서은서',
    reason: '월간 청소 소모품',
    createdDaysAgo: 16,
    neededAfterDays: 5,
    lines: [
      ['쓰레기봉투 50L', '100매', 10, 13500],
      ['다목적 세정제', '4L', 4, 15000],
    ],
    flow: [
      ['submitted', 1, '서은서'],
      ['approved', 3, APPROVER],
    ],
  },
  {
    title: '사무실 의자 전면 교체',
    department: '경영지원팀',
    requester: '서은서',
    reason: '노후 의자 교체 요청 다수',
    createdDaysAgo: 7,
    neededAfterDays: 21,
    lines: [['메시 사무용 의자', '팔걸이 포함', 25, 189000]],
    flow: [
      ['submitted', 4, '서은서'],
      ['rejected', 26, APPROVER, '예산 초과입니다. 노후도가 높은 10개를 우선 교체하는 안으로 다시 요청해 주세요.'],
    ],
  },
  {
    title: '프린터 토너 구매',
    department: '영업팀',
    requester: '조예준',
    reason: '영업팀 복합기 토너 소진',
    createdDaysAgo: 6,
    neededAfterDays: 3,
    lines: [['복합기 토너', '검정, 정품', 2, 98000]],
    flow: [
      ['submitted', 1, '조예준'],
      ['rejected', 5, APPROVER, '경영지원팀 공용 재고(2개)가 있습니다. 재고를 먼저 사용해 주세요.'],
      ['reopened', 20, '조예준'],
    ],
  },
]

const statusAfter: Record<PurchaseEventType, PurchaseStatus> = {
  created: 'draft',
  updated: 'draft',
  submitted: 'submitted',
  approved: 'approved',
  rejected: 'rejected',
  reopened: 'draft',
}

const HOUR = 3_600_000
const DAY = 24 * HOUR

export function createMockPurchases(now: Date = new Date()): PurchaseRequest[] {
  // 오래된 요청부터 번호를 매긴다: PR-YYMM-NNN
  const ordered = seeds
    .map((seed, index) => ({ seed, createdAt: new Date(now.getTime() - seed.createdDaysAgo * DAY - (index + 1) * 2 * HOUR) }))
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())

  const perMonth = new Map<string, number>()
  const requests = ordered.map(({ seed, createdAt }) => {
    const createdKey = toDateKey(createdAt)
    const month = `${createdKey.slice(2, 4)}${createdKey.slice(5, 7)}`
    const seq = (perMonth.get(month) ?? 0) + 1
    perMonth.set(month, seq)
    const id = `PR-${month}-${String(seq).padStart(3, '0')}`

    const events: PurchaseEvent[] = [{ id: `${id}-E1`, type: 'created', at: createdAt.toISOString(), actor: seed.requester }]
    let status: PurchaseStatus = 'draft'
    for (const [type, hoursAfter, actor, comment] of seed.flow) {
      // 처리 시각이 현재를 넘지 않도록 자른다.
      const at = Math.min(createdAt.getTime() + hoursAfter * HOUR, now.getTime() - (seed.flow.length - events.length + 1) * 600_000)
      events.push({ id: `${id}-E${events.length + 1}`, type, at: new Date(at).toISOString(), actor, ...(comment ? { comment } : {}) })
      status = statusAfter[type]
    }

    const lines: PurchaseLine[] = seed.lines.map(([name, spec, quantity, unitPrice], i) => ({
      id: `${id}-L${i + 1}`,
      name,
      spec,
      quantity,
      unitPrice,
    }))

    return {
      id,
      title: seed.title,
      department: seed.department,
      requester: seed.requester,
      neededBy: addDaysToKey(createdKey, seed.neededAfterDays),
      ...(seed.vendor ? { vendor: seed.vendor } : {}),
      reason: seed.reason,
      lines,
      status,
      createdAt: createdAt.toISOString(),
      updatedAt: events.at(-1)?.at ?? createdAt.toISOString(),
      history: events,
    } satisfies PurchaseRequest
  })
  return requests.reverse()
}
