import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button } from './Button'
import { uiText } from './locale'

interface DialogProps {
  open: boolean
  title: string
  onClose: () => void
  children?: ReactNode
  footer: ReactNode
}

/**
 * 모달 대화상자. 브라우저의 <dialog>를 써서 포커스 가두기, Esc 닫기, 배경 비활성화를 기본 동작으로 얻는다.
 * 닫히면 열기 전에 포커스가 있던 요소로 포커스를 되돌린다.
 */
export function Dialog({ open, title, onClose, children, footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || !open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    dialog.showModal()
    return () => {
      dialog.close()
      previouslyFocused?.focus()
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      className="erp-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Esc: 열림 상태는 부모가 관리하므로 브라우저가 직접 닫지 않게 하고 onClose로 알린다.
        event.preventDefault()
        onClose()
      }}
    >
      {open && (
        <>
          <h2 id={titleId} className="erp-dialog__title">
            {title}
          </h2>
          <div className="erp-dialog__body">{children}</div>
          <div className="erp-dialog__footer">{footer}</div>
        </>
      )}
    </dialog>
  )
}

interface ConfirmDialogProps {
  open: boolean
  title: string
  children?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  tone?: 'primary' | 'danger'
  busy?: boolean
  confirmDisabled?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** 되돌리기 어려운 처리 전에 한 번 더 묻는다. 본문에 사유 입력 등 추가 입력을 넣을 수 있다. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = uiText.cancel,
  tone = 'primary',
  busy,
  confirmDisabled,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <Button onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant={tone} onClick={onConfirm} busy={busy} disabled={confirmDisabled}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  )
}
