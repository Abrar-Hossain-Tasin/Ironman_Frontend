'use client'

export function TryAgain() {
  return (
    <button type="button" onClick={() => window.location.reload()} className="btn-main">
      Try again
    </button>
  )
}
