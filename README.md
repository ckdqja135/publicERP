# 모두의 ERP

**직접 써보고, 필요한 화면만 가져가는 React ERP 템플릿.**

주문 관리, 상품·재고, 구매 요청·승인. 회사마다 비슷하게 다시 만드는 업무 화면 세 가지를
브라우저에서 바로 써 보고, 마음에 드는 화면의 파일만 내 React 프로젝트로 복사해 쓰는 템플릿 모음입니다.

![템플릿 갤러리](docs/images/gallery.png)

> [MIT 라이선스](LICENSE)로 상업용 프로젝트를 포함해 자유롭게 쓰고 고치고 배포할 수 있습니다.

## 목차

- [특징](#특징)
- [화면 미리보기](#화면-미리보기)
- [빠른 시작](#빠른-시작)
- [데모 둘러보기](#데모-둘러보기)
- [템플릿 가져가기](#템플릿-가져가기)
  - [주문 목록만 다른 React 앱에서 쓰기](#주문-목록만-다른-react-앱에서-쓰기)
  - [주문 상세까지 쓰기](#주문-상세까지-쓰기)
  - [상품·재고 템플릿](#상품재고-템플릿)
  - [구매 요청·승인 템플릿](#구매-요청승인-템플릿)
- [데이터 모양](#데이터-모양)
- [업무 규칙](#업무-규칙)
- [실제 API에 연결하려면](#실제-api에-연결하려면)
- [바꾸기 쉬운 곳](#바꾸기-쉬운-곳)
- [프로젝트 구조와 의존 규칙](#프로젝트-구조와-의존-규칙)
- [접근성, 화면 크기, 지원 환경](#접근성-화면-크기-지원-환경)
- [개발에 참여하기](#개발에-참여하기)
- [의존성과 용도](#의존성과-용도)
- [자주 묻는 질문](#자주-묻는-질문)
- [범위 밖](#범위-밖)
- [아직 정하지 않은 것](#아직-정하지-않은-것)
- [라이선스](#라이선스)

## 특징

- **설치 없이 체험**: 백엔드·DB·로그인·외부 연동이 없습니다. 저장소 안의 목업 데이터로 동작하고, 네트워크 없이도 모든 기능이 작동합니다.
- **필요한 화면만 복사**: npm 패키지가 아닙니다. 화면 하나에 필요한 파일 목록을 정확히 알려 주고, 그 목록만으로 따로 빌드되는지 자동으로 검사합니다.
- **런타임 의존성은 React뿐**: 라우터, 상태 관리, UI 라이브러리, 날짜 라이브러리, 아이콘 패키지를 쓰지 않습니다.
- **데이터 연결부 분리**: 화면은 데이터를 props로 받고 변경을 콜백으로 알립니다. 목업·localStorage·API 중 무엇이든 바깥에서 연결합니다.
- **업무 규칙은 순수 함수**: 주문 상태 변경, 입출고 검증, 결재 흐름을 화면과 분리된 함수로 제공해 서버에서도 같은 규칙을 쓸 수 있습니다.
- **한국어 업무 UI**: 날짜·통화·공통 문구를 한 파일에서 바꿀 수 있고, 색·간격 같은 디자인 값은 CSS 변수로 모여 있습니다.
- **키보드·스크린리더 고려**: 상태를 색만으로 구분하지 않고, 대화상자·필터·표 정렬을 키보드로 쓸 수 있습니다.

## 화면 미리보기

| 주문 관리 — 상태별로 빨리 훑는 목록 | 상품·재고 — 숫자와 경고 중심 |
| --- | --- |
| ![주문 목록](docs/images/orders.png) | ![재고 목록과 품목 패널](docs/images/inventory.png) |
| **구매 요청·승인 — 결재와 처리 이력** | **코드 가져가기 — 복사할 파일과 사용법** |
| ![구매 요청 상세](docs/images/purchase-detail.png) | ![코드 가져가기 안내](docs/images/code-guide.png) |

## 빠른 시작

### 요구 사항

- **Node.js** (사용할 버전은 저장소의 `.nvmrc`에 적혀 있습니다)
- Node.js에 포함된 npm

[nvm](https://github.com/nvm-sh/nvm)을 쓴다면 저장소 폴더에서 다음처럼 맞출 수 있습니다.

```bash
nvm install   # .nvmrc의 버전 설치 (이미 있으면 생략)
nvm use
```

### 실행

```bash
git clone <저장소 주소>
cd <저장소 폴더>
npm install
npm run dev
```

터미널에 나온 주소(기본 `http://localhost:5173/`)로 접속하면 템플릿 갤러리가 열립니다.

### 명령어

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run build` | 타입 검사 후 `dist/`에 정적 파일 생성 |
| `npm run preview` | 빌드 결과를 로컬에서 확인 |
| `npm run typecheck` | 타입 검사만 |
| `npm run lint` | 린트(oxlint)만 |
| `npm test` | 테스트(vitest)만 |
| `npm run verify:standalone` | 각 템플릿을 갤러리 없이 따로 빌드·렌더링해 보는 검증 |
| `npm run check` | 위 검사를 모두 차례로 실행 (변경을 올리기 전에 실행) |

### 정적 호스팅

`npm run build` 결과(`dist/`)는 서버 없이 어떤 정적 호스팅에 올려도 동작합니다.
파일 경로를 상대 경로로 빌드하고(`vite.config.ts`의 `base: './'`), 화면 주소는 `#/...`(해시) 방식이라 하위 경로에 올리거나 새로고침해도 깨지지 않습니다.

## 데모 둘러보기

| 화면 | 주소 | 하는 일 |
| --- | --- | --- |
| 템플릿 갤러리 | `#/` | 상단 메뉴, 다크/라이트 전환, 사용 방법 3단계, 템플릿별 소개(화면 구성 그림, 포함 화면, 주요 동작)와 데모 열기·코드 가져가기·자세히 |
| 템플릿 상세 | `#/templates/:id` · `#/templates/:id/code` | 개요·미리보기 / 가져갈 파일·의존성·스타일·최소 예제·props 안내 |
| 대시보드 | `#/demo` | 상태별 주문 수, 안전재고 미만 품목, 승인 대기 요청(숫자를 누르면 그 조건으로 걸러진 목록이 열림), 최근 14일 매출 추이, 채널별 주문, 최근 입출고, 부서별 구매 예산, 최근 활동 |
| 주문 목록·상세 | `#/demo/orders` · `#/demo/orders/:id` | 검색·상태·기간 필터, 정렬, 페이지 / 단계별 상태 변경(허용되지 않는 변경은 이유와 함께 막음), 상태 이력 |
| 상품·재고 | `#/demo/inventory` · `#/demo/inventory/:sku` | SKU·상품명·위치 검색, 구역·분류 필터, 재고 수준별 건수 / 입고·출고 등록과 이력 |
| 구매 요청·승인 | `#/demo/purchases` · `/new` · `/:id` · `/:id/edit` | 목록 / 등록·수정 폼 / 승인 요청 → 승인 또는 반려 → 다시 작성, 처리 이력 |

`:id`는 `orders`, `inventory`, `purchases` 중 하나입니다.

### 데모 데이터

- 처음 열 때 **오늘 날짜를 기준으로** 목업 데이터를 만듭니다. 주문 137건, 재고 품목 30개, 구매 요청 12건입니다. 이름·회사·주소는 모두 지어낸 값입니다.
- 무언가를 바꾸면 브라우저 localStorage(`modu-erp:demo-data:v1`)에 저장되고 새로고침해도 유지됩니다. 서버로는 아무것도 보내지 않습니다.
- 갤러리 첫 화면에서 고른 다크/라이트 테마는 `modu-erp:gallery-theme`에 따로 저장됩니다. 고른 적이 없으면 운영체제의 다크 모드 설정을 따릅니다. 테마는 갤러리 첫 화면과 모든 데모 화면(대시보드, 주문, 상품·재고, 구매 요청)에 적용되고, 템플릿 상세(코드 가져가기) 화면은 라이트로 보입니다.
- 대시보드의 매출 추이·채널별 주문·최근 입출고·최근 활동은 데모 데이터에서 바로 계산합니다. 부서별 구매 예산의 예산 금액만 데모용으로 정한 값(`src/gallery/dashboardStats.ts`)이고, 집행액은 최근 30일 안에 승인된 구매 요청 금액입니다.
- 바꾼 내용은 관련 화면에 바로 반영됩니다. 예를 들어 주문 상태를 바꾸면 목록의 상태별 건수, 대시보드 숫자, 상단 메뉴 배지가 함께 바뀝니다.
- 상단의 **데모 데이터 초기화**를 누르면 저장된 데이터를 지우고 처음 목업 상태로 돌아갑니다.
- 브라우저 저장소에 쓸 수 없으면 경고가 나오고, 바꾼 내용은 화면에만 반영되어 새로고침하면 사라집니다.
- 승인·반려는 **시뮬레이션**입니다. 권한 확인 없이 누구나 처리할 수 있고, 승인해도 발주가 만들어지지 않습니다.

### 응답 시뮬레이션

상단의 **응답 시뮬레이션**에서 서버 응답에 따라 달라지는 화면 상태를 직접 볼 수 있습니다. 기본값은 정상 응답이고, 선택은 저장되지 않습니다.

| 선택 | 보이는 것 |
| --- | --- |
| 정상 응답 | 평소 화면 |
| 불러오는 중 | 로딩 상태 |
| 불러오기 오류 | 오류 안내와 다시 시도 버튼 |
| 데이터 없음 | 처음 쓰는 사용자가 보는 빈 상태 |
| 저장 실패 | 상태 변경·입출고·저장이 실패했을 때의 오류 안내 (데이터는 바뀌지 않음) |

검색 결과가 없을 때는 데이터가 아예 없는 경우와 구분해 "조건에 맞는 결과가 없습니다"와 필터 초기화 버튼을 보여 줍니다.

## 템플릿 가져가기

### 공통 원칙

- 필요한 파일을 내 프로젝트의 `src/erp/` 아래로 **폴더 구조 그대로** 복사합니다. `ui-kit`과 `templates`가 형제 폴더로 유지되면 위치는 어디든 됩니다.
- 런타임 패키지는 `react`, `react-dom`만 필요합니다.
- CSS 파일을 import하므로 Vite 같은 번들러가 필요합니다.
- 공통 스타일은 앱에서 한 번만 `import './erp/ui-kit/ui-kit.css'`를 하면 됩니다. `ui-kit.css`가 디자인 토큰(`tokens.css`)을 함께 불러옵니다. 재고·구매 요청 화면은 템플릿 CSS(`inventory.css`, `purchases.css`)도 import합니다.
- 모든 CSS 클래스와 변수에 접두어(`erp-`, `ord-`, `inv-`, `pur-`)가 붙어 있어 기존 스타일과 섞이지 않습니다. `body` 같은 전역 요소에는 스타일을 걸지 않고(`tokens.css`는 `:root`에 `--erp-*` 변수만 정의), 페이지 배경색은 내 앱이 정합니다.
- 각 화면에 필요한 파일 목록은 예제 파일의 import를 끝까지 따라가 만든 것이고, `npm run verify:standalone`이 목록이 실제 import와 같은지, 그 파일만으로 빌드·렌더링되는지 확인합니다.
- 갤러리 화면의 **코드 가져가기** 탭에도 같은 목록과 props 설명이 있습니다.
- MIT 라이선스 조건에 따라 복사한 코드에 저작권 고지를 남겨 주세요. 이 저장소의 `LICENSE` 파일을 `src/erp/LICENSE`로 함께 복사하면 됩니다.

확인한 환경은 이 저장소의 `package.json`에 적힌 React, TypeScript(`strict`, create-vite 기본 설정과 같은 옵션), Vite 버전입니다.
그보다 낮은 React 버전과 다른 번들러는 확인하지 않았습니다.

### 주문 목록만 다른 React 앱에서 쓰기

React 프로젝트(예: `npm create vite@latest my-app -- --template react-ts`)에 주문 목록 화면 하나만 붙이는 방법입니다.

#### 1. 파일 복사

아래 15개 파일을 복사합니다.

<!-- files:orders -->
| 이 저장소 | 내 프로젝트 |
| --- | --- |
| `src/templates/orders/OrderListPage.tsx` | `src/erp/templates/orders/OrderListPage.tsx` |
| `src/templates/orders/query.ts` | `src/erp/templates/orders/query.ts` |
| `src/templates/orders/status.ts` | `src/erp/templates/orders/status.ts` |
| `src/templates/orders/types.ts` | `src/erp/templates/orders/types.ts` |
| `src/ui-kit/Button.tsx` | `src/erp/ui-kit/Button.tsx` |
| `src/ui-kit/DataTable.tsx` | `src/erp/ui-kit/DataTable.tsx` |
| `src/ui-kit/Icon.tsx` | `src/erp/ui-kit/Icon.tsx` |
| `src/ui-kit/PageHeader.tsx` | `src/erp/ui-kit/PageHeader.tsx` |
| `src/ui-kit/Pagination.tsx` | `src/erp/ui-kit/Pagination.tsx` |
| `src/ui-kit/StateView.tsx` | `src/erp/ui-kit/StateView.tsx` |
| `src/ui-kit/StatusBadge.tsx` | `src/erp/ui-kit/StatusBadge.tsx` |
| `src/ui-kit/Toolbar.tsx` | `src/erp/ui-kit/Toolbar.tsx` |
| `src/ui-kit/locale.ts` | `src/erp/ui-kit/locale.ts` |
| `src/ui-kit/tokens.css` | `src/erp/ui-kit/tokens.css` |
| `src/ui-kit/ui-kit.css` | `src/erp/ui-kit/ui-kit.css` |
<!-- /files:orders -->

#### 2. 스타일

`App.tsx`(또는 `main.tsx`)에서 `import './erp/ui-kit/ui-kit.css'`를 한 번 합니다. 주문 목록은 별도의 템플릿 CSS가 필요 없습니다.

#### 3. 내 데이터를 `Order` 모양으로 바꿔 넘기기

`examples/orders-list/App.tsx`의 내용입니다. 내 프로젝트의 `src/App.tsx`에 두면 그대로 동작합니다.

```tsx
// 주문 목록만 내 React 앱에서 쓰는 최소 예제.
// 파일 위치: 내 프로젝트의 src/App.tsx, 가져온 코드는 src/erp/ 아래에 둔다.
import './erp/ui-kit/ui-kit.css'
import { OrderListPage } from './erp/templates/orders/OrderListPage'
import type { Order, OrderStatus } from './erp/templates/orders/types'

// 1) 내 시스템의 주문 데이터 (예: API 응답). 필드 이름과 상태 코드는 시스템마다 다르다.
interface MyOrderRow {
  orderNo: string
  createdAt: string
  buyer: string
  salesChannel: string
  productName: string
  qty: number
  price: number
  state: 'WAIT' | 'PAID' | 'SHIP' | 'DONE' | 'CANCEL'
}

const myRows: MyOrderRow[] = [
  { orderNo: 'A-1003', createdAt: '2026-12-14T10:20:00+09:00', buyer: '김하나', salesChannel: '자사몰', productName: '무선 마우스', qty: 2, price: 19800, state: 'PAID' },
  { orderNo: 'A-1002', createdAt: '2026-12-13T15:05:00+09:00', buyer: '이두리', salesChannel: '오픈마켓', productName: 'USB 키보드', qty: 1, price: 24500, state: 'SHIP' },
  { orderNo: 'A-1001', createdAt: '2026-12-12T09:40:00+09:00', buyer: '박세나', salesChannel: '자사몰', productName: 'A4 복사용지', qty: 3, price: 24900, state: 'DONE' },
]

// 2) 내 데이터를 템플릿의 Order 모양으로 바꾼다.
const statusMap: Record<MyOrderRow['state'], OrderStatus> = {
  WAIT: 'pending',
  PAID: 'paid',
  SHIP: 'shipped',
  DONE: 'delivered',
  CANCEL: 'cancelled',
}

function toOrder(row: MyOrderRow): Order {
  return {
    id: row.orderNo,
    orderedAt: row.createdAt,
    customerName: row.buyer,
    channel: row.salesChannel,
    items: [{ name: row.productName, quantity: row.qty, unitPrice: row.price }],
    totalAmount: row.qty * row.price,
    status: statusMap[row.state],
  }
}

// 3) 변환한 데이터를 넘긴다. 검색·상태 필터·기간·정렬·페이지는 화면이 처리한다.
export default function App() {
  return (
    <OrderListPage
      orders={myRows.map(toOrder)}
      onOpenOrder={(orderId) => {
        // 내 앱의 라우터로 상세 화면을 연다. 예: navigate(`/orders/${orderId}`)
        console.log('주문 열기', orderId)
      }}
    />
  )
}
```

- 필수 필드는 `id`, `orderedAt`(ISO 8601), `customerName`, `channel`, `items`, `totalAmount`, `status`입니다. 전체 모양은 [데이터 모양](#데이터-모양)을 보세요.
- 상태 코드가 다르면 위 예제의 `statusMap`처럼 6가지 상태로 맞춥니다. 상태 이름·색·허용 변경 규칙은 `status.ts`에서 바꿉니다.
- 검색·필터·정렬·페이지 나누기는 화면이 브라우저에서 합니다. 주문이 아주 많아 서버에서 나눠야 한다면 `query.ts`의 `queryOrders`가 하는 일을 서버 API로 옮기는 것부터 시작하세요.

#### `OrderListPage` props

| prop | 타입 | 설명 |
| --- | --- | --- |
| `orders` | `Order[]` | 보여줄 주문 전체 |
| `onOpenOrder` | `(orderId: string) => void` | 주문번호를 눌렀을 때. 내 앱의 라우터 이동 등을 여기서 |
| `loading` | `boolean` | 불러오는 중이면 로딩 상태를 보여 줌 |
| `error` | `string \| null` | 불러오기 실패 메시지. 있으면 오류 상태와 다시 시도 버튼 |
| `onRetry` | `() => void` | 다시 시도 버튼을 눌렀을 때 |
| `initialQuery` | `Partial<OrderListQuery>` | 처음 열 때의 검색·필터·정렬·페이지 조건 |
| `onQueryChange` | `(query: OrderListQuery) => void` | 조건이 바뀔 때마다. 상세에서 돌아왔을 때 조건을 유지하려면 저장해 두었다가 `initialQuery`로 다시 넘김 |
| `title` | `string` | 화면 제목 (기본값 '주문 관리') |

#### 독립 실행 검증

이 예제가 갤러리 없이 실제로 동작하는지는 `npm run verify:standalone`이 확인합니다.
위 15개 파일과 예제만 임시 폴더(`.tmp/standalone/`)에 복사한 뒤 타입 검사, Vite 빌드, 서버 렌더링을 차례로 해 보고, 예제 데이터(주문번호, 고객명, 상태 이름, 금액)가 화면에 나오는지 봅니다.
이 README의 예제 코드와 파일 목록이 실제 파일과 다르면 검증이 실패합니다.

### 주문 상세까지 쓰기

`OrderDetailPage`까지 쓰려면 `src/templates/orders` 폴더(`*.test.ts` 제외)와 `src/ui-kit` 폴더를 통째로 복사하고, `ui-kit.css`와 함께 `templates/orders/orders.css`도 import하세요.

| prop | 타입 | 설명 |
| --- | --- | --- |
| `order` | `Order \| undefined` | 없으면 '찾을 수 없음' 상태를 보여 줌 |
| `onBack` | `() => void` | '목록으로'를 눌렀을 때 |
| `onChangeStatus` | `(orderId, nextStatus, note) => void \| Promise<void>` | 상태 변경. 화면은 허용된 변경만 호출함 |
| `loading`, `error`, `onRetry` | | 목록과 같음 |

`onChangeStatus`가 Promise를 돌려주면 끝날 때까지 버튼이 잠기고, 예외를 던지면 그 메시지가 오류로 나옵니다.
목록과 상세를 함께 연결한 실제 예는 이 저장소의 `src/gallery/App.tsx`에 있습니다.

### 상품·재고 템플릿

재고 목록과 오른쪽 품목 패널(현재 수량·안전재고·부족분, 입고·출고 등록, 이력)로 된 화면입니다. 폭 720px 이하에서는 목록이 카드로 바뀌고, 품목 패널은 화면 아래에서 올라오는 시트로 열립니다.

- 예제: `examples/inventory/App.tsx` (상태를 `useState`로 들고 `applyStockMovement`로 입출고를 반영)
- 스타일: `ui-kit.css` + `templates/inventory/inventory.css`

<details>
<summary>복사할 파일 21개</summary>

<!-- files:inventory -->
```text
src/erp/templates/inventory/InventoryPage.tsx
src/erp/templates/inventory/StockItemPanel.tsx
src/erp/templates/inventory/StockMeter.tsx
src/erp/templates/inventory/inventory.css
src/erp/templates/inventory/query.ts
src/erp/templates/inventory/stock.ts
src/erp/templates/inventory/types.ts
src/erp/ui-kit/Button.tsx
src/erp/ui-kit/DataTable.tsx
src/erp/ui-kit/Field.tsx
src/erp/ui-kit/Icon.tsx
src/erp/ui-kit/Metric.tsx
src/erp/ui-kit/Notice.tsx
src/erp/ui-kit/PageHeader.tsx
src/erp/ui-kit/Pagination.tsx
src/erp/ui-kit/StateView.tsx
src/erp/ui-kit/StatusBadge.tsx
src/erp/ui-kit/Toolbar.tsx
src/erp/ui-kit/locale.ts
src/erp/ui-kit/tokens.css
src/erp/ui-kit/ui-kit.css
```
<!-- /files:inventory -->

</details>

| prop | 타입 | 설명 |
| --- | --- | --- |
| `items` | `StockItem[]` | 재고 품목 전체 |
| `movements` | `StockMovement[]` | 입출고 이력 (최신순). 선택한 품목의 이력을 패널에 보여 줌 |
| `selectedSku` | `string \| null` | 패널에 열린 품목. 주소(URL)와 연결하려면 바깥에서 관리 |
| `onSelectSku` | `(sku: string \| null) => void` | SKU를 누르거나 패널을 닫을 때 |
| `onRegisterMovement` | `(input: MovementInput) => void \| Promise<void>` | 입고·출고 등록. 검증을 통과한 값만 호출됨 |
| `loading`, `error`, `onRetry` | | 불러오기 상태 |
| `initialQuery`, `onQueryChange` | `StockListQuery` | 검색·필터·정렬 조건을 바깥에 보관할 때 |
| `title` | `string` | 화면 제목 (기본값 '상품·재고') |

### 구매 요청·승인 템플릿

목록, 등록·수정 폼, 상세(결재 진행 단계, 승인·반려, 처리 이력) 세 화면입니다. 목록은 처리 중(작성 중·승인 대기)인 요청의 필요일이 7일 안으로 다가오면 'D-3'·'오늘까지'·'2일 지남'을 함께 보여주고(`getNeededByAlert`), 폭 720px 이하에서는 카드로 바뀝니다.

- 예제: `examples/purchases/App.tsx` (라우터 없이 상태로 목록 → 폼 → 상세를 전환)
- 스타일: `ui-kit.css` + `templates/purchases/purchases.css`

<details>
<summary>복사할 파일 23개</summary>

<!-- files:purchases -->
```text
src/erp/templates/purchases/PurchaseDetailPage.tsx
src/erp/templates/purchases/PurchaseFormPage.tsx
src/erp/templates/purchases/PurchaseListPage.tsx
src/erp/templates/purchases/purchases.css
src/erp/templates/purchases/query.ts
src/erp/templates/purchases/types.ts
src/erp/templates/purchases/workflow.ts
src/erp/ui-kit/Button.tsx
src/erp/ui-kit/DataTable.tsx
src/erp/ui-kit/Dialog.tsx
src/erp/ui-kit/Field.tsx
src/erp/ui-kit/Icon.tsx
src/erp/ui-kit/Notice.tsx
src/erp/ui-kit/PageHeader.tsx
src/erp/ui-kit/Pagination.tsx
src/erp/ui-kit/Panel.tsx
src/erp/ui-kit/StateView.tsx
src/erp/ui-kit/StatusBadge.tsx
src/erp/ui-kit/Timeline.tsx
src/erp/ui-kit/Toolbar.tsx
src/erp/ui-kit/locale.ts
src/erp/ui-kit/tokens.css
src/erp/ui-kit/ui-kit.css
```
<!-- /files:purchases -->

</details>

| 화면 | 주요 props |
| --- | --- |
| `PurchaseListPage` | `requests`, `onOpenRequest(id)`, `onCreate()`(없으면 등록 버튼을 숨김), `initialQuery`·`onQueryChange` |
| `PurchaseFormPage` | `mode`(`'create'` \| `'edit'`), `request`(수정할 요청), `defaultRequester`, `onCancel()`, `onSubmit(draft, intent)` — `intent`는 `'save'`(작성 중으로 저장) 또는 `'submit'`(저장하고 승인 요청) |
| `PurchaseDetailPage` | `request`, `onBack()`, `onEdit(id)`, `onAction(id, action)`, `canApprove`(기본값 `true`), `approvalNote` |

세 화면 모두 `loading`, `error`, `onRetry`를 받습니다. `canApprove`는 승인·반려 버튼을 보여줄지만 정하며, 실제 결재 권한은 서버에서 확인해야 합니다.

## 데이터 모양

타입 정의는 각 템플릿의 `types.ts`에 있습니다. 시각은 모두 ISO 8601 문자열입니다(예: `'2026-12-14T09:30:00+09:00'`).

### 주문 `Order` (`templates/orders/types.ts`)

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `id` | `string` | 주문번호 |
| `orderedAt` | `string` | 주문 시각 |
| `customerName` | `string` | 고객명 |
| `channel` | `string` | 판매 채널 (자유 문구) |
| `items` | `{ sku?, name, quantity, unitPrice }[]` | 주문 상품 |
| `totalAmount` | `number` | 결제 금액 (할인·배송비 반영 후, 원 단위) |
| `status` | `OrderStatus` | `pending` · `paid` · `preparing` · `shipped` · `delivered` · `cancelled` |
| `shippingAddress?` | `string` | 배송지 (상세 화면) |
| `history?` | `{ at, from, to, note? }[]` | 상태 변경 이력 (상세 화면) |

### 재고 `StockItem`, `StockMovement` (`templates/inventory/types.ts`)

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `sku` | `string` | 품목 코드 |
| `name`, `category` | `string` | 상품명, 분류 |
| `location` | `string` | 보관 위치. 첫 `-` 앞부분을 보관 구역으로 봄 (`'A-01-03'` → 구역 A) |
| `unit` | `string` | 수량 단위 (EA, BOX 등) |
| `quantity` | `number` | 현재 수량 |
| `safetyStock` | `number` | 안전재고. 현재 수량이 이보다 적으면 '부족' |
| `updatedAt` | `string` | 마지막 변동 시각 |

입출고 이력 `StockMovement`는 `id`, `sku`, `type`(`'in'` \| `'out'`), `quantity`(항상 양수), `balanceAfter`(변동 직후 수량), `reason`, `memo?`, `at`입니다.
등록 폼이 넘기는 `MovementInput`은 `sku`, `type`, `quantity`, `reason`, `memo?`입니다.

### 구매 요청 `PurchaseRequest` (`templates/purchases/types.ts`)

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `id` | `string` | 요청 번호 |
| `title` | `string` | 요청 제목 |
| `department`, `requester` | `string` | 요청 부서, 요청자 |
| `neededBy` | `string` | 필요일 `'YYYY-MM-DD'` |
| `vendor?` | `string` | 희망 공급처 |
| `reason` | `string` | 구매 사유 |
| `lines` | `{ id, name, spec?, quantity, unitPrice }[]` | 품목 |
| `status` | `PurchaseStatus` | `draft` · `submitted` · `approved` · `rejected` |
| `createdAt`, `updatedAt` | `string` | 작성·최근 처리 시각 |
| `history` | `{ id, type, at, actor, comment? }[]` | 처리 이력 |

폼이 넘기는 `PurchaseDraft`는 위에서 `id`·`status`·시각·이력을 뺀 입력값이고,
상세 화면이 넘기는 `PurchaseAction`은 `{ type: 'submit' }`, `{ type: 'approve', comment? }`, `{ type: 'reject', comment }`, `{ type: 'reopen' }` 중 하나입니다.

## 업무 규칙

규칙은 화면과 분리된 순수 함수로 각 템플릿 폴더에 있습니다. 화면이 이 함수로 미리 막고, 데모 저장소도 같은 함수로 계산합니다.

### 주문 상태 (`templates/orders/status.ts`)

**결제 대기 → 결제 완료 → 상품 준비 → 배송 중 → 배송 완료**, 그리고 배송 시작 전(결제 대기·결제 완료·상품 준비)에만 **취소**할 수 있습니다.

- 한 번에 다음 단계로만 넘어갈 수 있습니다. 단계를 건너뛰거나 앞 단계로 되돌릴 수 없습니다.
- 배송 완료·취소된 주문은 더 바꿀 수 없습니다.
- 막힌 변경은 이유를 돌려줍니다. 예: "'결제 완료' 단계를 먼저 거쳐야 합니다."
- 함수: `checkOrderStatusChange(from, to)`, `nextOrderStatuses(from)`, `changeOrderStatus(order, to, { at, note })`

### 재고 입출고 (`templates/inventory/stock.ts`)

- 수량은 1 이상의 정수여야 합니다. 비어 있거나 0 이하, 소수면 등록하지 않습니다.
- 현재 재고보다 많이 출고할 수 없습니다.
- 사유는 필수입니다. 입고: 구매 입고, 반품 입고, 재고 조정(증가) / 출고: 판매 출고, 사내 사용, 불량 폐기, 재고 조정(감소)
- 재고 수준: 수량 0 이하는 **품절**, 안전재고 미만은 **부족**, 그 외 **정상**
- 함수: `validateMovement(item, input)`, `applyStockMovement(item, input, { id, at })`, `getStockLevel(item)`, `countStockLevels(items)`

### 구매 요청 결재 (`templates/purchases/workflow.ts`)

| 현재 상태 | 처리 | 다음 상태 |
| --- | --- | --- |
| 작성 중 | 승인 요청 | 승인 대기 |
| 승인 대기 | 승인 (의견 선택) | 승인 |
| 승인 대기 | 반려 (사유 필수) | 반려 |
| 반려 | 다시 작성 | 작성 중 |

- 수정은 작성 중일 때만 할 수 있습니다.
- 등록 검증: 제목(80자 이내)·부서·요청자·필요일(오늘 이후)·구매 사유 필수, 품목 1개 이상, 품목마다 품명 필수, 수량 1 이상 정수, 단가 0 이상 정수
- 요청 번호는 `PR-YYMM-NNN` 형식입니다(`nextPurchaseId`). 서버가 번호를 정한다면 쓰지 않아도 됩니다.
- 함수: `validatePurchaseDraft(draft, today)`, `checkPurchaseAction(request, action)`, `applyPurchaseAction(request, action, { actor, at })`, `createPurchaseRequest`, `updatePurchaseRequest`

## 실제 API에 연결하려면

템플릿 화면은 데이터를 어디서 가져오는지 모릅니다. 데이터는 props로 받고, 변경은 콜백으로 바깥에 알립니다.

| 화면 | 받는 데이터 | 변경 콜백 |
| --- | --- | --- |
| `OrderListPage` | `orders` | `onOpenOrder(id)` |
| `OrderDetailPage` | `order` | `onChangeStatus(id, nextStatus, note)` |
| `InventoryPage` | `items`, `movements`, `selectedSku` | `onSelectSku(sku)`, `onRegisterMovement(input)` |
| `PurchaseListPage` | `requests` | `onOpenRequest(id)`, `onCreate()` |
| `PurchaseFormPage` | `request`(수정 시) | `onSubmit(draft, 'save' \| 'submit')` |
| `PurchaseDetailPage` | `request` | `onAction(id, action)`, `onEdit(id)` |

- 변경 콜백이 Promise를 돌려주면 끝날 때까지 버튼이 잠기고, 예외를 던지면 그 메시지가 화면에 오류로 나옵니다. API 호출을 그대로 `await`하면 됩니다.
- 화면은 검증을 통과한 값만 콜백으로 보냅니다. 그래도 **화면의 검증은 서버 검증을 대신하지 않습니다.** 위 [업무 규칙](#업무-규칙) 함수를 서버에서도 쓰거나 같은 규칙을 구현하세요.
- 이 저장소의 데모에서는 `src/gallery/demoStore.ts`가 그 바깥 역할(목업 데이터 생성 → 변경 계산 → localStorage 저장)을 합니다. 실제 서비스에서는 이 파일 대신 API 호출로 같은 props를 채우면 됩니다.

개념 예시입니다. `api`, `reloadOrder`는 내 앱의 코드라고 가정합니다.

```tsx
<OrderDetailPage
  order={order}
  loading={isLoading}
  error={loadError}
  onRetry={reloadOrder}
  onBack={() => navigate('/orders')}
  onChangeStatus={async (orderId, nextStatus, note) => {
    await api.patch(`/orders/${orderId}/status`, { status: nextStatus, note }) // 실패하면 예외 → 화면에 오류 표시
    await reloadOrder()
  }}
/>
```

## 바꾸기 쉬운 곳

| 바꾸려는 것 | 위치 |
| --- | --- |
| 날짜·통화·숫자 형식, 시간대 | `src/ui-kit/locale.ts`의 `localeConfig` (기본 `ko-KR`, `KRW`, `Asia/Seoul`) |
| 버튼·빈 상태·페이지 안내 같은 공통 문구 | `src/ui-kit/locale.ts`의 `uiText` |
| 색·글꼴·간격·모서리·상태 색 | `src/ui-kit/tokens.css` (`--erp-*` CSS 변수) |
| 상태 이름·색과 업무 규칙 | 각 템플릿의 `status.ts` / `stock.ts` / `workflow.ts` |
| 입출고 사유, 부서 목록 | `stock.ts`의 `movementReasons`, `workflow.ts`의 `departments` |
| 데모용 목업 데이터 | 각 템플릿의 `mock*.ts` (갤러리 데모 전용이며 가져갈 파일 목록에는 없음) |

글꼴은 `Pretendard`가 설치되어 있으면 쓰고, 없으면 시스템 글꼴을 씁니다. 웹 글꼴 파일은 포함하거나 내려받지 않습니다.

## 프로젝트 구조와 의존 규칙

```text
src/
  ui-kit/          업무와 무관한 공통 컴포넌트
    AppShell.tsx     사이드바·상단 경로·본문 레이아웃
    DataTable.tsx    정렬·고정 열·행 강조가 되는 표 (좁은 화면에서는 카드 목록으로 바꿀 수 있음)
    Field.tsx        라벨·도움말·오류가 연결된 폼 필드
    Dialog.tsx       확인 대화상자 (<dialog> 기반)
    StateView.tsx    로딩·오류·빈 상태·결과 없음
    ...              Button, Icon, Metric, Notice, PageHeader, Pagination, Panel, StatusBadge, Timeline, Toolbar
    tokens.css       디자인 토큰
    ui-kit.css       공통 컴포넌트 스타일
    locale.ts        날짜·통화·숫자 포맷과 공통 문구
  templates/       업무 화면과 규칙. 데이터와 변경 함수는 props로 받는다
    orders/          주문 목록·상세
    inventory/       재고 목록·품목 패널
    purchases/       구매 요청 목록·폼·상세
  gallery/         이 사이트 자체: 해시 라우팅, 데모 데이터 저장, 시뮬레이션, 갤러리·대시보드
examples/          각 템플릿을 갤러리 없이 쓰는 최소 예제 (독립 실행 검증에 쓰임)
scripts/           import 추적, 독립 실행 검증
tests/             의존 방향 검사
docs/images/       README 스크린샷
```

의존 방향은 **gallery → templates → ui-kit** 한 방향입니다.

- `ui-kit`은 `react` 외에는 아무것도 import하지 않고, 업무 용어도 담지 않습니다.
- 각 템플릿은 자기 폴더, `ui-kit`, `react`만 import합니다. 다른 템플릿이나 갤러리를 모릅니다.
- `ui-kit`과 `templates`는 localStorage·sessionStorage·주소(location, history)를 직접 쓰지 않습니다.
- 위 규칙은 `tests/architecture.test.ts`가 검사합니다. 어기면 `npm test`가 실패합니다.

CSS 접두어는 `erp-`(ui-kit), `ord-`·`inv-`·`pur-`(각 템플릿), `gal-`(갤러리)입니다.

## 접근성, 화면 크기, 지원 환경

- 버튼, 필터, 표 정렬, 대화상자를 키보드로 쓸 수 있습니다. 대화상자는 Esc로 닫히고 포커스가 원래 버튼으로 돌아갑니다.
- 상태는 색만으로 구분하지 않고 아이콘과 글자를 함께 씁니다.
- 첫 Tab에 '본문으로 건너뛰기' 링크가 있고, 화면을 옮기면 본문으로 포커스가 이동합니다.
- 폼 오류는 필드와 연결되어 읽히고, 저장할 때 오류가 있으면 첫 오류 필드로 포커스가 이동합니다.
- 사이드바 레이아웃(템플릿 상세 화면)은 폭 960px 이하에서 메뉴 버튼으로 바뀝니다. 표는 가로로 스크롤되고 첫 열(주문번호·SKU 등)이 고정되며, 구매 요청 폼의 저장 버튼은 화면 아래에 붙어 있습니다.
- 갤러리 첫 화면과 데모 화면은 폭 720px 이하에서 상단 메뉴가 가로로 밀어 보는 한 줄로 바뀝니다. 갤러리 첫 화면은 템플릿별 화면 구성 그림이 소개 글 위로 올라가고, 대시보드는 3열 → 2열(980px 이하) → 1열(720px 이하)로 바뀝니다.
- 주문·재고·구매 요청 목록은 폭 720px 이하에서 표 대신 카드로 보이고, 표 머리글 대신 '정렬' 선택 상자로 정렬합니다. `DataTable`에 `renderCard`를 넘기면 다른 목록도 같은 방식으로 바뀝니다.
- 같은 폭에서 재고 품목 패널은 화면 아래에서 올라오는 시트(`<dialog>`)로 열립니다. 시트 밖으로 포커스가 나가지 않고, Esc·닫기 버튼·바깥 영역으로 닫으면 누른 SKU로 포커스가 돌아갑니다.
- 대시보드의 매출 막대 차트는 막대에 마우스를 올리면 일별 금액이 보이고, '일별 금액 표로 보기'를 열면 같은 값을 표로 읽을 수 있습니다.

확인한 범위:

| 항목 | 상태 |
| --- | --- |
| Chrome (데스크톱, 자동화 브라우저) | 주요 흐름, 키보드 조작, 760px 폭에서 확인 |
| Safari, Firefox, Edge | 확인하지 않음 |
| 실제 모바일 기기 | 확인하지 않음 (화면 폭만 줄여 확인) |
| 스크린리더 실사용 | 확인하지 않음 (ARIA 속성과 포커스 이동만 확인) |

## 개발에 참여하기

변경을 올리기 전에 `npm run check`가 통과해야 합니다.

1. `typecheck` — 앱, 설정, 스크립트, 테스트 타입 검사
2. `lint` — oxlint (React Hooks 규칙 포함)
3. `test` — 주문 상태 규칙, 재고 입출고 검증, 구매 요청 흐름, 데모 저장소(저장·복원·초기화), 의존 방향
4. `build` — 정적 빌드
5. `verify:standalone` — 세 예제를 갤러리 없이 따로 빌드·렌더링하고, 가져갈 파일 목록과 이 README가 실제 코드와 같은지 확인

### 코드 규칙

- `ui-kit`에는 업무 용어나 업무 규칙을 넣지 않습니다.
- 템플릿에서 다른 템플릿이나 `gallery`를 import하지 않습니다. 저장소(localStorage)나 주소를 직접 다루지 않고 props로 받습니다.
- 화면 문구는 한국어로 쓰고, 날짜·통화는 `locale.ts`의 함수로 포맷합니다.
- 상태는 색 외에 아이콘이나 글자로도 구분되게 합니다. 새 버튼·필드는 키보드로 쓸 수 있어야 합니다.
- 템플릿 파일의 import를 바꾸면 `src/gallery/template-files.json`의 파일 목록도 맞춰야 합니다. 다르면 `npm test`와 `verify:standalone`이 실제 import 목록을 보여 주며 실패합니다. 주문 템플릿이면 이 README의 파일 표와 예제도 함께 고칩니다.

### 새 템플릿 추가 순서

1. `src/templates/<이름>/`에 `types.ts`(데이터 모양), 규칙 함수, 화면 컴포넌트, CSS(`<접두어>-` 클래스), 목업 데이터(`mock*.ts`), 테스트를 만듭니다.
2. `examples/<이름>/App.tsx`에 갤러리 없이 쓰는 최소 예제를 만듭니다.
3. `src/gallery/template-files.json`에 예제 경로, 복사할 파일 목록, 렌더링 결과에 나와야 할 문구를 넣습니다.
4. `src/gallery/catalog.ts`(갤러리 카드·안내), `router.ts`·`App.tsx`(데모 경로), 필요하면 `demoStore.ts`(데모 데이터)를 연결합니다.
5. `npm run check`로 확인합니다.

## 의존성과 용도

| 패키지 | 구분 | 용도 |
| --- | --- | --- |
| `react`, `react-dom` | 실행 | 화면 렌더링. 템플릿을 가져갈 때 필요한 유일한 패키지 |
| `vite` | 개발 | 개발 서버와 정적 빌드 |
| `@vitejs/plugin-react` | 개발 | Vite에서 React(JSX, 빠른 새로고침) 처리 |
| `typescript` | 개발 | 타입 검사 (`tsc -b`) |
| `oxlint` | 개발 | 린트 |
| `vitest` | 개발 | 업무 규칙·데모 저장소·의존 방향 테스트 |
| `@types/react`, `@types/react-dom`, `@types/node` | 개발 | 타입 정의 (`@types/node`는 설정·스크립트용, `.nvmrc`의 Node 버전에 맞춤) |

라우터, 상태 관리, UI 라이브러리, 차트, 날짜 라이브러리, 아이콘 패키지는 쓰지 않습니다.
아이콘은 `src/ui-kit/Icon.tsx`에 직접 작성한 인라인 SVG입니다.

## 자주 묻는 질문

**npm 패키지로 설치할 수는 없나요?**
지금은 파일을 복사해 고쳐 쓰는 방식만 지원합니다. 업무 화면은 회사마다 고칠 곳이 많아 패키지보다 복사가 낫다고 보고 시작했고, 패키지 배포 여부는 아직 정하지 않았습니다. `package.json`의 `"private": true`는 실수로 npm에 올라가는 것을 막기 위한 설정입니다.

**더 낮은 React 버전이나 Next.js에서도 되나요?**
확인하지 않았습니다. 확인한 환경은 `package.json`에 적힌 React와 Vite 버전입니다.

**데모에서 입력한 데이터는 어디에 저장되나요?**
그 브라우저의 localStorage에만 저장되고 어디로도 전송되지 않습니다. 상단의 '데모 데이터 초기화'나 브라우저 사이트 데이터 삭제로 지울 수 있습니다.

**`npm install` 중 `fsevents` install-scripts 경고가 나옵니다.**
최근 npm이 설치 스크립트를 자동으로 실행하지 않으면서 macOS에서 나오는 경고입니다. `fsevents`는 Vite가 macOS에서 파일 변경을 감시할 때 쓰는 선택 패키지이고 미리 빌드된 파일이 들어 있습니다. 이 저장소에서는 스크립트를 승인하지 않은 상태로 개발 서버(파일 변경 즉시 반영 포함), 빌드, `npm run check`가 동작하는 것을 확인했습니다.

## 범위 밖

이 프로젝트는 업무 화면 템플릿만 다룹니다. 다음은 포함하지 않습니다.

- 회계, 급여, 인사 기능
- 로그인, 권한, 실제 결재 권한 확인, 자동 발주
- 서버·DB·외부 시스템 연동, 실제 업무 데이터 저장

## 아직 정하지 않은 것

- npm 패키지 배포 여부
- 기여 방법(이슈·PR 절차)과 저장소 주소

## 라이선스

[MIT 라이선스](LICENSE)입니다.

- 개인·상업용 프로젝트에서 자유롭게 쓰고, 고치고, 다시 배포할 수 있습니다.
- 조건은 하나입니다: 코드의 복사본이나 상당 부분을 쓸 때 저작권 고지와 라이선스 문구(`LICENSE` 파일 내용)를 함께 두어야 합니다.
- 코드는 아무 보증 없이 "있는 그대로" 제공됩니다.
