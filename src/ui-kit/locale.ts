/**
 * 날짜·통화·숫자 포맷과 공통 문구를 한곳에 모은다.
 * 다른 언어나 통화로 바꾸려면 이 파일만 수정한다.
 * (주문 상태 이름처럼 업무에 속한 문구는 각 템플릿 안에 있다.)
 */
export const localeConfig = {
  locale: 'ko-KR',
  currency: 'KRW',
  timeZone: 'Asia/Seoul',
}

const dateFormatter = new Intl.DateTimeFormat(localeConfig.locale, {
  timeZone: localeConfig.timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const dateTimeFormatter = new Intl.DateTimeFormat(localeConfig.locale, {
  timeZone: localeConfig.timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
const currencyFormatter = new Intl.NumberFormat(localeConfig.locale, {
  style: 'currency',
  currency: localeConfig.currency,
})
const numberFormatter = new Intl.NumberFormat(localeConfig.locale)
// 'en-CA'는 YYYY-MM-DD 형식을 돌려준다. 날짜 필터 비교용 키를 만들 때만 쓴다.
const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: localeConfig.timeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** ISO 문자열 → '2026. 12. 14.' */
export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso))
}

/** ISO 문자열 → '2026. 12. 14. 09:30' */
export function formatDateTime(iso: string): string {
  return dateTimeFormatter.format(new Date(iso))
}

/** 1234000 → '₩1,234,000' */
export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount)
}

/** 1234 → '1,234' */
export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

/** 설정된 시간대 기준 날짜 키 'YYYY-MM-DD'. 날짜 입력값(<input type="date">)과 비교할 때 쓴다. */
export function toDateKey(value: string | Date): string {
  return dateKeyFormatter.format(typeof value === 'string' ? new Date(value) : value)
}

/** 'YYYY-MM-DD' 날짜 키에 일 수를 더한다. */
export function addDaysToKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number) as [number, number, number]
  const date = new Date(Date.UTC(y, m - 1, d + days))
  return date.toISOString().slice(0, 10)
}

/** 화면 공통 문구. 업무와 무관한 문구만 둔다. */
export const uiText = {
  loadingTitle: '불러오는 중입니다',
  loadingDescription: '잠시만 기다려 주세요.',
  errorTitle: '데이터를 불러오지 못했습니다',
  errorDescription: '잠시 후 다시 시도해 주세요.',
  emptyTitle: '등록된 데이터가 없습니다',
  noResultsTitle: '조건에 맞는 결과가 없습니다',
  noResultsDescription: '검색어나 필터를 바꿔 보세요.',
  notFoundTitle: '항목을 찾을 수 없습니다',
  retry: '다시 시도',
  resetFilters: '필터 초기화',
  search: '검색',
  all: '전체',
  cancel: '취소',
  confirm: '확인',
  close: '닫기',
  back: '목록으로',
  save: '저장',
  required: '필수',
  previousPage: '이전 페이지',
  nextPage: '다음 페이지',
  pagination: '페이지 이동',
  pageSize: '페이지당 행 수',
  skipToContent: '본문으로 건너뛰기',
  breadcrumb: '현재 위치',
  openMenu: '메뉴 열기',
  closeMenu: '메뉴 닫기',
  sortAscending: '오름차순 정렬됨',
  sortDescending: '내림차순 정렬됨',
  sortable: '정렬 가능',
  sortBy: '정렬',
  sortOption: (column: string, direction: 'asc' | 'desc') => `${column} ${direction === 'asc' ? '오름차순' : '내림차순'}`,
  dismiss: '알림 닫기',
  copy: '코드 복사',
  copied: '복사했습니다',
  copyFailed: '복사하지 못했습니다. 코드를 직접 선택해 복사하세요.',
  dateFrom: '시작일',
  dateTo: '종료일',
  count: (n: number) => `${formatNumber(n)}건`,
  pageRange: (from: number, to: number, total: number) =>
    `전체 ${formatNumber(total)}건 중 ${formatNumber(from)}–${formatNumber(to)}`,
  pageLabel: (page: number) => `${page}페이지`,
  formErrorSummary: (n: number) => `입력 내용을 확인해 주세요. 확인이 필요한 항목 ${n}개`,
}
