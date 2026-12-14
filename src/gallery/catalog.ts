/**
 * 갤러리에 보여줄 템플릿 소개와 '코드 가져가기' 안내.
 * - 가져갈 파일 목록은 template-files.json에서 읽는다. 이 목록은 테스트(tests/architecture.test.ts)가
 *   예제 파일의 실제 import와 같은지 검사하고, scripts/verify-standalone.mjs가 빈 프로젝트에 복사해 빌드해 본다.
 * - 최소 사용 예제는 examples/ 의 실제 파일을 그대로 보여준다.
 */
import inventoryExample from '../../examples/inventory/App.tsx?raw'
import ordersExample from '../../examples/orders-list/App.tsx?raw'
import purchasesExample from '../../examples/purchases/App.tsx?raw'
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
]

export function getTemplate(id: TemplateId): TemplateInfo {
  return templates.find((t) => t.id === id) as TemplateInfo
}
