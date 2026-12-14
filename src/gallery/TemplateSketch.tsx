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
