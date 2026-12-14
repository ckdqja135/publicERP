import { useState, type ReactNode } from 'react'
import { LinkButton } from '../../ui-kit/Button'
import { Icon, type IconName } from '../../ui-kit/Icon'
import { formatCurrency, formatNumber } from '../../ui-kit/locale'
import { Metric, MetricGroup } from '../../ui-kit/Metric'
import { PageHeader } from '../../ui-kit/PageHeader'
import { Panel } from '../../ui-kit/Panel'
import { StatusBadge } from '../../ui-kit/StatusBadge'
import { stockRatio, type StockListQuery } from '../../templates/inventory/query'
import { countStockLevels, getStockLevel, movementTypeMeta, stockLevelMeta } from '../../templates/inventory/stock'
import { countOrdersByStatus, type OrderListQuery } from '../../templates/orders/query'
import { orderStatusMeta } from '../../templates/orders/status'
import { countPurchasesByStatus, type PurchaseListQuery } from '../../templates/purchases/query'
import { purchaseStatusMeta, purchaseTotal } from '../../templates/purchases/workflow'
import {
  budgetUsage,
  dailySales,
  formatManWon,
  ordersByChannel,
  recentActivity,
  recentTime,
  salesAxis,
  shortDate,
} from '../dashboardStats'
import type { DemoData } from '../demoStore'
import { paths } from '../router'

export interface ListPresets {
  orders: (query: Partial<OrderListQuery>) => void
  inventory: (query: Partial<StockListQuery>) => void
  purchases: (query: Partial<PurchaseListQuery>) => void
}

/** 진행 중인 주문 단계. 비율 막대의 색 순서(--gal-p1~4)와 같다. */
const ORDER_STEPS = ['pending', 'paid', 'preparing', 'shipped'] as const
/** 예산 집행률이 이 값 이상이면 경고로 표시한다. */
const BUDGET_WARNING = 0.9

interface DashPanelProps {
  icon: IconName
  title: string
  /** 제목 오른쪽 (목록 링크나 집계 기간) */
  aside?: ReactNode
  wide?: boolean
  children: ReactNode
}

function DashPanel({ icon, title, aside, wide, children }: DashPanelProps) {
  return (
    <Panel
      className={wide ? 'gal-dash__wide' : undefined}
      title={
        <>
          <span className="gal-dash__icon">
            <Icon name={icon} size={17} />
          </span>
          {title}
        </>
      }
      actions={aside}
    >
      {children}
    </Panel>
  )
}

function MoreLink({ href, children }: { href: string; children: string }) {
  return (
    <LinkButton href={href} variant="ghost" size="sm">
      {children}
      <Icon name="chevronRight" size={13} />
    </LinkButton>
  )
}

/** 데모의 출발점. 모든 숫자는 목업 데이터에서 바로 계산하며, 누르면 해당 조건의 목록이 열린다. */
export function DashboardPage({ data, presets }: { data: DemoData; presets: ListPresets }) {
  // 오늘·어제와 최근 N일의 기준 시각. 화면을 열 때 한 번 정한다.
  const [now] = useState(() => new Date())
  const orders = countOrdersByStatus(data.orders)
  const stock = countStockLevels(data.stockItems)
  const purchases = countPurchasesByStatus(data.purchases)
  const inProgress = ORDER_STEPS.reduce((sum, s) => sum + orders[s], 0)

  const critical = data.stockItems
    .filter((i) => getStockLevel(i) !== 'ok')
    .sort((a, b) => stockRatio(a) - stockRatio(b))
    .slice(0, 5)
  const waiting = data.purchases.filter((p) => p.status === 'submitted').slice(0, 5)
  const toShip = data.orders.filter((o) => o.status === 'paid').slice(0, 5)

  const sales = dailySales(data.orders, now)
  const salesTotal = sales.reduce((sum, d) => sum + d.amount, 0)
  const best = sales.reduce((a, b) => (b.amount > a.amount ? b : a))
  const ticks = salesAxis(best.amount)
  const axisTop = ticks.at(-1) ?? 1
  const today = sales.at(-1)?.dateKey ?? ''

  const channels = ordersByChannel(data.orders, now)
  const channelTotal = channels.reduce((sum, c) => sum + c.count, 0)
  const channelMax = channels[0]?.count ?? 0

  const itemBySku = new Map(data.stockItems.map((i) => [i.sku, i]))
  const movements = [...data.stockMovements].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5)
  const budgets = budgetUsage(data.purchases, now)
  const activity = recentActivity(data)

  return (
    <div className="erp-page gal-dash">
      <PageHeader
        title="대시보드"
        description="목업 데이터에서 계산한 처리할 일입니다. 숫자를 누르면 그 조건으로 걸러진 목록이 열립니다."
      />
      <div className="gal-dash__grid">
        <DashPanel icon="cart" title="주문" aside={<MoreLink href={paths.orders()}>주문 관리</MoreLink>}>
          <div className="gal-dash__block">
            <div className="gal-dash__metrics gal-dash__metrics--legend">
              <MetricGroup label="주문 상태별 건수">
                {ORDER_STEPS.map((s) => (
                  <Metric
                    key={s}
                    label={orderStatusMeta[s].label}
                    value={formatNumber(orders[s])}
                    tone={s === 'paid' && orders.paid > 0 ? 'warning' : 'default'}
                    href={paths.orders()}
                    onClick={() => presets.orders({ status: s })}
                  />
                ))}
              </MetricGroup>
            </div>
            <div
              className={inProgress > 0 ? 'gal-dash__stack' : 'gal-dash__stack gal-dash__stack--empty'}
              role="img"
              aria-label={`진행 중 주문 ${inProgress}건: ${ORDER_STEPS.map((s) => `${orderStatusMeta[s].label} ${orders[s]}`).join(', ')}`}
            >
              {ORDER_STEPS.filter((s) => orders[s] > 0).map((s) => (
                <span key={s} className={`gal-dash__seg gal-dash__seg--${s}`} style={{ flexGrow: orders[s] }} />
              ))}
            </div>
            <p className="gal-dash__note">
              진행 중 {formatNumber(inProgress)}건
              {orders.paid > 0 && ` · 결제 완료 ${formatNumber(orders.paid)}건은 출고 준비가 필요합니다`}
            </p>
          </div>
          <div className="gal-dash__block">
            <h3 className="gal-dash__subtitle">결제 완료 — 출고 준비할 주문</h3>
            {toShip.length === 0 ? (
              <p className="erp-muted">출고를 기다리는 주문이 없습니다.</p>
            ) : (
              <table className="gal-dash__table">
                <thead>
                  <tr>
                    <th scope="col">주문번호</th>
                    <th scope="col">고객</th>
                    <th scope="col" className="gal-dash__end">
                      결제 금액
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {toShip.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <a className="gal-dash__link erp-mono" href={paths.order(o.id)}>
                          {o.id}
                        </a>
                      </td>
                      <td>{o.customerName}</td>
                      <td className="gal-dash__end erp-num">{formatCurrency(o.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </DashPanel>

        <DashPanel icon="box" title="재고" aside={<MoreLink href={paths.inventory()}>상품·재고</MoreLink>}>
          <div className="gal-dash__metrics">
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
                hint="입고 필요"
                href={paths.inventory()}
                onClick={() => presets.inventory({ level: 'out' })}
              />
              <Metric
                label="전체 품목"
                value={formatNumber(data.stockItems.length)}
                hint="SKU"
                href={paths.inventory()}
                onClick={() => presets.inventory({ level: 'all' })}
              />
            </MetricGroup>
          </div>
          <div className="gal-dash__block">
            <h3 className="gal-dash__subtitle">재고율이 낮은 품목</h3>
            {critical.length === 0 ? (
              <p className="erp-muted">안전재고보다 적은 품목이 없습니다.</p>
            ) : (
              <table className="gal-dash__table">
                <thead>
                  <tr>
                    <th scope="col">품목</th>
                    <th scope="col">현재 / 안전</th>
                    <th scope="col" className="gal-dash__end">
                      상태
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {critical.map((i) => {
                    const level = getStockLevel(i)
                    return (
                      <tr key={i.sku}>
                        <td>
                          <span className="gal-dash__name">{i.name}</span>
                          <a className="gal-dash__link gal-dash__sub erp-mono" href={paths.inventory(i.sku)}>
                            {i.sku}
                          </a>
                        </td>
                        <td>
                          <span className="erp-num">
                            {formatNumber(i.quantity)} / {formatNumber(i.safetyStock)}
                          </span>
                          <span className={`gal-dash__track gal-dash__track--${level}`} aria-hidden="true">
                            <span style={{ width: `${Math.min(stockRatio(i), 1) * 100}%` }} />
                          </span>
                        </td>
                        <td className="gal-dash__end">
                          <StatusBadge {...stockLevelMeta[level]} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </DashPanel>

        <DashPanel icon="file" title="구매 요청" aside={<MoreLink href={paths.purchases()}>구매 요청</MoreLink>}>
          <div className="gal-dash__metrics">
            <MetricGroup label="구매 요청 상태별 건수">
              {(['submitted', 'draft', 'rejected'] as const).map((s) => (
                <Metric
                  key={s}
                  label={purchaseStatusMeta[s].label}
                  value={formatNumber(purchases[s])}
                  tone={s === 'submitted' && purchases.submitted > 0 ? 'warning' : 'default'}
                  hint={{ submitted: '결재 필요', draft: '임시 저장', rejected: '재작성 대기' }[s]}
                  href={paths.purchases()}
                  onClick={() => presets.purchases({ status: s })}
                />
              ))}
            </MetricGroup>
          </div>
          <div className="gal-dash__block">
            <h3 className="gal-dash__subtitle">승인 대기 중인 요청</h3>
            {waiting.length === 0 ? (
              <p className="erp-muted">승인을 기다리는 요청이 없습니다.</p>
            ) : (
              <table className="gal-dash__table">
                <thead>
                  <tr>
                    <th scope="col">요청</th>
                    <th scope="col" className="gal-dash__end">
                      금액
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {waiting.map((p) => {
                    const t = recentTime(p.updatedAt, now)
                    return (
                      <tr key={p.id}>
                        <td>
                          <span className="gal-dash__name">{p.title}</span>
                          <span className="gal-dash__sub">
                            <a className="gal-dash__link erp-mono" href={paths.purchase(p.id)}>
                              {p.id}
                            </a>
                            <span className="erp-num">
                              {t.day} {t.time}
                            </span>
                          </span>
                        </td>
                        <td className="gal-dash__end gal-dash__strong erp-num">{formatCurrency(purchaseTotal(p.lines))}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        </DashPanel>

        <DashPanel icon="barChart" title="매출 추이" wide aside={<span className="gal-dash__aside">최근 14일 결제 금액</span>}>
          <dl className="gal-dash__figures">
            <div>
              <dt>합계</dt>
              <dd className="gal-dash__hero">{formatManWon(salesTotal)}</dd>
            </div>
            <div>
              <dt>일 평균</dt>
              <dd>{formatManWon(Math.round(salesTotal / sales.length))}</dd>
            </div>
            <div>
              <dt>최고일</dt>
              <dd>{best.amount > 0 ? `${shortDate(best.dateKey)}. · ${formatManWon(best.amount)}` : '—'}</dd>
            </div>
          </dl>
          <div
            className="gal-chart"
            role="img"
            aria-label={`최근 14일 일별 결제 금액 막대 차트. 합계 ${formatManWon(salesTotal)}${best.amount > 0 ? `, 최고 ${shortDate(best.dateKey)}. ${formatManWon(best.amount)}` : ''}`}
          >
            <div className="gal-chart__ticks erp-num" aria-hidden="true">
              {ticks.map((t) => (
                <span key={t} style={{ bottom: `${(t / axisTop) * 100}%` }}>
                  {t === 0 ? '0' : `${formatNumber(t / 10_000)}만`}
                </span>
              ))}
            </div>
            <div className="gal-chart__body">
              <div className="gal-chart__plot">
                <div className="gal-chart__grid" aria-hidden="true">
                  {ticks.map((t) => (
                    <span key={t} style={{ bottom: `${(t / axisTop) * 100}%` }} />
                  ))}
                </div>
                <div className="gal-chart__bars">
                  {sales.map((d) => (
                    <div key={d.dateKey} className="gal-chart__col">
                      <span className="gal-chart__tip">
                        <strong>{formatCurrency(d.amount)}</strong> {shortDate(d.dateKey)}.{d.dateKey === today && ' (집계 중)'}
                      </span>
                      <span
                        className={d.dateKey === today ? 'gal-chart__bar gal-chart__bar--partial' : 'gal-chart__bar'}
                        style={{ height: `${(d.amount / axisTop) * 100}%` }}
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="gal-chart__labels erp-num" aria-hidden="true">
                {sales.map((d) => (
                  <span key={d.dateKey}>{shortDate(d.dateKey)}</span>
                ))}
              </div>
            </div>
          </div>
          <p className="gal-dash__note">
            결제 대기·취소 주문은 빼고 주문일 기준으로 합칩니다. 오늘({shortDate(today)}.)은 집계 중이라 흐리게 표시합니다.
          </p>
          <details className="gal-dash__details">
            <summary>일별 금액 표로 보기</summary>
            <table className="gal-dash__table">
              <thead>
                <tr>
                  <th scope="col">날짜</th>
                  <th scope="col" className="gal-dash__end">
                    결제 금액
                  </th>
                </tr>
              </thead>
              <tbody>
                {sales.map((d) => (
                  <tr key={d.dateKey}>
                    <td className="erp-num">
                      {shortDate(d.dateKey)}.{d.dateKey === today && ' (집계 중)'}
                    </td>
                    <td className="gal-dash__end erp-num">{formatCurrency(d.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </DashPanel>

        <DashPanel icon="list" title="채널별 주문" aside={<span className="gal-dash__aside">최근 30일</span>}>
          <p className="gal-dash__figure">
            <span>전체 주문</span>
            <strong>{formatNumber(channelTotal)}건</strong>
          </p>
          {channels.length === 0 ? (
            <p className="erp-muted">최근 30일 동안 접수된 주문이 없습니다.</p>
          ) : (
            <ul className="gal-dash__bars">
              {channels.map((c) => (
                <li key={c.channel}>
                  <span className="gal-dash__bar-head">
                    <span>{c.channel}</span>
                    <span className="gal-dash__strong erp-num">{formatNumber(c.count)}건</span>
                    <span className="gal-dash__share erp-num">{Math.round((c.count / channelTotal) * 100)}%</span>
                  </span>
                  <span className="gal-dash__track gal-dash__track--bar" aria-hidden="true">
                    <span style={{ width: `${(c.count / channelMax) * 100}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DashPanel>

        <DashPanel icon="swap" title="최근 입출고" aside={<span className="gal-dash__aside">최근 5건</span>}>
          {movements.length === 0 ? (
            <p className="erp-muted">입고·출고 기록이 없습니다.</p>
          ) : (
            <table className="gal-dash__table">
              <thead>
                <tr>
                  <th scope="col">시간</th>
                  <th scope="col">내용</th>
                  <th scope="col" className="gal-dash__end">
                    수량
                  </th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => {
                  const t = recentTime(m.at, now)
                  const meta = movementTypeMeta[m.type]
                  return (
                    <tr key={m.id}>
                      <td>
                        <span className="gal-dash__sub">{t.day}</span>
                        <span className="erp-num">{t.time}</span>
                      </td>
                      <td>
                        <span className={`gal-dash__move gal-dash__tone--${meta.tone}`}>
                          <Icon name={m.type === 'in' ? 'inbound' : 'outbound'} size={12} />
                          {meta.label}
                        </span>
                        <span className="gal-dash__name">{itemBySku.get(m.sku)?.name ?? m.sku}</span>
                      </td>
                      <td className="gal-dash__end gal-dash__strong erp-num">
                        {m.type === 'in' ? '+' : '−'}
                        {formatNumber(m.quantity)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </DashPanel>

        <DashPanel icon="card" title="부서별 구매 예산" aside={<span className="gal-dash__aside">최근 30일 집행률</span>}>
          <ul className="gal-dash__bars gal-dash__bars--loose">
            {budgets.map((b) => {
              const percent = Math.round(b.rate * 100)
              const warning = b.rate >= BUDGET_WARNING
              return (
                <li key={b.department} className={warning ? 'gal-dash__tone--warning' : undefined}>
                  <span className="gal-dash__bar-head">
                    <span>{b.department}</span>
                    <span className={warning ? 'gal-dash__rate gal-dash__rate--warning' : 'gal-dash__rate'}>
                      {warning && <Icon name="alert" size={12} />}
                      {percent}%{warning && <span className="erp-visually-hidden"> (경고)</span>}
                    </span>
                  </span>
                  <span className="gal-dash__track gal-dash__track--bar" aria-hidden="true">
                    <span style={{ width: `${Math.min(percent, 100)}%` }} />
                  </span>
                  <span className="gal-dash__sub erp-num">
                    {formatCurrency(b.approved)} / {formatCurrency(b.budget)}
                    {b.waiting > 0 && ` · 승인 대기 ${formatCurrency(b.waiting)}`}
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="gal-dash__note">승인된 구매 요청 금액 기준이며, 90% 이상이면 경고로 표시합니다. 예산은 데모용 값입니다.</p>
        </DashPanel>

        <DashPanel icon="clock" title="최근 활동">
          {activity.length === 0 ? (
            <p className="erp-muted">최근 활동이 없습니다.</p>
          ) : (
            <ol className="gal-dash__feed">
              {activity.map((a) => {
                const t = recentTime(a.at, now)
                return (
                  <li key={`${a.area}-${a.at}-${a.label}-${a.link?.label}`} className={`gal-dash__tone--${a.tone}`}>
                    <span className="gal-dash__dot" aria-hidden="true" />
                    <span className="gal-dash__feed-text">
                      <span>
                        {a.label}
                        {a.link && (
                          <>
                            {' '}
                            <a className="gal-dash__link erp-mono" href={a.link.href}>
                              {a.link.label}
                            </a>
                          </>
                        )}
                        {a.detail && ` ${a.detail}`}
                      </span>
                      <span className="gal-dash__sub erp-num">
                        {t.day} {t.time} · {a.area}
                      </span>
                    </span>
                  </li>
                )
              })}
            </ol>
          )}
        </DashPanel>
      </div>
    </div>
  )
}
