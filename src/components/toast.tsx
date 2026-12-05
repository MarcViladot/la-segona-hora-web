import { useEffect } from 'react'
import { Icon } from '~/components/icon'

export type ToastState = {
  id: number
  message: string
  icon?: string
} | null

export function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastState
  onDismiss: () => void
}) {
  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(onDismiss, 3600)
    return () => window.clearTimeout(timeout)
  }, [toast, onDismiss])

  if (!toast) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 top-4 z-50 mx-auto flex max-w-md items-center gap-gutter-sm rounded-full border border-outline bg-inverse-surface px-gutter-md py-gutter-sm text-inverse-on-surface shadow-lg md:top-6 md:right-6 md:left-auto md:mx-0"
    >
      <Icon
        name={toast.icon ?? 'check_circle'}
        className="text-title-md text-inverse-primary"
      />
      <span className="font-label text-label-sm">{toast.message}</span>
    </div>
  )
}
