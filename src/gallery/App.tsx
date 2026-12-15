import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Breadcrumb, type BreadcrumbItem, type NavItem } from '../ui-kit/AppShell'
import { Button, LinkButton } from '../ui-kit/Button'
import { ConfirmDialog } from '../ui-kit/Dialog'
import { Notice } from '../ui-kit/Notice'
import { PageHeader } from '../ui-kit/PageHeader'
import { StateView } from '../ui-kit/StateView'
import { StatusBadge } from '../ui-kit/StatusBadge'
import { mockMonthlyTargets } from '../templates/charts/mockSales'
import type { ReportPeriod } from '../templates/charts/report'
import { ReportPage } from '../templates/charts/ReportPage'
import { InventoryPage } from '../templates/inventory/InventoryPage'
import type { StockListQuery } from '../templates/inventory/query'
import { mockBoardAssignees, mockBoardLabels } from '../templates/kanban/mockBoard'
import { KanbanPage, type BoardView } from '../templates/kanban/KanbanPage'
import { OrderDetailPage } from '../templates/orders/OrderDetailPage'
import { OrderListPage } from '../templates/orders/OrderListPage'
import type { OrderListQuery } from '../templates/orders/query'
import { PurchaseDetailPage } from '../templates/purchases/PurchaseDetailPage'
import { PurchaseFormPage } from '../templates/purchases/PurchaseFormPage'
import { PurchaseListPage } from '../templates/purchases/PurchaseListPage'
import type { PurchaseListQuery } from '../templates/purchases/query'
import { mockAssignees, mockScheduleGroups } from '../templates/schedule/mockSchedule'
import { SchedulePage, type ScheduleView } from '../templates/schedule/SchedulePage'
import { getTemplate } from './catalog'
import { getDemoSales } from './demoSales'
import { DEMO_REQUESTER, type DemoData, type DemoStore } from './demoStore'
import { DashboardPage } from './pages/DashboardPage'
import { GalleryHomePage } from './pages/GalleryHomePage'
import { TemplateDetailPage } from './pages/TemplateDetailPage'
import { navigate, parseRoute, paths, useHashPath, type Route } from './router'
import { simulateSave, SIMULATED_LOAD_ERROR, simulationOptions, type Simulation } from './simulation'
import { TopNavLayout } from './TopNavLayout'

/** 목록 화면의 검색·필터 조건. 상세에 다녀와도 유지되도록 앱이 보관한다 (새로고침하면 초기화). */
interface ListQueries {
  orders?: Partial<OrderListQuery>
  inventory?: Partial<StockListQuery>
  purchases?: Partial<PurchaseListQuery>
  schedule?: Partial<ScheduleView>
  board?: Partial<BoardView>
  reportPeriod?: ReportPeriod
}

/** 같은 화면 안에서 선택만 바뀌는 경로(재고 품목·일정 작업·보드 카드 선택)는 같은 화면으로 본다. */
function pageKey(route: Route) {
  return route.name === 'inventory' || route.name === 'schedule' || route.name === 'board' ? route.name : JSON.stringify(route)
}

const DEMO_APPROVAL_NOTE = '데모 시뮬레이션: 권한 확인 없이 누구나 승인·반려할 수 있으며, 승인해도 발주는 만들어지지 않습니다.'

export function App({ store }: { store: DemoStore }) {
  const state = useSyncExternalStore(store.subscribe, store.getState)
  const path = useHashPath()
  const route = parseRoute(path)
  const [simulation, setSimulation] = useState<Simulation>('normal')
  const [listQueries, setListQueries] = useState<ListQueries>({})
  // 다른 화면으로 넘어간 뒤 보여줄 처리 결과 (그 경로를 벗어나면 사라진다)
  const [flash, setFlash] = useState<{ path: string; message: string } | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  // 판매 목업의 기준 시각 (앱을 연 시점)
  const [now] = useState(() => new Date())
  const mainRef = useRef<HTMLElement>(null)

  const currentPageKey = pageKey(route)
  const lastPageKey = useRef(currentPageKey)
  useEffect(() => {
    // 화면이 바뀌면 본문으로 포커스를 옮기고 맨 위로 스크롤한다 (키보드·스크린리더 사용자를 위해).
    // 처음 열 때는 옮기지 않는다: 첫 Tab이 '본문으로 건너뛰기' 링크에 닿아야 한다.
    if (lastPageKey.current === currentPageKey) return
    lastPageKey.current = currentPageKey
    mainRef.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [currentPageKey])

  const isDemo = !['gallery', 'template', 'not-found'].includes(route.name)
  const data: DemoData =
    simulation === 'empty'
      ? { ...state.data, orders: [], stockItems: [], stockMovements: [], purchases: [], tasks: [], cards: [] }
      : state.data
  const sales = simulation === 'empty' ? [] : getDemoSales(now)
  const load = {
    loading: simulation === 'loading',
    error: simulation === 'error' ? SIMULATED_LOAD_ERROR : null,
    onRetry: () => setSimulation('normal'),
  }
  const save = <T,>(fn: () => T) => simulateSave(simulation, fn)
  const go = (href: string, message?: string) => {
    if (message) setFlash({ path: href.replace(/^#/, ''), message })
    navigate(href)
  }
  const remember =
    <K extends keyof ListQueries>(key: K) =>
    (query: NonNullable<ListQueries[K]>) =>
      setListQueries((prev) => ({ ...prev, [key]: query }))

  const navItems: NavItem[] = [
    { label: '템플릿 갤러리', href: paths.gallery(), current: route.name === 'gallery' || route.name === 'template' },
    { label: '대시보드', href: paths.dashboard(), current: route.name === 'dashboard' },
    { label: '주문 관리', href: paths.orders(), current: route.name === 'orders' || route.name === 'order' },
    { label: '상품·재고', href: paths.inventory(), current: route.name === 'inventory' },
    { label: '구매 요청·승인', href: paths.purchases(), current: route.name.startsWith('purchase') },
    { label: '판매 실적', href: paths.reports(), current: route.name === 'reports' },
    { label: '간트 차트', href: paths.schedule(), current: route.name === 'schedule' },
    { label: '칸반 보드', href: paths.board(), current: route.name === 'board' },
  ]

  const demoRoot: BreadcrumbItem = { label: '데모', href: paths.dashboard() }
  let breadcrumb: BreadcrumbItem[]
  let content: ReactNode

  switch (route.name) {
    case 'gallery':
      breadcrumb = [{ label: '템플릿 갤러리' }]
      content = <GalleryHomePage />
      break
    case 'template': {
      const name = getTemplate(route.id).name
      breadcrumb = [
        { label: '템플릿 갤러리', href: paths.gallery() },
        ...(route.tab === 'code'
          ? [{ label: `${name} 템플릿`, href: paths.template(route.id) }, { label: '코드 가져가기' }]
          : [{ label: `${name} 템플릿` }]),
      ]
      content = <TemplateDetailPage id={route.id} tab={route.tab} data={state.data} />
      break
    }
    case 'dashboard':
      breadcrumb = [{ label: '데모' }, { label: '대시보드' }]
      content =
        load.loading || load.error ? (
          <div className="erp-page">
            <PageHeader title="대시보드" />
            <div className="erp-panel">
              {load.loading ? <StateView kind="loading" /> : <StateView kind="error" description={load.error} onRetry={load.onRetry} />}
            </div>
          </div>
        ) : (
          <DashboardPage
            data={data}
            presets={{
              orders: (q) => setListQueries((prev) => ({ ...prev, orders: q })),
              inventory: (q) => setListQueries((prev) => ({ ...prev, inventory: q })),
              purchases: (q) => setListQueries((prev) => ({ ...prev, purchases: q })),
            }}
          />
        )
      break
    case 'orders':
      breadcrumb = [demoRoot, { label: '주문 관리' }]
      content = (
        <OrderListPage
          {...load}
          orders={data.orders}
          onOpenOrder={(id) => go(paths.order(id))}
          initialQuery={listQueries.orders}
          onQueryChange={remember('orders')}
        />
      )
      break
    case 'order':
      breadcrumb = [demoRoot, { label: '주문 관리', href: paths.orders() }, { label: route.orderId }]
      content = (
        <OrderDetailPage
          {...load}
          order={data.orders.find((o) => o.id === route.orderId)}
          onBack={() => go(paths.orders())}
          onChangeStatus={(id, next, note) => save(() => store.changeOrderStatus(id, next, note))}
        />
      )
      break
    case 'inventory':
      breadcrumb = [demoRoot, ...(route.sku ? [{ label: '상품·재고', href: paths.inventory() }, { label: route.sku }] : [{ label: '상품·재고' }])]
      content = (
        <InventoryPage
          {...load}
          items={data.stockItems}
          movements={data.stockMovements}
          selectedSku={route.sku}
          onSelectSku={(sku) => go(paths.inventory(sku))}
          onRegisterMovement={(input) => save(() => void store.registerStockMovement(input))}
          initialQuery={listQueries.inventory}
          onQueryChange={remember('inventory')}
        />
      )
      break
    case 'purchases':
      breadcrumb = [demoRoot, { label: '구매 요청·승인' }]
      content = (
        <PurchaseListPage
          {...load}
          requests={data.purchases}
          onOpenRequest={(id) => go(paths.purchase(id))}
          onCreate={() => go(paths.purchaseNew())}
          initialQuery={listQueries.purchases}
          onQueryChange={remember('purchases')}
        />
      )
      break
    case 'purchase-new':
    case 'purchase-edit': {
      const editId = route.name === 'purchase-edit' ? route.id : undefined
      breadcrumb = [
        demoRoot,
        { label: '구매 요청·승인', href: paths.purchases() },
        ...(editId ? [{ label: editId, href: paths.purchase(editId) }, { label: '수정' }] : [{ label: '새 요청' }]),
      ]
      content = (
        <PurchaseFormPage
          {...load}
          mode={editId ? 'edit' : 'create'}
          request={editId ? data.purchases.find((p) => p.id === editId) : undefined}
          defaultRequester={DEMO_REQUESTER}
          onCancel={() => go(editId ? paths.purchase(editId) : paths.purchases())}
          onSubmit={async (draft, intent) => {
            const id = await save(() => store.savePurchase(draft, { id: editId, submit: intent === 'submit' }))
            const message =
              intent === 'submit'
                ? `${id} 요청을 저장하고 승인 요청했습니다.`
                : `${id} 요청을 작성 중 상태로 저장했습니다. 내용을 확인한 뒤 승인 요청하세요.`
            go(paths.purchase(id), message)
          }}
        />
      )
      break
    }
    case 'purchase':
      breadcrumb = [demoRoot, { label: '구매 요청·승인', href: paths.purchases() }, { label: route.id }]
      content = (
        <PurchaseDetailPage
          {...load}
          request={data.purchases.find((p) => p.id === route.id)}
          onBack={() => go(paths.purchases())}
          onEdit={(id) => go(paths.purchaseEdit(id))}
          onAction={(id, action) => save(() => store.applyPurchaseAction(id, action))}
          approvalNote={DEMO_APPROVAL_NOTE}
        />
      )
      break
    case 'reports':
      breadcrumb = [demoRoot, { label: '판매 실적' }]
      content = (
        <ReportPage
          {...load}
          records={sales}
          monthlyTargets={mockMonthlyTargets}
          initialPeriod={listQueries.reportPeriod}
          onPeriodChange={(reportPeriod) => setListQueries((prev) => ({ ...prev, reportPeriod }))}
        />
      )
      break
    case 'schedule':
      breadcrumb = [
        demoRoot,
        ...(route.taskId ? [{ label: '간트 차트', href: paths.schedule() }, { label: route.taskId }] : [{ label: '간트 차트' }]),
      ]
      content = (
        <SchedulePage
          {...load}
          tasks={data.tasks}
          selectedTaskId={route.taskId}
          onSelectTask={(id) => go(paths.schedule(id))}
          onCreateTask={(draft) => save(() => store.createTask(draft))}
          onUpdateTask={(id, changes) => save(() => store.updateTask(id, changes))}
          onDeleteTask={(id) => save(() => store.deleteTask(id))}
          groups={mockScheduleGroups}
          assignees={mockAssignees}
          initialView={listQueries.schedule}
          onViewChange={remember('schedule')}
        />
      )
      break
    case 'board':
      breadcrumb = [
        demoRoot,
        ...(route.cardId ? [{ label: '칸반 보드', href: paths.board() }, { label: route.cardId }] : [{ label: '칸반 보드' }]),
      ]
      content = (
        <KanbanPage
          {...load}
          cards={data.cards}
          columns={data.boardColumns}
          labels={mockBoardLabels}
          assignees={mockBoardAssignees}
          selectedCardId={route.cardId}
          onSelectCard={(id) => go(paths.board(id))}
          onCreateCard={(draft) => save(() => store.createCard(draft))}
          onUpdateCard={(id, changes) => save(() => store.updateCard(id, changes))}
          onMoveCard={(id, move) => save(() => store.moveCard(id, move))}
          onDeleteCard={(id) => save(() => store.deleteCard(id))}
          onCreateColumn={(title) => save(() => store.createColumn(title))}
          onRenameColumn={(id, title) => save(() => store.renameColumn(id, title))}
          onDeleteColumn={(id, moveTo) => save(() => store.deleteColumn(id, moveTo))}
          onMoveColumn={(id, index) => save(() => store.moveColumn(id, index))}
          initialView={listQueries.board}
          onViewChange={remember('board')}
        />
      )
      break
    case 'not-found':
      breadcrumb = [{ label: '찾을 수 없는 화면' }]
      content = (
        <div className="erp-page">
          <PageHeader title="찾을 수 없는 화면입니다" />
          <div className="erp-panel">
            <StateView
              kind="not-found"
              title="주소에 해당하는 화면이 없습니다"
              description={`요청한 주소: #${path}`}
              action={<LinkButton href={paths.gallery()}>템플릿 갤러리로</LinkButton>}
            />
          </div>
        </div>
      )
      break
  }

  const simulationLabel = simulationOptions.find((o) => o.value === simulation)?.label

  const dataStatus = (
    <StatusBadge
      tone={state.modified ? 'info' : 'neutral'}
      label={state.modified ? '데모 데이터 · 변경됨' : '데모 데이터 · 초기 상태'}
    />
  )
  const simulationSelect = (
    <label className="gal-sim">
      <span>응답 시뮬레이션</span>
      <select
        className="erp-select erp-select--sm"
        value={simulation}
        onChange={(e) => setSimulation(e.target.value as Simulation)}
      >
        {simulationOptions.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
  const resetButton = (
    <Button size="sm" icon="refresh" onClick={() => setResetOpen(true)}>
      데모 데이터 초기화
    </Button>
  )

  const body = (
    <>
      {isDemo && state.persistFailed && (
        <div className="gal-banner">
          <Notice tone="warning" title="브라우저 저장소에 쓸 수 없습니다">
            지금 바꾼 내용은 화면에만 반영되며, 새로고침하면 사라집니다.
          </Notice>
        </div>
      )}
      {isDemo && simulation !== 'normal' && (
        <div className="gal-banner">
          <Notice tone="info" title={`응답 시뮬레이션 중: ${simulationLabel}`}>
            {simulation === 'save-error'
              ? '저장 버튼을 누르면 실패 응답을 돌려줍니다. 데이터는 바뀌지 않습니다.'
              : '목록·상세 화면이 이 상태로 보입니다.'}{' '}
            상단에서 ‘정상 응답’으로 바꾸면 돌아옵니다.
          </Notice>
        </div>
      )}
      {flash && flash.path === path && (
        <div className="gal-banner">
          <Notice key={flash.message} tone="success" live focusOnMount onDismiss={() => setFlash(null)}>
            {flash.message}
          </Notice>
        </div>
      )}
      {content}
      <ConfirmDialog
        open={resetOpen}
        title="데모 데이터를 초기화할까요?"
        confirmLabel="초기화"
        tone="danger"
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          store.reset()
          setResetOpen(false)
          setFlash({ path, message: '데모 데이터를 처음 목업 상태로 되돌렸습니다.' })
        }}
      >
        <p>
          이 브라우저에 저장된 주문 상태 변경, 입고·출고, 구매 요청, 일정과 보드 카드 변경 내용을 모두 지우고 처음 목업 데이터로 되돌립니다. 되돌린
          뒤에는 지운 변경 내용을 복구할 수 없습니다.
        </p>
      </ConfirmDialog>
    </>
  )

  // 모든 화면이 같은 상단 메뉴와 다크/라이트 테마를 쓴다. 갤러리 첫 화면만 위치 표시 줄이 없다.
  return (
    <TopNavLayout
      navItems={navItems}
      mainRef={mainRef}
      variant={route.name === 'gallery' ? 'home' : 'demo'}
      bar={
        route.name !== 'gallery' && (
          <>
            <Breadcrumb items={breadcrumb} />
            {isDemo && (
              <>
                {dataStatus}
                <div className="gal-demobar__controls">
                  {simulationSelect}
                  {resetButton}
                </div>
              </>
            )}
          </>
        )
      }
    >
      {body}
    </TopNavLayout>
  )
}
