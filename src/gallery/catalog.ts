/**
 * 갤러리에 보여줄 템플릿 소개와 '코드 가져가기' 안내.
 * - 가져갈 파일 목록은 template-files.json에서 읽는다. 이 목록은 테스트(tests/architecture.test.ts)가
 *   예제 파일의 실제 import와 같은지 검사하고, scripts/verify-standalone.mjs가 빈 프로젝트에 복사해 빌드해 본다.
 * - 최소 사용 예제는 examples/ 의 실제 파일을 그대로 보여준다.
 */
import chartsExample from '../../examples/charts/App.tsx?raw'
import inventoryExample from '../../examples/inventory/App.tsx?raw'
import kanbanExample from '../../examples/kanban/App.tsx?raw'
import ordersExample from '../../examples/orders-list/App.tsx?raw'
import purchasesExample from '../../examples/purchases/App.tsx?raw'
import scheduleExample from '../../examples/schedule/App.tsx?raw'
import type { IconName } from '../ui-kit/Icon'
import type { TemplateId } from './router'
import manifest from './template-files.json'

export interface PropDoc {
  name: string
  type: string
  description: string
}

export interface TemplateInfo {
  id: TemplateId
  name: string
  icon: IconName
  /** 카드 한 줄 소개 */
  summary: string
  /** 어떤 업무에 쓰는 화면인지 */
  useCase: string
  /** 이 화면을 설계할 때 우선한 것 */
  designFocus: string
  screens: { name: string; description: string }[]
  actions: string[]
  /** 템플릿 폴더 */
  folder: string
  example: { path: string; code: string; title: string; note: string }
  /** 예제를 동작시키는 데 필요한 파일 (저장소 기준 경로) */
  files: string[]
  packages: string[]
  /** 데이터·변경 동작을 주입하는 화면 컴포넌트와 props */
  components: { name: string; file: string; props: PropDoc[] }[]
  /** 화면 밖(서버·상태 관리)에서도 그대로 쓸 수 있는 규칙 함수 */
  rules: { name: string; description: string }[]
  /** 회사 규칙에 맞게 고칠 곳 */
  customize: string[]
  /** 데모와 실제 사용의 차이 */
  caution?: string
}

const loadProps: PropDoc[] = [
  { name: 'loading', type: 'boolean', description: '데이터를 기다리는 중이면 true. 로딩 상태를 보여준다.' },
  { name: 'error', type: 'string | null', description: '불러오기 실패 메시지. 있으면 오류 상태와 다시 시도 버튼을 보여준다.' },
  { name: 'onRetry', type: '() => void', description: '오류 상태에서 ‘다시 시도’를 눌렀을 때.' },
]

export const templates: TemplateInfo[] = [
  {
    id: 'orders',
    name: '주문 관리',
    icon: 'cart',
    summary: '주문을 상태별로 빠르게 훑고, 상세에서 다음 단계로 상태를 바꾸는 화면',
    useCase:
      '온라인·도매 주문을 접수부터 배송 완료까지 처리하는 운영 담당자용입니다. 결제 확인, 출고 준비, 배송 처리처럼 하루 업무를 목록에서 시작합니다.',
    designFocus: '목록에서 빠르게 훑기: 상태별 건수 필터를 맨 위에, 상태 배지를 두 번째 열에 두고 주문번호 열은 가로 스크롤에도 고정합니다.',
    screens: [
      { name: '주문 목록', description: '검색, 상태·기간 필터, 정렬, 페이지 나누기' },
      { name: '주문 상세', description: '진행 단계, 상태 변경, 주문 상품, 상태 이력' },
    ],
    actions: [
      '주문번호·고객·상품·채널 검색',
      '상태별 건수 필터와 기간(오늘·7일·30일·직접 입력) 필터',
      '주문일시·결제 금액·고객 정렬, 페이지당 20/50/100행',
      '허용된 다음 단계로만 상태 변경, 불가능하면 이유 표시',
      '주문 취소 전 확인창, 상태 변경 이력과 처리 메모 기록',
    ],
    folder: 'src/templates/orders',
    example: {
      path: manifest.orders.example,
      code: ordersExample,
      title: '주문 목록만 쓰기 (최소 단위)',
      note: '상세 화면까지 쓰려면 src/templates/orders 폴더(*.test.ts 제외)와 src/ui-kit 폴더를 통째로 복사하고 orders.css를 함께 import하세요. 두 폴더 밖을 import하지 않는다는 점은 의존 방향 테스트가 확인합니다.',
    },
    files: manifest.orders.files,
    packages: manifest.orders.packages,
    components: [
      {
        name: 'OrderListPage',
        file: 'OrderListPage.tsx',
        props: [
          { name: 'orders', type: 'Order[]', description: '보여줄 주문 전체. 검색·필터·정렬·페이지는 화면이 처리한다.' },
          { name: 'onOpenOrder', type: '(orderId: string) => void', description: '주문번호를 눌렀을 때. 라우터 이동 등을 여기서 한다.' },
          ...loadProps,
          { name: 'initialQuery', type: 'Partial<OrderListQuery>', description: '처음 열 때의 검색·필터·정렬 조건.' },
          { name: 'onQueryChange', type: '(query: OrderListQuery) => void', description: '조건이 바뀔 때마다 호출. 상세에서 돌아올 때 조건을 유지하려면 저장해 두었다가 initialQuery로 넘긴다.' },
          { name: 'title', type: 'string', description: '화면 제목. 기본값 ‘주문 관리’.' },
        ],
      },
      {
        name: 'OrderDetailPage',
        file: 'OrderDetailPage.tsx',
        props: [
          { name: 'order', type: 'Order | undefined', description: '없으면 ‘찾을 수 없음’을 보여준다.' },
          { name: 'onBack', type: '() => void', description: '‘목록으로’를 눌렀을 때.' },
          {
            name: 'onChangeStatus',
            type: '(orderId, nextStatus, note) => void | Promise<void>',
            description: '상태 변경. 서버 저장 지점. Promise면 끝날 때까지 버튼을 잠그고, 예외 메시지는 오류로 보여준다.',
          },
          ...loadProps,
        ],
      },
    ],
    rules: [
      { name: 'checkOrderStatusChange(from, to)', description: '변경 가능 여부와 불가 사유. 화면과 저장 로직이 같은 규칙을 쓴다.' },
      { name: 'changeOrderStatus(order, to, { at, note })', description: '상태와 이력을 바꾼 새 주문을 돌려준다. 허용되지 않으면 예외.' },
      { name: 'queryOrders(orders, query)', description: '검색·필터·정렬·페이지 결과와 상태별 건수. 서버에서 조회한다면 같은 조건을 API에 넘기면 된다.' },
    ],
    customize: [
      'status.ts — 상태 이름, 배지 색, 허용되는 상태 전환 규칙',
      'ui-kit/locale.ts — 날짜·통화 형식과 공통 문구',
      'ui-kit/tokens.css — 색상·글꼴·간격·모서리·상태 색',
    ],
  },
  {
    id: 'inventory',
    name: '상품·재고 관리',
    icon: 'box',
    summary: 'SKU별 현재 수량을 안전재고와 비교해 부족 품목을 먼저 보여주고, 입고·출고를 등록하는 화면',
    useCase:
      '창고·매장의 재고 담당자용입니다. 안전재고보다 적은 품목을 찾아 입고를 챙기고, 판매·사용·폐기로 나간 수량을 출고로 기록합니다.',
    designFocus: '수치와 경고: 재고율이 낮은 순으로 기본 정렬하고, 수량 막대와 부족·품절 배지, 선택 품목의 큰 숫자와 등록 후 재고 미리보기를 보여줍니다.',
    screens: [
      { name: '재고 목록', description: '재고 수준별 건수(누르면 필터), 검색, 보관 구역·분류 필터, 정렬' },
      { name: '품목 패널', description: '현재 수량·안전재고·부족분, 입고·출고 등록, 품목별 재고 이력' },
    ],
    actions: [
      'SKU·상품명·위치 검색, 보관 구역·분류 필터',
      '현재 수량·안전재고·재고율 정렬, 부족·품절 행 강조',
      '입고·출고 등록 시 현재 수량과 이력을 함께 갱신',
      '0 이하 수량, 소수, 현재 재고를 넘는 출고를 막고 이유 표시',
      '등록 전 ‘등록 후 재고’와 안전재고 미만 여부 미리보기',
    ],
    folder: 'src/templates/inventory',
    example: {
      path: manifest.inventory.example,
      code: inventoryExample,
      title: '재고 화면 + 입출고 등록',
      note: '입출고 계산은 applyStockMovement 한 함수로 끝납니다. 서버를 쓴다면 registerMovement 안에서 API를 호출하고 응답으로 상태를 바꾸세요.',
    },
    files: manifest.inventory.files,
    packages: manifest.inventory.packages,
    components: [
      {
        name: 'InventoryPage',
        file: 'InventoryPage.tsx',
        props: [
          { name: 'items', type: 'StockItem[]', description: '재고 품목 전체.' },
          { name: 'movements', type: 'StockMovement[]', description: '입출고 이력(최신순). 선택한 품목의 이력을 패널에 보여준다.' },
          { name: 'selectedSku', type: 'string | null', description: '오른쪽 패널에 열린 품목. 주소(URL)와 연결하려면 바깥에서 관리한다.' },
          { name: 'onSelectSku', type: '(sku: string | null) => void', description: 'SKU를 누르거나 패널을 닫을 때.' },
          {
            name: 'onRegisterMovement',
            type: '(input: MovementInput) => void | Promise<void>',
            description: '입고·출고 등록. 서버 저장 지점. 화면은 검증을 통과한 값만 보내며, 예외 메시지는 오류로 보여준다.',
          },
          ...loadProps,
          { name: 'initialQuery / onQueryChange', type: 'StockListQuery', description: '검색·필터·정렬 조건을 바깥에 보관할 때.' },
          { name: 'title', type: 'string', description: '화면 제목. 기본값 ‘상품·재고’.' },
        ],
      },
    ],
    rules: [
      { name: 'validateMovement(item, input)', description: '수량·사유 검증 오류. 초과 출고, 0 이하, 소수를 막는다.' },
      { name: 'applyStockMovement(item, input, { id, at })', description: '수량을 바꾼 새 품목과 이력 한 건을 돌려준다. 잘못된 입력이면 예외.' },
      { name: 'getStockLevel(item) / countStockLevels(items)', description: '품절·부족·정상 판정과 건수.' },
    ],
    customize: [
      'stock.ts — 부족 판정 기준(getStockLevel), 입고·출고 사유 목록',
      'StockItem.location — 첫 ‘-’ 앞을 보관 구역으로 본다 (stock.ts의 getZone)',
      'ui-kit/locale.ts, ui-kit/tokens.css — 형식·문구·디자인 토큰',
    ],
  },
  {
    id: 'purchases',
    name: '구매 요청·승인',
    icon: 'file',
    summary: '구매 요청을 작성하고, 승인 요청 → 승인 또는 반려까지 처리 이력을 남기는 화면',
    useCase:
      '부서에서 필요한 물품을 요청하고 결재자가 승인·반려하는 사내 업무용입니다. 반려된 요청은 고쳐서 다시 올릴 수 있습니다.',
    designFocus: '폼과 결재 이력: 품목 행 편집, 오류 요약과 첫 오류로 포커스 이동, 화면 아래 고정 저장 버튼, 상세의 결재 단계·처리 패널·이력 타임라인.',
    screens: [
      { name: '요청 목록', description: '상태별 건수 필터, 검색, 부서 필터, 정렬, 필요일이 가까운 요청 표시(D-3 · 지남)' },
      { name: '등록·수정 폼', description: '요청 정보, 품목 행 추가·삭제, 합계, 작성 중 저장 또는 승인 요청' },
      { name: '요청 상세', description: '결재 진행 단계, 승인·반려(의견), 다시 작성, 처리 이력' },
    ],
    actions: [
      '작성 → 승인 요청 → 승인 또는 반려 → (반려 시) 다시 작성',
      '필수 항목·지난 필요일·품목 수량/단가 검증, 오류 개수 요약',
      '반려할 때는 사유 필수, 승인·반려·승인 요청 전 확인창',
      '모든 처리를 시각·처리자·의견과 함께 이력으로 기록',
    ],
    folder: 'src/templates/purchases',
    example: {
      path: manifest.purchases.example,
      code: purchasesExample,
      title: '목록 → 폼 → 상세를 라우터 없이 연결',
      note: '라우터를 쓰는 앱이라면 View 상태 대신 각 화면을 경로에 연결하세요. 승인 권한 확인은 canApprove prop과 서버에서 처리해야 합니다.',
    },
    files: manifest.purchases.files,
    packages: manifest.purchases.packages,
    components: [
      {
        name: 'PurchaseListPage',
        file: 'PurchaseListPage.tsx',
        props: [
          { name: 'requests', type: 'PurchaseRequest[]', description: '구매 요청 전체.' },
          { name: 'onOpenRequest', type: '(id: string) => void', description: '요청번호를 눌렀을 때.' },
          { name: 'onCreate', type: '() => void', description: '‘구매 요청 등록’ 버튼. 없으면 버튼을 숨긴다.' },
          ...loadProps,
          { name: 'initialQuery / onQueryChange', type: 'PurchaseListQuery', description: '검색·필터·정렬 조건을 바깥에 보관할 때.' },
        ],
      },
      {
        name: 'PurchaseFormPage',
        file: 'PurchaseFormPage.tsx',
        props: [
          { name: 'mode', type: "'create' | 'edit'", description: "기본값 'create'. 'edit'이면 request를 수정한다." },
          { name: 'request', type: 'PurchaseRequest', description: '수정할 요청. 작성 중 상태만 수정할 수 있다.' },
          { name: 'defaultRequester', type: 'string', description: '새 요청의 요청자 기본값 (로그인 사용자 이름 등).' },
          { name: 'onCancel', type: '() => void', description: '‘취소’를 눌렀을 때.' },
          {
            name: 'onSubmit',
            type: "(draft, intent: 'save' | 'submit') => void | Promise<void>",
            description: '저장 지점. 검증을 통과한 값만 온다. submit이면 저장 후 승인 요청까지 처리한다.',
          },
          ...loadProps,
        ],
      },
      {
        name: 'PurchaseDetailPage',
        file: 'PurchaseDetailPage.tsx',
        props: [
          { name: 'request', type: 'PurchaseRequest | undefined', description: '없으면 ‘찾을 수 없음’을 보여준다.' },
          { name: 'onBack / onEdit', type: '() => void / (id) => void', description: '목록으로, 수정 화면으로.' },
          {
            name: 'onAction',
            type: '(id, action: PurchaseAction) => void | Promise<void>',
            description: '승인 요청·승인·반려·다시 작성. 서버 저장 지점. 예외 메시지는 오류로 보여준다.',
          },
          { name: 'canApprove', type: 'boolean', description: '승인·반려 버튼을 보여줄지. 실제 권한 판단은 서버의 몫이다. 기본값 true.' },
          { name: 'approvalNote', type: 'ReactNode', description: '결재 영역에 덧붙일 안내.' },
          ...loadProps,
        ],
      },
    ],
    rules: [
      { name: 'validatePurchaseDraft(draft, today)', description: '필수 항목·필요일·품목 검증 오류.' },
      { name: 'createPurchaseRequest / updatePurchaseRequest', description: '작성·수정한 요청을 만든다. 이력이 함께 쌓인다.' },
      { name: 'checkPurchaseAction / applyPurchaseAction', description: '상태별로 가능한 처리 확인과 반영. 허용되지 않으면 이유 또는 예외.' },
      { name: 'nextPurchaseId(existing, today)', description: '요청 번호 PR-YYMM-NNN. 서버가 번호를 정한다면 쓰지 않아도 된다.' },
      { name: 'getNeededByAlert(request, today)', description: '처리 중인 요청의 필요일이 7일 안이면 D-N · 오늘까지 · N일 지남 표시. 아니면 null.' },
    ],
    customize: [
      'workflow.ts — 상태 이름·색, 부서 목록(departments), 검증 규칙',
      '결재 단계를 늘리려면 PurchaseStatus와 checkPurchaseAction을 함께 고친다',
      'ui-kit/locale.ts, ui-kit/tokens.css — 형식·문구·디자인 토큰',
    ],
    caution: '데모의 승인·반려는 화면 동작을 보여주기 위한 시뮬레이션입니다. 권한 인증과 자동 발주는 구현되어 있지 않습니다.',
  },
  {
    id: 'charts',
    name: '차트·통계 지표',
    icon: 'barChart',
    summary: '지표 칸, 선·막대·순위·비중·목표 막대, 히트맵을 한 벌로 쓰는 차트 컴포넌트와 판매 실적 리포트 화면',
    useCase:
      '매출·주문·재고 같은 숫자를 기간별로 보고하는 화면용입니다. 컴포넌트만 골라 대시보드에 넣거나, 판매 실적 리포트 화면을 통째로 쓸 수 있습니다.',
    designFocus:
      '읽히는 차트: 한 줄 기간 필터가 모든 숫자를 함께 바꾸고, 변화는 색과 화살표·부호로, 계열은 범례와 이름으로 구분합니다. 모든 차트에 키보드로 읽는 툴팁과 ‘표로 보기’가 있습니다.',
    screens: [
      { name: '판매 실적 리포트', description: '기간(7일·30일·13주·12개월) 필터, 지표 4개와 이전 기간 대비, 매출 추이, 채널 비중·채널별 매출, 목표 달성률, 분류별 매출, 요일·시간대 히트맵' },
      { name: '차트 컴포넌트', description: 'StatTile · LineChart · BarChart · RankedBars · ShareBar · Meter · Heatmap · ChartCard' },
    ],
    actions: [
      '기간을 바꾸면 지표·차트·표가 같은 기간으로 함께 바뀜',
      '이전 기간(12개월은 전년 같은 기간) 대비 변화를 화살표·부호·색으로 표시',
      '선·막대·히트맵에 마우스나 화살표 키로 값 읽기 (세로선과 툴팁)',
      '차트마다 ‘표로 보기’로 모든 값을 표로 전환',
      '라이브러리 없이 SVG·CSS로 그려 화면 폭에 맞게 늘어남',
    ],
    folder: 'src/templates/charts',
    example: {
      path: manifest.charts.example,
      code: chartsExample,
      title: '지표 칸 + 선 차트 + 막대 차트',
      note: '리포트 화면 전체를 쓰려면 src/templates/charts 폴더(*.test.ts, mockSales.ts 제외)와 src/ui-kit 폴더를 복사하고 charts.css를 import하세요. 판매 기록을 SalesRecord 모양으로 넘기면 됩니다.',
    },
    files: manifest.charts.files,
    packages: manifest.charts.packages,
    components: [
      {
        name: 'LineChart · BarChart',
        file: 'LineChart.tsx · BarChart.tsx',
        props: [
          { name: 'labels', type: 'string[]', description: 'x축 라벨. 계열의 values와 개수가 같다.' },
          { name: 'series', type: 'ChartSeries[]', description: '{ name, values, color }. color는 1~6(계열 색 순서), accent(계열 하나), muted(비교용 회색). BarChart는 여러 계열을 아래부터 쌓는다.' },
          { name: 'formatValue', type: '(value: number) => string', description: '툴팁·끝 라벨의 값 형식 (예: formatCompactWon).' },
          { name: 'summary', type: 'string', description: '스크린리더용 한 줄 요약.' },
          { name: 'titles / formatTick / height / partialLast', type: '선택', description: '툴팁 제목, 세로축 형식(기본: 만·억 자동), 높이(기본 220), 마지막 구간 집계 중 표시.' },
        ],
      },
      {
        name: 'StatTile',
        file: 'StatTile.tsx',
        props: [
          { name: 'label / value', type: 'string', description: '이름과 형식화한 값.' },
          { name: 'change', type: 'number | null', description: '이전 기간 대비 변화율(0.12 = 12%). null이면 ‘비교할 이전 값 없음’.' },
          { name: 'goodDirection', type: "'up' | 'down'", description: "늘어나는 게 좋은 값이면 'up'(기본), 취소율처럼 줄어드는 게 좋으면 'down'. 색이 바뀐다." },
          { name: 'changeUnit / changeLabel / trend / size', type: '선택', description: "'%p'(비율의 차이), 비교 기준 문구, 작은 추이 선, 'lg'(대표 숫자)." },
        ],
      },
      {
        name: 'ReportPage',
        file: 'ReportPage.tsx',
        props: [
          { name: 'records', type: 'SalesRecord[]', description: '판매 기록(주문 한 건 = 한 줄). 취소 주문은 cancelled: true.' },
          { name: 'monthlyTargets', type: 'Record<string, number>', description: '채널별 월 목표. 없으면 목표 달성률 카드를 숨긴다.' },
          { name: 'channels', type: 'string[]', description: '채널 색 순서. 없으면 전체 매출이 큰 순서.' },
          { name: 'today', type: 'string', description: "기준일 'YYYY-MM-DD'. 집계는 전날까지. 기본값 오늘." },
          { name: 'initialPeriod / onPeriodChange', type: 'ReportPeriod', description: "'7d' | '30d' | '13w' | '12m'. 기간을 바깥에 보관할 때." },
          ...loadProps,
        ],
      },
    ],
    rules: [
      { name: 'buildSalesReport(records, { period, end })', description: '기간·비교 기간의 합계, 구간별 추이, 채널·분류별 합계, 요일×시간 주문 수. 서버 집계에도 같은 규칙을 쓸 수 있다.' },
      { name: 'reportBuckets(period, end)', description: '기간을 일·주·월 구간으로 나누고 같은 모양의 비교 기간을 만든다.' },
      { name: 'niceTicks(max) / axisFormatter(top)', description: '0부터의 깔끔한 눈금과, 한 축 안에서 단위(만·억)를 섞지 않는 라벨 형식.' },
      { name: 'changeRatio / formatChange / formatCompactWon', description: '변화율 계산과 표기(+12.3%, −0.8%p), 금액 줄임(1.23억 원).' },
      { name: 'goalAttainment(channels, monthlyTargets, days)', description: '월 목표를 기간 일수로 환산한 달성률.' },
    ],
    customize: [
      'charts.css 맨 위 — 계열 색(--chr-1~6, 순서 유지), 비교용 회색, 히트맵 단계 색, 강조색(--chr-accent)',
      'report.ts — 기간 종류(reportPeriods), 매출에서 뺄 주문 규칙',
      'ReportPage.tsx — 목표 달성률 상태 기준(goalTone), 카드 구성',
      'ui-kit/locale.ts — 시간대(요일·시각 계산), 날짜·통화 형식',
    ],
    caution: '데모의 판매 기록은 오늘 날짜를 기준으로 만든 목업이며 주문 관리 데모와 이어져 있지 않습니다. 목표 금액도 데모용 값입니다.',
  },
  {
    id: 'schedule',
    name: '간트 차트',
    icon: 'timeline',
    summary: '작업을 묶음별로 모아 타임라인 막대로 보고, 끌어서 일정을 바꾸며 선행 작업을 화살표로 잇는 화면',
    useCase:
      '프로젝트·공정·이전 같은 일정 관리용입니다. Notion·Jira 타임라인처럼 왼쪽 목록과 오른쪽 막대를 함께 보며, 막대를 끌어 날짜를 바꾸고 상세 패널에서 담당·상태·선행 작업을 고칩니다.',
    designFocus:
      '바로 고치는 타임라인: 막대 끌기·양 끝 늘이기, 키보드(← → / Shift)로 같은 조작, 지연·선행 작업 충돌을 아이콘·경고 화살표·안내로 보여주고, 저장 실패 시 막대를 원래 자리로 돌립니다.',
    screens: [
      { name: '타임라인', description: '묶음 접기·펼치기와 진행률, 일·주·월 보기, 오늘 선, 주말 음영, 선행 작업 화살표, 날짜 미정 작업' },
      { name: '작업 상세 패널', description: '이름·묶음·담당·상태·일정·마일스톤·선행 작업 편집, 지연·충돌 안내, 삭제' },
    ],
    actions: [
      '막대를 끌어 일정 옮기기, 양 끝을 끌어 시작일·종료일 바꾸기 (하루 단위)',
      '선행 작업을 화살표로 잇고, 먼저 시작하면 경고 색 화살표와 안내',
      '작업 이름·번호 검색, 담당자·상태(지연 포함) 필터, 일·주·월 보기와 ‘오늘’',
      '날짜 미정 작업은 타임라인의 그 줄을 눌러 바로 일정 정하기',
      '선행 작업이 돌고 도는 관계(순환)·잘못된 기간은 저장 전에 막음',
    ],
    folder: 'src/templates/schedule',
    example: {
      path: manifest.schedule.example,
      code: scheduleExample,
      title: '작업 목록 + 타임라인 + 상세 편집',
      note: '작업 저장·수정·삭제는 createTask · updateTask · removeTask 순수 함수로 끝납니다. 서버를 쓴다면 세 콜백에서 API를 호출하고 Promise를 돌려주세요.',
    },
    files: manifest.schedule.files,
    packages: manifest.schedule.packages,
    components: [
      {
        name: 'SchedulePage',
        file: 'SchedulePage.tsx',
        props: [
          { name: 'tasks', type: 'ScheduleTask[]', description: '작업 전체.' },
          { name: 'selectedTaskId / onSelectTask', type: 'string | null / (id | null) => void', description: '상세 패널에 열린 작업. 주소(URL)와 연결하려면 바깥에서 관리한다.' },
          { name: 'onCreateTask', type: '(draft) => string | void | Promise<…>', description: '새 작업 저장. 만든 작업의 id를 돌려주면 그 작업을 연다.' },
          {
            name: 'onUpdateTask',
            type: '(id, changes) => void | Promise<void>',
            description: '수정과 끌어서 날짜 바꾸기. 서버 저장 지점. 예외가 나면 메시지를 보여주고 막대를 되돌린다.',
          },
          { name: 'onDeleteTask', type: '(id) => void | Promise<void>', description: '삭제. 없으면 삭제 버튼을 숨긴다.' },
          { name: 'groups / assignees', type: 'string[]', description: '묶음 순서와 담당자 선택지. 없으면 작업에서 모은다.' },
          { name: 'today', type: 'string', description: "기준일 'YYYY-MM-DD' (오늘 선·지연 판정). 기본값 오늘." },
          ...loadProps,
          { name: 'initialView / onViewChange', type: 'ScheduleView', description: '검색·담당자·상태 필터와 보기 단위를 바깥에 보관할 때.' },
        ],
      },
    ],
    rules: [
      { name: 'validateTaskDraft(draft, { tasks, id })', description: '이름·묶음·기간 검증, 자기 자신·없는 작업·순환 선행 작업을 막는다.' },
      { name: 'findDependencyConflicts(tasks)', description: '선행 작업이 끝나기 전에 시작하는 작업 목록 (끝나야 시작 관계).' },
      { name: 'shiftDates / resizeDates', description: '기간째 옮기기와 한쪽 끝 바꾸기 (최소 1일, 마일스톤은 위치만).' },
      { name: 'createTask / updateTask / removeTask / nextTaskId', description: '저장할 작업 만들기, 바꾸기, 지우기(다른 작업의 선행 작업에서도 뺀다), 번호 T-NNN.' },
      { name: 'timelineRange / timelineScale', description: '작업과 오늘을 담는 표시 범위와 일·주·월 눈금.' },
    ],
    customize: [
      'schedule.css — 막대 색(상태별), 목록 폭(--gnt-list), 행 높이(--gnt-row, GanttChart의 ROW_HEIGHT와 함께)',
      'timeline.ts — 보기 단위별 하루 폭(zoomOptions), 앞뒤 여유',
      'schedule.ts — 상태 이름(taskStatusMeta), 선행 작업 규칙(끝나야 시작), 검증',
      'ui-kit/locale.ts, ui-kit/tokens.css — 형식·문구·디자인 토큰',
    ],
    caution: '데모 일정은 오늘 날짜를 기준으로 만든 목업이며, 지연 1개·선행 작업 충돌 1개·날짜 미정 2개를 일부러 넣었습니다.',
  },
  {
    id: 'kanban',
    name: '칸반 보드',
    icon: 'kanban',
    summary: '할 일 · 진행 중 · 검토 중 · 완료 열에 카드를 두고, 끌어서 상태와 순서를 바꾸는 칸반 보드',
    useCase:
      '팀 업무, 요청 처리, 개선 과제처럼 단계를 거쳐 끝나는 일을 관리합니다. Notion·Jira 보드처럼 카드를 끌어 열을 옮기고, 담당자·우선순위별 줄(스윔레인)로 나눠 보며, 카드를 눌러 옆 서랍에서 자세히 고칩니다.',
    designFocus:
      '한눈에 보이는 막힘: 열마다 진행 중 업무 제한(WIP)과 초과 경고, 기한 지남·오늘까지·임박을 아이콘과 문구로 표시합니다. 끌기는 마우스·터치(길게 누르기)·키보드(Space로 들고 방향키) 모두 되고, 저장에 실패하면 카드를 원래 자리로 돌립니다.',
    screens: [
      { name: '보드', description: '상태별 열(접기·펼치기, 카드 수, WIP 한도, 열 추가·이름 바꾸기·삭제·순서 바꾸기), 담당자·우선순위별 줄, 열 아래 빠른 추가' },
      { name: '카드 상세 서랍', description: '제목·상태·우선순위·담당자·검수자·시작일·기한·꼬리표(새로 만들기)·설명 편집, 기한 지남 안내, 삭제' },
    ],
    actions: [
      '카드를 끌어 다른 열·자리로 옮기기 (터치는 길게 누른 뒤 끌기, 보드 가장자리에서 자동 스크롤)',
      '키보드: 카드에서 Space로 들고 ↑↓ 자리, ←→ 열을 바꾼 뒤 Space로 놓기, Esc 취소',
      '줄로 나눠 볼 때 다른 줄에 놓으면 담당자·우선순위도 함께 바뀜',
      '제목·번호·꼬리표 검색, 담당자 얼굴로 거르기, 꼬리표 필터',
      '열 아래 ‘카드 추가’에 제목만 적고 Enter로 연달아 추가',
      '열 머리 오른쪽 끝의 + 로 열 추가 (완료 열 앞에 들어감), 카드 상세에서 새 꼬리표 만들기',
      '열 머리의 연필 버튼으로 이름 바꾸기·삭제 (카드가 있으면 옮길 열을 고른 뒤 삭제)',
      '열 머리를 끌어 열 순서 바꾸기 (터치는 길게 누른 뒤, 키보드는 손잡이에서 Space와 ←→)',
    ],
    folder: 'src/templates/kanban',
    example: {
      path: manifest.kanban.example,
      code: kanbanExample,
      title: '보드 + 끌어서 옮기기 + 상세 편집',
      note: '카드 추가·수정·옮기기·삭제는 addCard · updateCard · moveCard · removeCard 순수 함수로 끝납니다. 서버를 쓴다면 네 콜백에서 API를 호출하고 Promise를 돌려주세요.',
    },
    files: manifest.kanban.files,
    packages: manifest.kanban.packages,
    components: [
      {
        name: 'KanbanPage',
        file: 'KanbanPage.tsx',
        props: [
          { name: 'cards', type: 'KanbanCard[]', description: '카드 전체.' },
          { name: 'columns', type: 'BoardColumn[]', description: '열(상태) 목록과 WIP 한도. 기본값: 할 일 · 진행 중(4) · 검토 중(3) · 완료.' },
          { name: 'selectedCardId / onSelectCard', type: 'string | null / (id | null) => void', description: '상세 서랍에 열린 카드. 주소(URL)와 연결하려면 바깥에서 관리한다.' },
          { name: 'onCreateCard', type: '(draft) => string | void | Promise<…>', description: '새 카드 저장 (서랍과 빠른 추가).' },
          { name: 'onUpdateCard', type: '(id, changes) => void | Promise<void>', description: '카드 내용 수정.' },
          {
            name: 'onMoveCard',
            type: '(id, { status, beforeId, patch? }) => void | Promise<void>',
            description: '끌어서 옮기기. beforeId 카드 앞(null이면 열 끝)에 넣는다. 예외가 나면 메시지를 보여주고 카드를 되돌린다.',
          },
          { name: 'onDeleteCard', type: '(id) => void | Promise<void>', description: '삭제. 없으면 삭제 버튼을 숨긴다.' },
          { name: 'onCreateColumn', type: '(title) => void | Promise<void>', description: '열 추가. 새 열을 넣은 columns를 다시 넘긴다(addColumn). 없으면 + 버튼을 숨긴다.' },
          { name: 'onRenameColumn / onDeleteColumn', type: '(id, title) / (id, moveTo | null) => void | Promise<void>', description: '열 이름 바꾸기와 삭제(renameColumn · removeColumn). 지우는 열의 카드는 moveTo 열 맨 끝으로 옮긴다. 없으면 각각 숨긴다.' },
          { name: 'onMoveColumn', type: '(id, index) => void | Promise<void>', description: '열 순서 바꾸기(moveColumn). index는 옮긴 뒤 자리(0이 맨 왼쪽). 실패하면 원래 순서로 돌아간다. 없으면 옮길 수 없다.' },
          { name: 'labels / assignees', type: 'string[]', description: '꼬리표 순서(색 순서)와 담당자·검수자 선택지. 카드에만 있는 꼬리표는 뒤에 붙는다.' },
          { name: 'today', type: 'string', description: "기준일 'YYYY-MM-DD' (기한 판정). 기본값 오늘." },
          ...loadProps,
          { name: 'initialView / onViewChange', type: 'BoardView', description: '검색·담당자·꼬리표 필터와 줄 나누기를 바깥에 보관할 때.' },
        ],
      },
    ],
    rules: [
      { name: 'moveCard(cards, id, { status, beforeId, patch })', description: '카드를 옮기고 그 열과 원래 열의 순서를 0부터 다시 매긴다. patch로 담당자·우선순위도 바꾼다.' },
      { name: 'addCard / updateCard / removeCard / nextCardId', description: '새 카드는 열 맨 끝, 상태를 바꾸면 새 열 맨 끝으로. 번호는 OPS-NNN.' },
      { name: 'validateCardDraft(draft, columns)', description: '제목(1~100자)·없는 열·20자 넘는 꼬리표·잘못된 날짜·시작일보다 이른 기한·담당자와 같은 검수자를 막는다.' },
      { name: 'addColumn / renameColumn / moveColumn / removeColumn', description: '새 열은 완료 열 앞에 col-N id로. 빈 이름·20자 초과·같은 이름은 막고, 지우는 열의 카드는 고른 열 맨 끝으로 옮긴다. 열이 하나뿐이면 지울 수 없다.' },
      { name: 'wipState(count, limit) / dueState(card, today, columns)', description: '열의 WIP 상태(여유·도달·초과)와 카드의 기한 상태(지남·오늘·임박). 완료 열은 기한을 따지지 않는다.' },
      { name: 'boardLanes / matchesCard', description: '담당자·우선순위별 줄과 검색·필터 조건.' },
    ],
    customize: [
      'board.ts — 열 이름과 WIP 한도(defaultColumns), 우선순위 이름·아이콘(priorityMeta), 카드 번호 앞글자',
      'kanban.css 맨 위 — 꼬리표·얼굴 색(--kb-hue-1~6), 열 폭(--kb-col-min), 열 바탕색',
      'KanbanBoard.tsx — 끌기 시작 거리, 터치 길게 누르기 시간, 자동 스크롤 폭',
      'ui-kit/locale.ts, ui-kit/tokens.css — 형식·문구·디자인 토큰',
    ],
    caution: '데모 보드는 오늘 날짜를 기준으로 만든 목업입니다. 기한 지남 1장, 오늘까지 1장을 넣었고, 진행 중·검토 중 열은 WIP 한도에 꽉 차 있어 카드를 하나 더 넣으면 초과 경고가 보입니다.',
  },
]

export function getTemplate(id: TemplateId): TemplateInfo {
  return templates.find((t) => t.id === id) as TemplateInfo
}
