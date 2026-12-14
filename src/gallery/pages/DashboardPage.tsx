import { LinkButton } from '../../ui-kit/Button'
import { formatCurrency, formatDateTime, formatNumber } from '../../ui-kit/locale'
import { Metric, MetricGroup } from '../../ui-kit/Metric'
import { Panel } from '../../ui-kit/Panel'
import { PageHeader } from '../../ui-kit/PageHeader'
import { StatusBadge } from '../../ui-kit/StatusBadge'
import { stockRatio, type StockListQuery } from '../../templates/inventory/query'
import { countStockLevels, getStockLevel, stockLevelMeta } from '../../templates/inventory/stock'
import { countOrdersByStatus, type OrderListQuery } from '../../templates/orders/query'
import { orderStatusMeta } from '../../templates/orders/status'
import { countPurchasesByStatus, type PurchaseListQuery } from '../../templates/purchases/query'
import { purchaseStatusMeta, purchaseTotal } from '../../templates/purchases/workflow'
import type { DemoData } from '../demoStore'
import { paths } from '../router'

export interface ListPresets {
  orders: (query: Partial<OrderListQuery>) => void
  inventory: (query: Partial<StockListQuery>) => void
  purchases: (query: Partial<PurchaseListQuery>) => void
}

/** 데모의 출발점. 모든 숫자는 목업 데이터에서 바로 계산하며, 누르면 해당 조건의 목록이 열린다. */
export function DashboardPage({ data, presets }: { data: DemoData; presets: ListPresets }) {
  const orders = countOrdersByStatus(data.orders)
  const stock = countStockLevels(data.stockItems)
  const purchases = countPurchasesByStatus(data.purchases)

  const critical = data.stockItems
    .filter((i) => getStockLevel(i) !== 'ok')
    .sort((a, b) => stockRatio(a) - stockRatio(b))
    .slice(0, 5)
  const waiting = data.purchases.filter((p) => p.status === 'submitted').slice(0, 5)
  const toShip = data.orders.filter((o) => o.status === 'paid').slice(0, 5)

  return (
    <div className="erp-page">
      <PageHeader
        title="대시보드"
        description="목업 데이터에서 계산한 처리할 일입니다. 숫자를 누르면 그 조건으로 걸러진 목록이 열립니다."
      />
      <div className="gal-dashboard">
        <Panel title="주문" actions={<LinkButton href={paths.orders()} size="sm">주문 관리</LinkButton>}>
          <div className="erp-stack">
            <MetricGroup label="주문 상태별 건수">
              {(['pending', 'paid', 'preparing', 'shipped'] as const).map((s) => (
                <Metric
                  key={s}
                  label={orderStatusMeta[s].label}
                  value={formatNumber(orders[s])}
                  tone={s === 'paid' && orders.paid > 0 ? 'warning' : 'default'}
                  hint={s === 'paid' ? '출고 준비 필요' : undefined}
                  href={paths.orders()}
                  onClick={() => presets.orders({ status: s })}
                />
              ))}
            </MetricGroup>
            <div>
              <h3 className="gal-dash__subtitle">결제 완료 — 출고 준비할 주문</h3>
              {toShip.length === 0 ? (
                <p className="erp-muted">출고를 기다리는 주문이 없습니다.</p>
              ) : (
                <ul className="gal-dash__list">
                  {toShip.map((o) => (
                    <li key={o.id}>
                      <a href={paths.order(o.id)} className="erp-mono">
                        {o.id}
                      </a>
                      <span>{o.customerName}</span>
                      <span className="erp-num">{formatCurrency(o.totalAmount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Panel>

        <Panel title="재고" actions={<LinkButton href={paths.inventory()} size="sm">상품·재고</LinkButton>}>
          <div className="erp-stack">
            <MetricGroup label="재고 수준별 품목 수">
              <Metric
                label="안전재고 미만"
                value={formatNumber(stock.low + stock.out)}
                tone={stock.low + stock.out > 0 ? 'warning' : 'default'}
                hint="부족 + 품절"
                href={paths.inventory()}
                onClick={() => presets.inventory({ level: 'below' })}
              />
              <Metric
                label="품절"
                value={formatNumber(stock.out)}
                tone={stock.out > 0 ? 'danger' : 'default'}
                href={paths.inventory()}
                onClick={() => presets.inventory({ level: 'out' })}
              />
              <Metric
                label="전체 품목"
                value={formatNumber(data.stockItems.length)}
                href={paths.inventory()}
                onClick={() => presets.inventory({ level: 'all' })}
              />
            </MetricGroup>
            <div>
              <h3 className="gal-dash__subtitle">재고율이 낮은 품목</h3>
              {critical.length === 0 ? (
                <p className="erp-muted">안전재고보다 적은 품목이 없습니다.</p>
              ) : (
                <ul className="gal-dash__list">
                  {critical.map((i) => (
                    <li key={i.sku}>
                      <a href={paths.inventory(i.sku)} className="erp-mono">
                        {i.sku}
                      </a>
                      <span className="erp-truncate">{i.name}</span>
                      <span className="gal-dash__end">
                        <span className="erp-num">
                          {formatNumber(i.quantity)} / {formatNumber(i.safetyStock)}
                        </span>
                        <StatusBadge {...stockLevelMeta[getStockLevel(i)]} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Panel>

        <Panel title="구매 요청" actions={<LinkButton href={paths.purchases()} size="sm">구매 요청</LinkButton>}>
          <div className="erp-stack">
            <MetricGroup label="구매 요청 상태별 건수">
              {(['submitted', 'draft', 'rejected'] as const).map((s) => (
                <Metric
                  key={s}
                  label={purchaseStatusMeta[s].label}
                  value={formatNumber(purchases[s])}
                  tone={s === 'submitted' && purchases.submitted > 0 ? 'warning' : 'default'}
                  hint={s === 'submitted' ? '결재 필요' : undefined}
                  href={paths.purchases()}
                  onClick={() => presets.purchases({ status: s })}
                />
              ))}
            </MetricGroup>
            <div>
              <h3 className="gal-dash__subtitle">승인 대기 중인 요청</h3>
              {waiting.length === 0 ? (
                <p className="erp-muted">승인을 기다리는 요청이 없습니다.</p>
              ) : (
                <ul className="gal-dash__list">
                  {waiting.map((p) => (
                    <li key={p.id}>
                      <a href={paths.purchase(p.id)} className="erp-mono">
                        {p.id}
                      </a>
                      <span className="erp-truncate">{p.title}</span>
                      <span className="gal-dash__end">
                        <span className="erp-num">{formatCurrency(purchaseTotal(p.lines))}</span>
                        <span className="erp-muted">{formatDateTime(p.updatedAt)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Panel>
      </div>
    </div>
  )
}
