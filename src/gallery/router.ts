/**
 * 갤러리 전용 해시 라우터. 정적 호스팅에서도 새로고침이 동작하도록 주소의 # 뒤를 경로로 쓴다.
 * 템플릿 화면은 이 파일을 모른다. 화면 이동은 App에서 콜백으로 연결한다.
 */
import { useSyncExternalStore } from 'react'

export type TemplateId = 'orders' | 'inventory' | 'purchases' | 'charts' | 'schedule' | 'kanban'
export const templateIds: TemplateId[] = ['orders', 'inventory', 'purchases', 'charts', 'schedule', 'kanban']

export type Route =
  | { name: 'gallery' }
  | { name: 'template'; id: TemplateId; tab: 'overview' | 'code' }
  | { name: 'dashboard' }
  | { name: 'orders' }
  | { name: 'order'; orderId: string }
  | { name: 'inventory'; sku: string | null }
  | { name: 'purchases' }
  | { name: 'purchase-new' }
  | { name: 'purchase'; id: string }
  | { name: 'purchase-edit'; id: string }
  | { name: 'reports' }
  | { name: 'schedule'; taskId: string | null }
  | { name: 'board'; cardId: string | null }
  | { name: 'not-found' }

function isTemplateId(value: string | undefined): value is TemplateId {
  return templateIds.includes(value as TemplateId)
}

function safeDecode(part: string): string | null {
  try {
    return decodeURIComponent(part)
  } catch {
    return null
  }
}

export function parseRoute(path: string): Route {
  const decoded = path
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean)
    .map(safeDecode)
  if (decoded.includes(null)) return { name: 'not-found' }
  const parts = decoded as string[]
  const [a, b, c, d] = parts

  if (parts.length === 0) return { name: 'gallery' }
  if (a === 'templates' && isTemplateId(b) && parts.length <= 3) {
    if (c === undefined) return { name: 'template', id: b, tab: 'overview' }
    if (c === 'code') return { name: 'template', id: b, tab: 'code' }
  }
  if (a === 'demo') {
    if (b === undefined) return { name: 'dashboard' }
    if (b === 'orders' && parts.length <= 3) return c ? { name: 'order', orderId: c } : { name: 'orders' }
    if (b === 'inventory' && parts.length <= 3) return { name: 'inventory', sku: c ?? null }
    if (b === 'purchases') {
      if (c === undefined) return { name: 'purchases' }
      if (c === 'new' && d === undefined) return { name: 'purchase-new' }
      if (d === undefined) return { name: 'purchase', id: c }
      if (d === 'edit' && parts.length === 4) return { name: 'purchase-edit', id: c }
    }
    if (b === 'reports' && parts.length === 2) return { name: 'reports' }
    if (b === 'schedule' && parts.length <= 3) return { name: 'schedule', taskId: c ?? null }
    if (b === 'board' && parts.length <= 3) return { name: 'board', cardId: c ?? null }
  }
  return { name: 'not-found' }
}

/** 경로 → 링크용 href */
export const paths = {
  gallery: () => '#/',
  template: (id: TemplateId, tab: 'overview' | 'code' = 'overview') =>
    tab === 'code' ? `#/templates/${id}/code` : `#/templates/${id}`,
  dashboard: () => '#/demo',
  orders: () => '#/demo/orders',
  order: (id: string) => `#/demo/orders/${encodeURIComponent(id)}`,
  inventory: (sku?: string | null) => (sku ? `#/demo/inventory/${encodeURIComponent(sku)}` : '#/demo/inventory'),
  purchases: () => '#/demo/purchases',
  purchaseNew: () => '#/demo/purchases/new',
  purchase: (id: string) => `#/demo/purchases/${encodeURIComponent(id)}`,
  purchaseEdit: (id: string) => `#/demo/purchases/${encodeURIComponent(id)}/edit`,
  reports: () => '#/demo/reports',
  schedule: (taskId?: string | null) => (taskId ? `#/demo/schedule/${encodeURIComponent(taskId)}` : '#/demo/schedule'),
  board: (cardId?: string | null) => (cardId ? `#/demo/board/${encodeURIComponent(cardId)}` : '#/demo/board'),
}

export function navigate(href: string) {
  window.location.hash = href.replace(/^#/, '')
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

export function useHashPath(): string {
  return useSyncExternalStore(
    subscribe,
    () => window.location.hash.replace(/^#/, '') || '/',
    () => '/',
  )
}
