import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './ui-kit/ui-kit.css'
import './templates/orders/orders.css'
import './templates/inventory/inventory.css'
import './templates/purchases/purchases.css'
import './templates/charts/charts.css'
import './templates/schedule/schedule.css'
import './templates/kanban/kanban.css'
import './gallery/gallery.css'
import { App } from './gallery/App'
import { createDemoStore, getBrowserStorage } from './gallery/demoStore'

const store = createDemoStore(getBrowserStorage())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App store={store} />
  </StrictMode>,
)
