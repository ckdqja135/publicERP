import type { TemplateId } from './router'

/**
 * 갤러리 첫 화면의 템플릿별 화면 구성 그림 (실제 화면이 아니라 배치를 단순화한 장식).
 * 같은 내용이 옆에 글로 있으므로 스크린리더에서는 숨긴다.
 */
export function TemplateSketch({ id }: { id: TemplateId }) {
  return (
    <div className="gal-tpl__preview" aria-hidden="true">
      {id === 'orders' && <OrdersSketch />}
      {id === 'inventory' && <InventorySketch />}
      {id === 'purchases' && <PurchasesSketch />}
      {id === 'charts' && <ChartsSketch />}
      {id === 'schedule' && <ScheduleSketch />}
      {id === 'kanban' && <KanbanSketch />}
    </div>
  )
}

const orderRowTones = [
  'warning',
  'info',
  'warning',
  'success',
  'danger',
  'info',
  'success',
  'warning',
  'info',
  'success',
  'danger',
] as const

function OrdersSketch() {
  return (
    <div className="gal-sketch">
      <div className="gal-sketch__line">
        <span className="gal-sk gal-sk--strong" style={{ width: 80 }} />
        <span className="gal-sketch__box gal-sketch__push" style={{ width: 140 }} />
        <span className="gal-sketch__box gal-sketch__box--dark" style={{ width: 60 }} />
      </div>
      <div className="gal-sketch__line">
        <span className="gal-sketch__chip gal-sketch__chip--on" />
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="gal-sketch__chip" />
        ))}
      </div>
      <div className="gal-sketch__row gal-sketch__row--head">
        <span className="gal-sk" style={{ width: '14%' }} />
        <span className="gal-sk" style={{ width: 42 }} />
        <span className="gal-sk" style={{ width: '14%' }} />
        <span className="gal-sk gal-sk--fill" />
        <span className="gal-sk" style={{ width: '10%' }} />
      </div>
      {orderRowTones.map((tone, i) => (
        <div key={i} className="gal-sketch__row">
          <span className="gal-sk" style={{ width: '14%' }} />
          <span className={`gal-sketch__pill gal-sketch__pill--${tone}`} />
          <span className="gal-sk" style={{ width: '14%' }} />
          <span className="gal-sk gal-sk--fill" />
          <span className="gal-sk gal-sk--strong" style={{ width: '10%' }} />
        </div>
      ))}
    </div>
  )
}

const stockTiles = [
  { tone: '', width: 36 },
  { tone: 'warning', width: 24 },
  { tone: 'danger', width: 20 },
  { tone: '', width: 30 },
]

const stockRows = [
  { level: 'low', fill: 22 },
  { level: 'out', fill: 10 },
  { level: 'ok', fill: 72 },
  { level: 'low', fill: 36 },
  { level: 'ok', fill: 88 },
  { level: 'ok', fill: 64 },
  { level: 'low', fill: 28 },
  { level: 'ok', fill: 80 },
] as const

function InventorySketch() {
  return (
    <div className="gal-sketch">
      <div className="gal-sketch__split">
        <div className="gal-sketch__col">
          <div className="gal-sketch__tiles">
            {stockTiles.map((tile, i) => (
              <span key={i} className={tile.tone ? `gal-sketch__tile gal-sketch__tile--${tile.tone}` : 'gal-sketch__tile'}>
                <span className="gal-sk" style={{ width: '55%' }} />
                <span className="gal-sk gal-sk--strong gal-sk--num" style={{ width: `${tile.width}%` }} />
              </span>
            ))}
          </div>
          <div className="gal-sketch__line">
            <span className="gal-sketch__box gal-sk--fill" />
            <span className="gal-sketch__box" style={{ width: 90 }} />
            <span className="gal-sketch__box" style={{ width: 90 }} />
          </div>
          {stockRows.map((row, i) => (
            <div key={i} className={row.level === 'out' ? 'gal-sketch__row gal-sketch__row--alert' : 'gal-sketch__row'}>
              <span className="gal-sk" style={{ width: '16%' }} />
              <span className="gal-sk gal-sk--fill" />
              <span className="gal-sk gal-sk--strong" style={{ width: '8%' }} />
              <span className={`gal-sketch__meter gal-sketch__meter--${row.level}`}>
                <span style={{ width: `${row.fill}%` }} />
              </span>
            </div>
          ))}
        </div>
        <div className="gal-sketch__aside" style={{ width: '32%' }}>
          <span className="gal-sk gal-sk--strong gal-sk--title" style={{ width: '70%' }} />
          <span className="gal-sk" style={{ width: '40%' }} />
          <span className="gal-sketch__tiles gal-sketch__tiles--gap">
            <span className="gal-sketch__tile">
              <span className="gal-sk" style={{ width: '60%' }} />
              <span className="gal-sk gal-sk--strong gal-sk--big gal-sk--warning" style={{ width: '40%' }} />
            </span>
            <span className="gal-sketch__tile">
              <span className="gal-sk" style={{ width: '60%' }} />
              <span className="gal-sk gal-sk--strong gal-sk--big" style={{ width: '40%' }} />
            </span>
          </span>
          <span className="gal-sketch__meter gal-sketch__meter--low gal-sketch__meter--full">
            <span style={{ width: '30%' }} />
          </span>
          <span className="gal-sketch__note" />
          <span className="gal-sketch__buttons">
            <span className="gal-sketch__btn--dark" />
            <span />
          </span>
          <span className="gal-sk" style={{ width: '85%' }} />
          <span className="gal-sk" style={{ width: '60%' }} />
          <span className="gal-sk" style={{ width: '72%' }} />
        </div>
      </div>
    </div>
  )
}

function PurchasesSketch() {
  return (
    <div className="gal-sketch">
      <div className="gal-sketch__line">
        <span className="gal-sk gal-sk--strong gal-sk--title" style={{ width: 160 }} />
        <span className="gal-sketch__pill gal-sketch__pill--warning" style={{ width: 44 }} />
        <span className="gal-sketch__box gal-sketch__push" style={{ width: 70 }} />
      </div>
      <div className="gal-sketch__steps">
        <span className="gal-sketch__step gal-sketch__step--done" />
        <span className="gal-sk" style={{ width: 40 }} />
        <span className="gal-sketch__step-line gal-sketch__step-line--done" />
        <span className="gal-sketch__step gal-sketch__step--current" />
        <span className="gal-sk gal-sk--strong" style={{ width: 48 }} />
        <span className="gal-sketch__step-line" />
        <span className="gal-sketch__step" />
        <span className="gal-sk" style={{ width: 32 }} />
      </div>
      <div className="gal-sketch__split">
        <div className="gal-sketch__col">
          <div className="gal-sketch__fields">
            {[80, 60, 70, 64, 44].map((width) => (
              <span key={width} className="gal-sketch__field">
                <span className="gal-sk" style={{ width: '50%' }} />
                <span className="gal-sk gal-sk--strong" style={{ width: `${width}%` }} />
              </span>
            ))}
          </div>
          <div className="gal-sketch__row gal-sketch__row--head">
            <span className="gal-sk" style={{ width: '26%' }} />
            <span className="gal-sk gal-sk--fill" />
            <span className="gal-sk" style={{ width: '10%' }} />
            <span className="gal-sk" style={{ width: '16%' }} />
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} className="gal-sketch__row">
              <span className="gal-sk" style={{ width: '26%' }} />
              <span className="gal-sk gal-sk--fill" />
              <span className="gal-sk" style={{ width: '10%' }} />
              <span className="gal-sk gal-sk--strong" style={{ width: '16%' }} />
            </div>
          ))}
          <div className="gal-sketch__line gal-sketch__line--end">
            <span className="gal-sk" style={{ width: 50 }} />
            <span className="gal-sketch__total" />
          </div>
        </div>
        <div className="gal-sketch__aside" style={{ width: '34%' }}>
          <span className="gal-sk gal-sk--strong gal-sk--title" style={{ width: '46%' }} />
          <span className="gal-sk" style={{ width: '30%' }} />
          <span className="gal-sketch__textarea" />
          <span className="gal-sketch__buttons gal-sketch__buttons--lg">
            <span className="gal-sketch__btn--danger" />
            <span className="gal-sketch__btn--primary" />
          </span>
          <span className="gal-sk gal-sk--strong gal-sketch__gap-top" style={{ width: '40%' }} />
          <span className="gal-sketch__event">
            <span className="gal-sketch__dot" />
            <span className="gal-sk gal-sk--fill" />
          </span>
          <span className="gal-sketch__event">
            <span className="gal-sketch__dot gal-sketch__dot--current" />
            <span className="gal-sk gal-sk--fill" />
          </span>
        </div>
      </div>
    </div>
  )
}

const kpiTiles = [42, 30, 36, 24]
// 선 차트 그림의 두 선 (가로 0~100, 세로 0~40, 위가 0)
const sketchLine = 'M0,30 L12,27 L24,29 L36,22 L48,24 L60,17 L72,19 L84,12 L100,8'
const sketchLinePrev = 'M0,33 L12,32 L24,31 L36,29 L48,30 L60,26 L72,27 L84,23 L100,21'
const stackedBars = [
  [10, 8, 6],
  [12, 7, 6],
  [11, 9, 7],
  [14, 9, 8],
  [13, 11, 8],
  [16, 12, 9],
]
const rankBars = [92, 70, 54, 38, 22]

function ChartsSketch() {
  return (
    <div className="gal-sketch">
      <div className="gal-sketch__line">
        <span className="gal-sk gal-sk--strong gal-sk--title" style={{ width: 110 }} />
        <span className="gal-sketch__chip gal-sketch__chip--on gal-sketch__push" />
        <span className="gal-sketch__chip" />
        <span className="gal-sketch__chip" />
      </div>
      <div className="gal-sketch__tiles">
        {kpiTiles.map((width, i) => (
          <span key={width} className="gal-sketch__tile">
            <span className="gal-sk" style={{ width: '50%' }} />
            <span className="gal-sk gal-sk--strong gal-sk--big" style={{ width: `${width + 30}%` }} />
            <span className={i === 3 ? 'gal-sketch__delta gal-sketch__delta--down' : 'gal-sketch__delta'} />
          </span>
        ))}
      </div>
      <div className="gal-sketch__split">
        <div className="gal-sketch__col gal-sketch__card">
          <span className="gal-sk gal-sk--strong" style={{ width: '30%' }} />
          <svg className="gal-sketch__chart" viewBox="0 0 100 40" preserveAspectRatio="none">
            <path d={`${sketchLine} L100,40 L0,40 Z`} className="gal-sketch__area" />
            <path d={sketchLinePrev} className="gal-sketch__stroke gal-sketch__stroke--muted" vectorEffect="non-scaling-stroke" />
            <path d={sketchLine} className="gal-sketch__stroke" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="gal-sketch__stacks">
            {stackedBars.map((parts, i) => (
              <span key={i} className="gal-sketch__stack">
                {parts.map((h, j) => (
                  <span key={j} className={`gal-sketch__seg gal-sketch__seg--${j + 1}`} style={{ height: h * 2.2 }} />
                ))}
              </span>
            ))}
          </div>
        </div>
        <div className="gal-sketch__aside gal-sketch__card" style={{ width: '32%' }}>
          <span className="gal-sk gal-sk--strong" style={{ width: '50%' }} />
          {rankBars.map((width) => (
            <span key={width} className="gal-sketch__rank">
              <span className="gal-sk" style={{ width: '40%' }} />
              <span className="gal-sketch__rankbar" style={{ width: `${width}%` }} />
            </span>
          ))}
          <span className="gal-sketch__heat">
            {Array.from({ length: 28 }, (_, i) => (
              <span key={i} className={`gal-sketch__heat-${[1, 2, 3, 2, 4, 5, 3][i % 7]}`} />
            ))}
          </span>
        </div>
      </div>
    </div>
  )
}

// [들여쓰기(묶음 안 작업), 시작(%), 길이(%), 상태]
const ganttRows: [boolean, number, number, 'group' | 'done' | 'doing' | 'todo' | 'milestone'][] = [
  [false, 2, 40, 'group'],
  [true, 2, 16, 'done'],
  [true, 18, 18, 'doing'],
  [true, 38, 1, 'milestone'],
  [false, 30, 58, 'group'],
  [true, 30, 22, 'doing'],
  [true, 50, 20, 'todo'],
  [true, 73, 15, 'todo'],
  [true, 90, 1, 'milestone'],
]

function ScheduleSketch() {
  return (
    <div className="gal-sketch">
      <div className="gal-sketch__line">
        <span className="gal-sk gal-sk--strong gal-sk--title" style={{ width: 120 }} />
        <span className="gal-sketch__box gal-sketch__push" style={{ width: 60 }} />
        <span className="gal-sketch__box gal-sketch__box--dark" style={{ width: 70 }} />
      </div>
      <div className="gal-sketch__gantt">
        <div className="gal-sketch__gantt-head">
          <span className="gal-sk" style={{ width: '18%' }} />
          <span className="gal-sketch__ticks">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} />
            ))}
          </span>
        </div>
        <div className="gal-sketch__gantt-body">
          {ganttRows.map(([indent, left, width, kind], i) => (
            <div key={i} className={kind === 'group' ? 'gal-sketch__gantt-row gal-sketch__gantt-row--group' : 'gal-sketch__gantt-row'}>
              <span className="gal-sketch__gantt-name">
                <span
                  className={kind === 'group' ? 'gal-sk gal-sk--strong' : 'gal-sk'}
                  style={{ width: indent ? '58%' : '44%', marginLeft: indent ? 12 : 0 }}
                />
              </span>
              <span className="gal-sketch__gantt-lane">
                <span
                  className={`gal-sketch__gbar gal-sketch__gbar--${kind}`}
                  style={{ left: `${left}%`, width: kind === 'milestone' ? undefined : `${width}%` }}
                />
              </span>
            </div>
          ))}
          <span className="gal-sketch__today" />
          {/* 선행 작업 화살표 (세로 위치: 행 가운데 = (행 번호 + 0.5) / 9) */}
          <svg className="gal-sketch__deps" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M36,27.8 H37 V38.9 H37.6" vectorEffect="non-scaling-stroke" />
            <path d="M70,72.2 H71.5 V83.3 H73" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      </div>
    </div>
  )
}

// 열마다 카드: [제목 줄 폭(%), 꼬리표 색 번호(0 = 없음), 기한 지남]
const kanbanColumns: [number, number, boolean][][] = [
  [
    [78, 1, false],
    [62, 3, false],
    [70, 0, false],
  ],
  [
    [66, 2, true],
    [80, 1, false],
  ],
  [
    [72, 4, false],
    [58, 0, false],
  ],
  [[64, 3, false]],
]

function KanbanSketch() {
  return (
    <div className="gal-sketch">
      <div className="gal-sketch__line">
        <span className="gal-sk gal-sk--strong gal-sk--title" style={{ width: 110 }} />
        <span className="gal-sketch__box gal-sketch__push" style={{ width: 60 }} />
        <span className="gal-sketch__box gal-sketch__box--dark" style={{ width: 70 }} />
      </div>
      <div className="gal-sketch__board">
        {kanbanColumns.map((cards, c) => (
          <div key={c} className="gal-sketch__kcol">
            <span className="gal-sketch__khead">
              <span className="gal-sk gal-sk--strong" style={{ width: '46%' }} />
              <span className="gal-sketch__kcount" />
            </span>
            {cards.map(([width, hue, overdue], i) => (
              <span key={i} className={overdue ? 'gal-sketch__kcard gal-sketch__kcard--overdue' : 'gal-sketch__kcard'}>
                <span className="gal-sk" style={{ width: '34%', height: 5 }} />
                <span className="gal-sk gal-sk--strong" style={{ width: `${width}%` }} />
                <span className="gal-sketch__kfoot">
                  {hue > 0 ? <span className={`gal-sketch__klabel gal-sketch__klabel--${hue}`} /> : <span />}
                  <span className="gal-sketch__kavatar" />
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
