import { useLayoutEffect, useRef, type ReactNode } from 'react'

/**
 * 카드 상세를 보드 위에 띄우는 옆 서랍 (휴대폰에서는 아래에서 올라온다).
 * 브라우저의 <dialog>를 써서 포커스 가두기와 Esc 닫기를 얻고, 닫히면 열기 전 위치로 포커스를 돌려준다.
 */
export function CardSheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)

  // 패널 제목으로 포커스를 옮기는 효과(useEffect)보다 먼저 열어야 해서 useLayoutEffect를 쓴다.
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    dialog.showModal()
    return () => {
      dialog.close()
      previouslyFocused?.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className="kb-sheet"
      aria-label={label}
      onCancel={(event) => {
        // Esc: 열림 상태는 부모가 관리하므로 브라우저가 직접 닫지 않게 하고 onClose로 알린다.
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        // 서랍 바깥(어두운 배경)을 누르면 닫는다.
        if (event.target === event.currentTarget) onClose()
      }}
    >
      {children}
    </dialog>
  )
}
