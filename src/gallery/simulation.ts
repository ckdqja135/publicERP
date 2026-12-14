/**
 * 목업 응답 시뮬레이션. 화면의 로딩·오류·데이터 없음·저장 실패 상태를 직접 확인하기 위한 장치다.
 * 앱을 열면 항상 'normal'로 시작한다.
 */
export type Simulation = 'normal' | 'loading' | 'error' | 'empty' | 'save-error'

export const simulationOptions: { value: Simulation; label: string }[] = [
  { value: 'normal', label: '정상 응답' },
  { value: 'loading', label: '불러오는 중' },
  { value: 'error', label: '불러오기 오류' },
  { value: 'empty', label: '데이터 없음' },
  { value: 'save-error', label: '저장 실패' },
]

export const SIMULATED_LOAD_ERROR = '목업 서버가 오류를 돌려주었습니다. (오류 시뮬레이션)'
const SIMULATED_SAVE_ERROR = '저장하지 못했습니다. (저장 실패 시뮬레이션 — 데이터는 바뀌지 않았습니다)'

/** 실제 API처럼 잠깐 기다린 뒤 저장한다. '저장 실패' 시뮬레이션이면 저장하지 않고 오류를 던진다. */
export async function simulateSave<T>(simulation: Simulation, save: () => T): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 350))
  if (simulation === 'save-error') throw new Error(SIMULATED_SAVE_ERROR)
  return save()
}
