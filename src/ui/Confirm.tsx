import { useState } from 'react'
import { errorText } from '../errorText'
import { Dialog } from './Dialog'

export function Confirm({
  title,
  description,
  actionLabel,
  destructive,
  close,
  action,
}: {
  title: string
  description: string
  actionLabel: string
  destructive?: boolean
  close: () => void
  action: () => Promise<void>
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const dismiss = () => {
    if (!busy) close()
  }
  return (
    <Dialog title={title} subtitle={description} close={dismiss}>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button data-initial-focus type="button" className="button secondary" onClick={dismiss} disabled={busy}>
          取消
        </button>
        <button
          type="button"
          className={`button ${destructive ? 'danger' : 'primary'}`}
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              await action()
            } catch (err) {
              setError(errorText(err))
              setBusy(false)
            }
          }}
        >
          {actionLabel}
        </button>
      </div>
    </Dialog>
  )
}
