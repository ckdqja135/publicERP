# 모두의 ERP

**직접 써보고, 필요한 화면만 가져가는 React ERP 템플릿.**

주문 관리, 상품·재고, 구매 요청·승인, 차트·통계 지표, 간트 차트, 칸반 보드. 회사마다 비슷하게 다시 만드는 업무 화면을
브라우저에서 바로 써 보고, 마음에 드는 화면의 파일만 내 React 프로젝트로 복사해 쓰는 템플릿 모음입니다.

**데모 사이트: [public-erp.vercel.app](https://public-erp.vercel.app/)** — 설치 없이 브라우저에서 모든 화면을 써 볼 수 있습니다.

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
  - [차트·통계 지표 템플릿](#차트통계-지표-템플릿)
  - [간트 차트 템플릿](#간트-차트-템플릿)
  - [칸반 보드 템플릿](#칸반-보드-템플릿)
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
- **업무 규칙은 순수 함수**: 주문 상태 변경, 입출고 검증, 결재 흐름, 실적 집계, 일정 검증, 보드 카드 옮기기를 화면과 분리된 함수로 제공해 서버에서도 같은 규칙을 쓸 수 있습니다.
- **차트도 라이브러리 없이**: 지표 칸, 선·막대·순위·비중·목표 막대, 히트맵, 간트 차트를 SVG·CSS로 직접 그립니다. 모든 차트에 툴팁, 키보드 조작, 표 보기가 있습니다.
- **한국어 업무 UI**: 날짜·통화·공통 문구를 한 파일에서 바꿀 수 있고, 색·간격 같은 디자인 값은 CSS 변수로 모여 있습니다.
- **키보드·스크린리더 고려**: 상태를 색만으로 구분하지 않고, 대화상자·필터·표 정렬을 키보드로 쓸 수 있습니다.

## 화면 미리보기

| 주문 관리 — 상태별로 빨리 훑는 목록 | 상품·재고 — 숫자와 경고 중심 |
| --- | --- |
| ![주문 목록](docs/images/orders.png) | ![재고 목록과 품목 패널](docs/images/inventory.png) |
| **구매 요청·승인 — 결재와 처리 이력** | **코드 가져가기 — 복사할 파일과 사용법** |
| ![구매 요청 상세](docs/images/purchase-detail.png) | ![코드 가져가기 안내](docs/images/code-guide.png) |
| **차트·통계 지표 — 판매 실적 리포트** | **간트 차트 — 타임라인과 작업 패널** |
| ![판매 실적 리포트](docs/images/reports.png) | ![간트 차트](docs/images/schedule.png) |
| **칸반 보드 — 상태별 열과 끌어서 옮기기** | **칸반 보드 — 카드 상세 서랍** |
| ![칸반 보드](docs/images/board.png) | ![칸반 보드 카드 상세](docs/images/board-card.png) |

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

[데모 사이트](https://public-erp.vercel.app/)에서 바로 열거나 로컬에서 `npm run dev`로 띄워 봅니다. 아래 주소는 사이트 주소 뒤에 붙입니다(예: `https://public-erp.vercel.app/#/demo/board`).

| 화면 | 주소 | 하는 일 |
| --- | --- | --- |
| 템플릿 갤러리 | `#/` | 상단 메뉴, 다크/라이트 전환, 사용 방법 3단계, 템플릿별 소개(화면 구성 그림, 포함 화면, 주요 동작)와 데모 열기·코드 가져가기·자세히 |
| 템플릿 상세 | `#/templates/:id` · `#/templates/:id/code` | 개요·미리보기 / 가져갈 파일·의존성·스타일·최소 예제·props 안내 |
| 대시보드 | `#/demo` | 상태별 주문 수, 안전재고 미만 품목, 승인 대기 요청(숫자를 누르면 그 조건으로 걸러진 목록이 열림), 최근 14일 매출 추이, 채널별 주문, 최근 입출고, 부서별 구매 예산, 최근 활동 |
| 주문 목록·상세 | `#/demo/orders` · `#/demo/orders/:id` | 검색·상태·기간 필터, 정렬, 페이지 / 단계별 상태 변경(허용되지 않는 변경은 이유와 함께 막음), 상태 이력 |
| 상품·재고 | `#/demo/inventory` · `#/demo/inventory/:sku` | SKU·상품명·위치 검색, 구역·분류 필터, 재고 수준별 건수 / 입고·출고 등록과 이력 |
| 구매 요청·승인 | `#/demo/purchases` · `/new` · `/:id` · `/:id/edit` | 목록 / 등록·수정 폼 / 승인 요청 → 승인 또는 반려 → 다시 작성, 처리 이력 |
| 판매 실적 | `#/demo/reports` | 기간(7일·30일·13주·12개월) 필터, 지표 4개와 이전 기간 대비, 매출 추이, 채널 비중·채널별 매출, 목표 달성률, 분류별 매출, 요일·시간대 히트맵 |
| 간트 차트 | `#/demo/schedule` · `#/demo/schedule/:taskId` | 묶음별 작업 목록과 타임라인(일·주·월), 막대 끌어서 일정 변경, 선행 작업 화살표, 작업 상세 패널(추가·수정·삭제) |
| 칸반 보드 | `#/demo/board` · `#/demo/board/:cardId` | 상태별 열(WIP 한도), 카드 끌어서 옮기기(마우스·터치·키보드), 담당자·우선순위별 줄, 검색·담당자·꼬리표 필터, 빠른 추가, 열 추가·이름 바꾸기·삭제·순서 바꾸기, 카드 상세 서랍(검수자·시작일, 새 꼬리표 만들기, 추가·수정·삭제) |

템플릿 상세 주소의 `:id`는 `orders`, `inventory`, `purchases`, `charts`, `schedule`, `kanban` 중 하나입니다.

### 데모 데이터

- 처음 열 때 **오늘 날짜를 기준으로** 목업 데이터를 만듭니다. 주문 137건, 재고 품목 30개, 구매 요청 12건, 일정 작업 20개, 보드 카드 19장입니다. 이름·회사·주소는 모두 지어낸 값입니다.
- 판매 실적 화면은 별도의 판매 기록 목업(최근 약 2년, 7천여 건)을 씁니다. 고칠 수 없는 읽기 전용 데이터라 저장하지 않고 열 때마다 같은 값으로 다시 만들며, 주문 관리 데모와 이어져 있지 않습니다. 채널별 월 목표도 데모용 값입니다.
- 일정 목업에는 지연된 작업 1개, 선행 작업보다 먼저 시작하는 작업 1개, 날짜를 정하지 않은 작업 2개를 일부러 넣었습니다.
- 보드 목업에는 기한이 지난 카드 1장과 오늘까지인 카드 1장을 넣었고, 진행 중·검토 중 열은 WIP 한도에 꽉 차 있어 카드를 하나 더 옮기면 초과 경고가 나옵니다.
- 무언가를 바꾸면 브라우저 localStorage(`modu-erp:demo-data:v1`)에 저장되고 새로고침해도 유지됩니다. 서버로는 아무것도 보내지 않습니다.
- 갤러리 첫 화면에서 고른 다크/라이트 테마는 `modu-erp:gallery-theme`에 따로 저장됩니다. 고른 적이 없으면 운영체제의 다크 모드 설정을 따릅니다. 테마는 갤러리 첫 화면, 템플릿 상세(개요·코드 가져가기), 모든 데모 화면(대시보드, 주문, 상품·재고, 구매 요청, 판매 실적, 간트 차트, 칸반 보드)에 똑같이 적용됩니다.
- 대시보드의 매출 추이·채널별 주문·최근 입출고·최근 활동은 데모 데이터에서 바로 계산합니다. 부서별 구매 예산의 예산 금액만 데모용으로 정한 값(`src/gallery/dashboardStats.ts`)이고, 집행액은 최근 30일 안에 승인된 구매 요청 금액입니다.
- 바꾼 내용은 관련 화면에 바로 반영됩니다. 예를 들어 주문 상태를 바꾸면 목록의 상태별 건수와 대시보드 숫자가 함께 바뀝니다.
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
- 공통 스타일은 앱에서 한 번만 `import './erp/ui-kit/ui-kit.css'`를 하면 됩니다. `ui-kit.css`가 디자인 토큰(`tokens.css`)을 함께 불러옵니다. 재고·구매 요청·차트·일정·보드 화면은 템플릿 CSS(`inventory.css`, `purchases.css`, `charts.css`, `schedule.css`, `kanban.css`)도 import합니다.
- 모든 CSS 클래스와 변수에 접두어(`erp-`, `ord-`, `inv-`, `pur-`, `chr-`, `gnt-`, `kb-`)가 붙어 있어 기존 스타일과 섞이지 않습니다. `body` 같은 전역 요소에는 스타일을 걸지 않고(`tokens.css`는 `:root`에 `--erp-*` 변수만 정의), 페이지 배경색은 내 앱이 정합니다.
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

### 차트·통계 지표 템플릿

숫자를 보고하는 화면에 쓰는 차트 컴포넌트와, 그 컴포넌트로 만든 판매 실적 리포트 화면(`ReportPage`)입니다. 차트 라이브러리 없이 SVG·CSS로 그리고, 폭은 부모에 맞춰 늘어납니다.

| 컴포넌트 | 쓰임 |
| --- | --- |
| `StatTile` | 지표 하나: 값, 이전 기간 대비 변화(화살표·부호·색, 줄어드는 게 좋은 값은 `goodDirection="down"`), 작은 추이 선 |
| `LineChart` | 시간에 따른 변화. 비교 기간은 회색(`muted`) 선으로 겹쳐 그림 |
| `BarChart` | 구간별 크기. 여러 계열은 아래부터 쌓음 |
| `RankedBars` | 항목별 순위 (가로 막대 + 값 + 비중) |
| `ShareBar` | 전체 중 비중 (한 줄 막대 + 목록) |
| `Meter` | 목표 대비 달성률 (상태 색은 아이콘과 함께) |
| `Heatmap` | 요일 × 시간 같은 두 기준의 크기 |
| `ChartCard`, `ChartTable` | 제목·범례·‘표로 보기’ 전환이 있는 카드와 그 표 |

- 선·막대·히트맵은 마우스를 올리거나, 차트에 포커스를 두고 화살표 키로 값을 읽습니다(툴팁과 스크린리더 알림).
- 계열 색은 `color: 1~6`(정해진 순서), `'accent'`(계열 하나), `'muted'`(비교용 회색)로 고릅니다. 같은 대상(채널 등)에는 늘 같은 번호를 주세요. 필터로 계열 수가 바뀌어도 색이 바뀌지 않습니다.
- 예제: `examples/charts/App.tsx` (지표 칸 + 선 차트 + 쌓은 막대 차트, 데이터는 배열)
- 스타일: `ui-kit.css` + `templates/charts/charts.css`
- 리포트 화면 전체를 쓰려면 아래 목록에 `ReportPage.tsx`, `report.ts`, `RankedBars.tsx`, `ShareBar.tsx`, `Meter.tsx`, `Heatmap.tsx`와 ui-kit의 `PageHeader.tsx`, `StateView.tsx`, `Toolbar.tsx`를 더합니다. 폴더를 통째로 복사해도 됩니다(`*.test.ts`, `mockSales.ts` 제외).

<details>
<summary>복사할 파일 14개 (예제 기준)</summary>

<!-- files:charts -->
```text
src/erp/templates/charts/BarChart.tsx
src/erp/templates/charts/ChartCard.tsx
src/erp/templates/charts/LineChart.tsx
src/erp/templates/charts/StatTile.tsx
src/erp/templates/charts/XYFrame.tsx
src/erp/templates/charts/charts.css
src/erp/templates/charts/scale.ts
src/erp/templates/charts/types.ts
src/erp/ui-kit/Button.tsx
src/erp/ui-kit/Icon.tsx
src/erp/ui-kit/Panel.tsx
src/erp/ui-kit/locale.ts
src/erp/ui-kit/tokens.css
src/erp/ui-kit/ui-kit.css
```
<!-- /files:charts -->

</details>

| `ReportPage` prop | 타입 | 설명 |
| --- | --- | --- |
| `records` | `SalesRecord[]` | 판매 기록 전체 (주문 한 건 = 한 줄) |
| `monthlyTargets` | `Record<string, number>` | 채널별 월 목표. 없으면 목표 달성률 카드를 숨김 |
| `channels` | `string[]` | 채널 색 순서. 없으면 전체 매출이 큰 순서 |
| `today` | `string` | 기준일 `'YYYY-MM-DD'`. 집계는 전날까지 (기본값 오늘) |
| `initialPeriod`, `onPeriodChange` | `ReportPeriod` | `'7d'` \| `'30d'` \| `'13w'` \| `'12m'`. 기간을 바깥에 보관할 때 |
| `loading`, `error`, `onRetry` | | 불러오기 상태 |
| `title` | `string` | 화면 제목 (기본값 '판매 실적') |

`LineChart`·`BarChart`는 `labels`(x축 라벨), `series`(`{ name, values, color }[]`), `formatValue`, `summary`(스크린리더용 한 줄 요약)를 받습니다.

### 간트 차트 템플릿

왼쪽 작업 목록과 오른쪽 타임라인 막대를 함께 보는 일정 화면입니다. Notion·Jira의 타임라인 보기처럼 작업을 묶음으로 접고 펼치며, 막대를 끌어 일정을 바꾸고, 작업을 누르면 오른쪽 상세 패널에서 고칩니다.

- 막대 가운데를 끌면 기간째 옮기고, 양 끝을 끌면 시작일·종료일을 바꿉니다(하루 단위). 막대에 포커스를 두고 ←/→로 옮기고 Shift+←/→로 종료일을 바꿀 수도 있습니다.
- 막대 색은 상태(할 일·진행 중·완료)를 나타냅니다. 종료일이 지났는데 끝나지 않은 작업은 경고 아이콘과 '지연' 표시가 붙습니다.
- 선행 작업은 화살표로 잇고(끝나야 시작), 선행 작업이 끝나기 전에 시작하는 작업은 경고 색 화살표와 화면 위 안내로 알립니다. 순환 관계는 저장 전에 막습니다.
- 날짜를 정하지 않은 작업은 그 줄을 눌러 바로 일정을 정합니다. 저장(콜백)이 실패하면 막대가 원래 자리로 돌아가고 오류가 나옵니다.
- 일·주·월 보기, '오늘'로 이동, 목록 접기, 작업 이름·번호 검색, 담당자·상태(지연 포함) 필터가 있습니다.
- 폭 1100px 이하에서는 상세 패널이 오른쪽 시트로, 720px 이하에서는 아래에서 올라오는 시트로 열리고, 목록 열은 작업 이름만 남습니다.
- 예제: `examples/schedule/App.tsx` (상태를 `useState`로 들고 `createTask`·`updateTask`·`removeTask`로 반영)
- 스타일: `ui-kit.css` + `templates/schedule/schedule.css`

<details>
<summary>복사할 파일 20개</summary>

<!-- files:schedule -->
```text
src/erp/templates/schedule/GanttChart.tsx
src/erp/templates/schedule/SchedulePage.tsx
src/erp/templates/schedule/TaskPanel.tsx
src/erp/templates/schedule/TaskSheet.tsx
src/erp/templates/schedule/schedule.css
src/erp/templates/schedule/schedule.ts
src/erp/templates/schedule/timeline.ts
src/erp/templates/schedule/types.ts
src/erp/ui-kit/Button.tsx
src/erp/ui-kit/Dialog.tsx
src/erp/ui-kit/Field.tsx
src/erp/ui-kit/Icon.tsx
src/erp/ui-kit/Notice.tsx
src/erp/ui-kit/PageHeader.tsx
src/erp/ui-kit/StateView.tsx
src/erp/ui-kit/StatusBadge.tsx
src/erp/ui-kit/Toolbar.tsx
src/erp/ui-kit/locale.ts
src/erp/ui-kit/tokens.css
src/erp/ui-kit/ui-kit.css
```
<!-- /files:schedule -->

</details>

| prop | 타입 | 설명 |
| --- | --- | --- |
| `tasks` | `ScheduleTask[]` | 작업 전체 |
| `selectedTaskId`, `onSelectTask` | `string \| null`, `(id: string \| null) => void` | 상세 패널에 열린 작업. 주소(URL)와 연결하려면 바깥에서 관리 |
| `onCreateTask` | `(draft: TaskDraft) => string \| void \| Promise<string \| void>` | 새 작업 저장. 만든 작업의 id를 돌려주면 그 작업을 염 |
| `onUpdateTask` | `(id, changes: Partial<TaskDraft>) => void \| Promise<void>` | 수정과 끌어서 날짜 바꾸기(이때는 `start`·`end`만 넘어옴). 상세 서랍은 모든 항목을 넘기고, 비운 담당자·끈 마일스톤은 `undefined`로 넘김 |
| `onDeleteTask` | `(id) => void \| Promise<void>` | 삭제. 없으면 삭제 버튼을 숨김 |
| `groups`, `assignees` | `string[]` | 묶음 순서와 담당자 선택지. 없으면 작업에서 모음 |
| `today` | `string` | 기준일 `'YYYY-MM-DD'` (오늘 선, 지연 판정). 기본값 오늘 |
| `loading`, `error`, `onRetry` | | 불러오기 상태 |
| `initialView`, `onViewChange` | `ScheduleView` | 검색·담당자·상태 필터와 보기 단위(일·주·월)를 바깥에 보관할 때 |
| `title` | `string` | 화면 제목 (기본값 '간트 차트') |

### 칸반 보드 템플릿

할 일 · 진행 중 · 검토 중 · 완료 열에 카드를 두고 끌어서 상태와 순서를 바꾸는 보드입니다. Notion·Jira의 보드 보기처럼 카드를 끌어 열을 옮기고, 담당자·우선순위별 줄(스윔레인)로 나눠 보며, 카드를 누르면 옆 서랍에서 자세히 고칩니다.

- 카드를 끌어 다른 열이나 같은 열의 다른 자리에 놓습니다. 놓을 자리는 선으로 표시되고, 보드 가장자리로 끌면 저절로 스크롤됩니다. 보드 밖에 놓으면 취소됩니다.
- 터치에서는 카드를 길게 누른 뒤 끕니다(짧게 누르면 상세가 열리고, 그냥 밀면 화면이 스크롤됩니다).
- 키보드: 카드에 포커스를 두고 Space로 들고, ↑/↓로 자리, ←/→로 열을 바꾼 뒤 Space(또는 Enter)로 놓습니다. Esc는 취소입니다. 옮기는 자리를 스크린리더에 알립니다.
- 줄로 나눠 볼 때 다른 줄에 놓으면 그 줄의 담당자·우선순위도 함께 바뀝니다(담당자가 그 카드의 검수자와 같아지면 옮기지 않습니다). 줄과 열은 각각 접을 수 있고, 접힌 열에 놓으면 그 열 맨 끝으로 갑니다.
- 열마다 진행 중 업무 제한(WIP)을 둘 수 있습니다. 한도에 닿으면 열 머리가 노랗게, 넘으면 빨간 띠·경고 아이콘·안내로 알립니다(옮기기는 막지 않음).
- 카드에는 번호, 우선순위 아이콘(긴급·높음·보통·낮음), 꼬리표, 기한(지남·오늘까지·D-3 이내 표시), 담당자 얼굴이 보입니다. 완료 열의 카드는 기한을 따지지 않습니다.
- 카드 상세 서랍에서 담당자와 함께 검수자(담당자와 다른 사람)와 시작일을 정합니다. 검수자·시작일은 보드의 카드에는 보이지 않고 상세에서만 보입니다.
- 꼬리표는 상세 서랍에서 고르거나, 이름(20자 이내)을 적어 새로 만듭니다. 새 꼬리표는 저장하면 카드와 꼬리표 필터에 나타납니다.
- 열 머리 오른쪽 끝의 + 로 열을 추가합니다. 새 열은 완료 열 앞에 들어가고, 이름은 20자 이내이며 같은 이름은 쓸 수 없습니다(`onCreateColumn`을 넘길 때만 보임).
- 열 머리의 연필 버튼으로 열 이름을 바꾸거나 지웁니다. 카드가 있는 열은 카드를 옮길 열을 고른 뒤 지우고(그 열 맨 끝으로 순서대로), 열이 하나만 남으면 지울 수 없습니다(`onRenameColumn`·`onDeleteColumn`을 넘길 때만 보임).
- 열 머리를 끌어 열 순서를 바꿉니다. 끄는 동안 열이 놓일 자리로 미리 옮겨 보이고, 보드 밖에 놓으면 취소됩니다. 터치에서는 열 머리를 길게 누른 뒤 끌고, 키보드는 열 머리 왼쪽의 손잡이에서 Space로 들고 ←/→로 옮긴 뒤 Space로 놓습니다(`onMoveColumn`을 넘길 때만).
- 열 아래 '카드 추가'에 제목만 적고 Enter를 누르면 바로 만들어지고 입력란이 남아 이어서 추가할 수 있습니다.
- 저장(콜백)이 실패하면 카드가 원래 자리로 돌아가고 오류가 나옵니다. 상세 서랍은 폭 720px 이하에서 아래에서 올라오는 시트로 열립니다.
- 예제: `examples/kanban/App.tsx` (상태를 `useState`로 들고 `addCard`·`updateCard`·`moveCard`·`removeCard`로 반영)
- 스타일: `ui-kit.css` + `templates/kanban/kanban.css`

<details>
<summary>복사할 파일 18개</summary>

<!-- files:kanban -->
```text
src/erp/templates/kanban/CardPanel.tsx
src/erp/templates/kanban/CardSheet.tsx
src/erp/templates/kanban/ColumnDialog.tsx
src/erp/templates/kanban/KanbanBoard.tsx
src/erp/templates/kanban/KanbanPage.tsx
src/erp/templates/kanban/board.ts
src/erp/templates/kanban/kanban.css
src/erp/templates/kanban/types.ts
src/erp/ui-kit/Button.tsx
src/erp/ui-kit/Dialog.tsx
src/erp/ui-kit/Field.tsx
src/erp/ui-kit/Icon.tsx
src/erp/ui-kit/Notice.tsx
src/erp/ui-kit/PageHeader.tsx
src/erp/ui-kit/StateView.tsx
src/erp/ui-kit/Toolbar.tsx
src/erp/ui-kit/locale.ts
src/erp/ui-kit/tokens.css
src/erp/ui-kit/ui-kit.css
```
<!-- /files:kanban -->

</details>

| prop | 타입 | 설명 |
| --- | --- | --- |
| `cards` | `KanbanCard[]` | 카드 전체 |
| `columns` | `BoardColumn[]` | 열(상태) 목록과 WIP 한도. 기본값: 할 일 · 진행 중(4) · 검토 중(3) · 완료 |
| `selectedCardId`, `onSelectCard` | `string \| null`, `(id: string \| null) => void` | 상세 서랍에 열린 카드. 주소(URL)와 연결하려면 바깥에서 관리 |
| `onCreateCard` | `(draft: CardDraft) => string \| void \| Promise<string \| void>` | 새 카드 저장 (서랍의 '카드 추가'와 열 아래 빠른 추가) |
| `onUpdateCard` | `(id, changes: Partial<CardDraft>) => void \| Promise<void>` | 카드 내용 수정. 상세 서랍은 모든 항목을 넘기고, 비운 항목(담당자·검수자·시작일·설명)은 `undefined`로 넘김 |
| `onMoveCard` | `(id, move: CardMove) => void \| Promise<void>` | 끌어서 옮기기. `move` = `{ status, beforeId, patch? }`: `beforeId` 카드 앞(`null`이면 열 맨 끝)에 넣고, 줄을 옮겼으면 `patch`에 담당자·우선순위가 담김 |
| `onDeleteCard` | `(id) => void \| Promise<void>` | 삭제. 없으면 삭제 버튼을 숨김 |
| `onCreateColumn` | `(title: string) => void \| Promise<void>` | 열 추가. 새 열을 넣은 `columns`를 다시 넘기면 됨(`addColumn` 사용 가능). 없으면 + 버튼을 숨김 |
| `onRenameColumn` | `(id, title: string) => void \| Promise<void>` | 열 이름 바꾸기(`renameColumn`). 없으면 이름 바꾸기를 숨김 |
| `onDeleteColumn` | `(id, moveTo: string \| null) => void \| Promise<void>` | 열 삭제. 그 열의 카드는 `moveTo` 열 맨 끝으로 옮김(`removeColumn`), 카드가 없으면 `moveTo`는 `null`. 없으면 삭제를 숨김 |
| `onMoveColumn` | `(id, index: number) => void \| Promise<void>` | 열 순서 바꾸기. `index`는 옮긴 뒤 자리(0이 맨 왼쪽, `moveColumn`). 저장하는 동안 새 순서로 먼저 보이고, 실패하면 원래 순서로 돌아감. 없으면 옮길 수 없음 |
| `labels`, `assignees` | `string[]` | 꼬리표 순서(색 순서)와 담당자·검수자 선택지. 카드에만 있는 꼬리표는 뒤에 붙고, 담당자를 안 넘기면 카드에서 모음 |
| `today` | `string` | 기준일 `'YYYY-MM-DD'` (기한 판정). 기본값 오늘 |
| `loading`, `error`, `onRetry` | | 불러오기 상태 |
| `initialView`, `onViewChange` | `BoardView` | 검색·담당자·꼬리표 필터와 줄 나누기를 바깥에 보관할 때 |
| `title` | `string` | 화면 제목 (기본값 '칸반 보드') |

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

### 판매 기록 `SalesRecord` (`templates/charts/types.ts`)

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `id` | `string` | 주문번호 |
| `orderedAt` | `string` | 주문 시각. 날짜·요일·시간은 `locale.ts`의 시간대로 계산 |
| `channel`, `category` | `string` | 판매 채널, 상품 분류 (자유 문구) |
| `amount` | `number` | 결제 금액 (원 단위) |
| `cancelled?` | `boolean` | 취소 주문. 매출·주문 수에서 빠지고 취소율에만 들어감 |

차트 컴포넌트에 넘기는 계열은 `ChartSeries` = `{ name, values: number[], color: 1~6 | 'accent' | 'muted' }`입니다.

### 일정 작업 `ScheduleTask` (`templates/schedule/types.ts`)

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `id` | `string` | 작업 번호 |
| `title` | `string` | 작업 이름 (80자 이내) |
| `group` | `string` | 묶음 (단계·팀 등) |
| `assignee?` | `string` | 담당자 |
| `status` | `TaskStatus` | `todo` · `in_progress` · `done` |
| `start`, `end` | `string \| null` | 시작일·종료일 `'YYYY-MM-DD'` (종료일 포함). 둘 다 `null`이면 날짜 미정 |
| `milestone?` | `boolean` | 마일스톤 (하루짜리, `end` = `start`) |
| `dependsOn` | `string[]` | 선행 작업 번호. 선행 작업이 끝나야 시작 |
| `updatedAt?` | `string` | 마지막 변경 시각 |

폼이 넘기는 `TaskDraft`는 위에서 `id`·`updatedAt`을 뺀 입력값입니다.

### 보드 카드 `KanbanCard` (`templates/kanban/types.ts`)

| 필드 | 타입 | 설명 |
| --- | --- | --- |
| `id` | `string` | 카드 번호 |
| `title` | `string` | 제목 (100자 이내) |
| `status` | `string` | 열 id (기본: `todo` · `in_progress` · `review` · `done`) |
| `order` | `number` | 열 안의 순서 (작을수록 위) |
| `assignee?` | `string` | 담당자 |
| `reviewer?` | `string` | 검수자. 담당자와 다른 사람 (카드 상세에서만 보임) |
| `priority` | `CardPriority` | `urgent` · `high` · `medium` · `low` |
| `labels` | `string[]` | 꼬리표 |
| `start?` | `string` | 시작일 `'YYYY-MM-DD'` (카드 상세에서만 보임) |
| `due` | `string \| null` | 기한 `'YYYY-MM-DD'` |
| `description?` | `string` | 설명 |
| `createdAt?`, `updatedAt?` | `string` | 만든 시각, 마지막 변경 시각 |

열은 `BoardColumn` = `{ id, title, wipLimit?, done? }`입니다. `done: true`인 열의 카드는 기한을 따지지 않고 번호 앞에 완료 표시가 붙습니다. 폼이 넘기는 `CardDraft`는 위에서 `id`·`order`·`createdAt`·`updatedAt`을 뺀 입력값입니다.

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

### 판매 실적 집계 (`templates/charts/report.ts`)

- 집계는 기준일 **전날까지**입니다. 오늘은 아직 끝나지 않아 이전 기간과 공정하게 비교할 수 없기 때문입니다.
- 7일·30일은 일별, 13주는 7일 단위, 12개월은 달력 월 단위로 나눕니다. 비교 기간은 바로 앞 같은 길이(12개월은 전년 같은 기간)입니다.
- 매출·주문 수·평균 주문 금액은 취소 주문을 빼고 계산하고, 취소율은 취소 ÷ (주문 + 취소)입니다. 취소율 변화는 퍼센트포인트(%p)로 적습니다.
- 이전 값이 0이면 변화율을 계산하지 않고 '비교할 이전 값 없음'으로 보여줍니다.
- 목표 달성률의 기간 목표는 월 목표 × 기간 일수 ÷ 30입니다. 100% 이상 달성, 80% 미만 주의, 60% 미만 위험으로 표시합니다.
- 함수: `buildSalesReport(records, { period, end })`, `reportBuckets`, `goalAttainment`, `niceTicks`, `axisFormatter`, `changeRatio`, `formatChange`, `formatCompactWon`

### 일정 (`templates/schedule/schedule.ts`)

- 검증: 작업 이름(80자 이내)·묶음 필수, 시작일·종료일은 함께 입력하거나 함께 비움, 종료일 ≥ 시작일, 선행 작업에 자기 자신·없는 작업·순환 관계 금지
- 기간은 최소 1일입니다. 마일스톤은 하루짜리라 끝을 끌어도 늘어나지 않고 옮겨집니다.
- 지연: 종료일이 오늘보다 앞인데 완료되지 않은 작업
- 선행 작업 충돌: 선행 작업의 종료일과 같거나 그보다 먼저 시작하는 작업. 저장은 막지 않고 경고만 합니다.
- 작업을 지우면 다른 작업의 선행 작업 목록에서도 빠집니다.
- 작업 번호는 `T-NNN` 형식입니다(`nextTaskId`). 서버가 번호를 정한다면 쓰지 않아도 됩니다.
- 함수: `validateTaskDraft(draft, { tasks, id })`, `findDependencyConflicts`, `shiftDates`, `resizeDates`, `isOverdue`, `createTask`, `updateTask`, `removeTask`, `groupTasks`

### 칸반 보드 (`templates/kanban/board.ts`)

- 검증: 제목(100자 이내) 필수, 있는 열만, 꼬리표는 20자 이내, 시작일·기한은 올바른 날짜 또는 비움, 기한은 시작일과 같거나 뒤, 검수자는 담당자와 다른 사람. 줄을 옮겨 담당자가 바뀔 때도 같은 검증을 거칩니다.
- 옮기기: `beforeId` 카드 앞에 넣고(없거나 그 열에 없으면 맨 끝), 옮긴 열과 원래 열의 순서를 0부터 빈틈 없이 다시 매깁니다. 제자리 놓기는 저장하지 않습니다(`isSameMove`).
- 새 카드는 열 맨 끝에 들어가고, 상세에서 상태(열)를 바꾸면 새 열 맨 끝으로 갑니다.
- 검색·필터로 일부만 보일 때 놓은 자리는 `resolveBeforeId`로 전체 순서의 자리로 바꿉니다(보이는 카드 바로 뒤).
- WIP 상태: 한도 없음 · 여유 · 도달(= 한도) · 초과(> 한도). 기한 상태: 지남 · 오늘까지 · 임박(3일 이내) · 여유
- 카드 번호는 `OPS-NNN` 형식입니다(`nextCardId`). 서버가 번호를 정한다면 쓰지 않아도 됩니다.
- 열 추가: 완료 열(`done: true`) 앞에 넣고 id는 `col-1`, `col-2` …로 정합니다. 이름은 20자 이내, 같은 이름은 막습니다(`validateColumnTitle`). 이름을 바꿀 때도 같은 검사를 합니다(자기 이름은 빼고).
- 열 삭제: 그 열의 카드를 고른 열 맨 끝으로 순서를 지켜 옮긴 뒤 지웁니다. 카드가 있는데 옮길 열이 없거나, 열이 하나뿐이면 막습니다(`removeColumn`).
- 열 순서: 열을 옮긴 뒤 자리(index)에 넣고, 범위를 벗어나면 양 끝으로 맞춥니다. 카드는 그대로 제 열에 있습니다(`moveColumn`).
- 함수: `validateCardDraft(draft, columns)`, `addCard`, `updateCard`, `moveCard`, `removeCard`, `addColumn`, `renameColumn`, `moveColumn`, `removeColumn`, `validateColumnTitle`, `isSameMove`, `resolveBeforeId`, `wipState`, `dueState`, `boardLanes`, `matchesCard`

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
| `ReportPage` | `records`, `monthlyTargets` | `onPeriodChange(period)` (보관용) |
| `SchedulePage` | `tasks`, `selectedTaskId` | `onSelectTask(id)`, `onCreateTask(draft)`, `onUpdateTask(id, changes)`, `onDeleteTask(id)` |
| `KanbanPage` | `cards`, `columns`, `selectedCardId` | `onSelectCard(id)`, `onCreateCard(draft)`, `onUpdateCard(id, changes)`, `onMoveCard(id, move)`, `onDeleteCard(id)`, `onCreateColumn(title)`, `onRenameColumn(id, title)`, `onDeleteColumn(id, moveTo)`, `onMoveColumn(id, index)` |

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
| 차트 계열 색·비교용 회색·히트맵 단계 색 | `templates/charts/charts.css` 맨 위의 `--chr-*` 변수 (계열 색은 순서를 유지) |
| 리포트 기간 종류, 목표 상태 기준 | `report.ts`의 `reportPeriods`, `ReportPage.tsx`의 `goalTone` |
| 일정 막대 색, 목록 폭, 보기 단위별 하루 폭 | `schedule.css`의 `--gnt-*`, `timeline.ts`의 `zoomOptions` |
| 보드 열 이름·WIP 한도, 우선순위 이름, 꼬리표 색, 열 폭 | `board.ts`의 `defaultColumns`·`priorityMeta`, `kanban.css` 맨 위의 `--kb-*` 변수 |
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
    charts/          차트 컴포넌트와 판매 실적 리포트
    schedule/        일정 타임라인(간트 차트)과 작업 상세
    kanban/          칸반 보드와 카드 상세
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

CSS 접두어는 `erp-`(ui-kit), `ord-`·`inv-`·`pur-`·`chr-`·`gnt-`·`kb-`(각 템플릿), `gal-`(갤러리)입니다.

## 접근성, 화면 크기, 지원 환경

- 버튼, 필터, 표 정렬, 대화상자를 키보드로 쓸 수 있습니다. 대화상자는 Esc로 닫히고 포커스가 원래 버튼으로 돌아갑니다.
- 상태는 색만으로 구분하지 않고 아이콘과 글자를 함께 씁니다.
- 첫 Tab에 '본문으로 건너뛰기' 링크가 있고, 화면을 옮기면 본문으로 포커스가 이동합니다.
- 폼 오류는 필드와 연결되어 읽히고, 저장할 때 오류가 있으면 첫 오류 필드로 포커스가 이동합니다.
- ui-kit의 사이드바 레이아웃(`AppShell`)은 폭 960px 이하에서 메뉴 버튼으로 바뀝니다. 표는 가로로 스크롤되고 첫 열(주문번호·SKU 등)이 고정되며, 구매 요청 폼의 저장 버튼은 화면 아래에 붙어 있습니다.
- 갤러리의 모든 화면은 폭 720px 이하에서 상단 메뉴가 가로로 밀어 보는 한 줄로 바뀝니다. 갤러리 첫 화면은 템플릿별 화면 구성 그림이 소개 글 위로 올라가고, 대시보드는 3열 → 2열(980px 이하) → 1열(720px 이하)로 바뀝니다.
- 주문·재고·구매 요청 목록은 폭 720px 이하에서 표 대신 카드로 보이고, 표 머리글 대신 '정렬' 선택 상자로 정렬합니다. `DataTable`에 `renderCard`를 넘기면 다른 목록도 같은 방식으로 바뀝니다.
- 같은 폭에서 재고 품목 패널은 화면 아래에서 올라오는 시트(`<dialog>`)로 열립니다. 시트 밖으로 포커스가 나가지 않고, Esc·닫기 버튼·바깥 영역으로 닫으면 누른 SKU로 포커스가 돌아갑니다.
- 대시보드의 매출 막대 차트는 막대에 마우스를 올리면 일별 금액이 보이고, '일별 금액 표로 보기'를 열면 같은 값을 표로 읽을 수 있습니다.
- 차트 템플릿의 선·막대·히트맵은 Tab으로 포커스를 두고 화살표 키(Home·End 포함)로 값을 읽으며, 카드마다 '표로 보기'로 같은 값을 표로 볼 수 있습니다. 판매 실적 화면은 지표 4열 → 2열(1100px 이하) → 1열(480px 이하), 차트 3열 → 2열(1100px 이하) → 1열(720px 이하)로 바뀝니다.
- 일정 타임라인의 막대는 버튼이라 키보드로 고르고 옮길 수 있으며, 바뀐 날짜를 스크린리더에 알립니다. 타임라인은 가로로 스크롤되고 작업 목록 열과 날짜 머리글이 고정됩니다.
- 칸반 보드의 카드는 버튼이라 Enter로 열고, Space로 들어 방향키로 옮깁니다. 옮기는 자리와 결과를 스크린리더에 알리고, 놓은 뒤에도 그 카드에 포커스가 남습니다. 열도 머리 왼쪽 손잡이에서 같은 방식(Space, ←/→)으로 옮깁니다. 우선순위·기한은 아이콘과 글자로 함께 보여줍니다. 보드는 가로·세로로 스크롤되고 열 머리가 고정되며, 폭 720px 이하에서는 열 하나가 화면 대부분을 차지합니다.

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
3. `test` — 주문 상태 규칙, 재고 입출고 검증, 구매 요청 흐름, 실적 집계·눈금, 일정 검증·타임라인, 보드 카드 옮기기·WIP·기한, 데모 저장소(저장·복원·초기화), 의존 방향
4. `build` — 정적 빌드
5. `verify:standalone` — 여섯 예제를 갤러리 없이 따로 빌드·렌더링하고, 가져갈 파일 목록과 이 README가 실제 코드와 같은지 확인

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
