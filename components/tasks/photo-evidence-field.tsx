'use client'

import { Camera, X } from 'lucide-react'

type PhotoEvidenceFieldProps = {
  notes: string
  photoUrls: string[]
  onNotesChange: (value: string) => void
  onPhotoUrlsChange: (value: string[]) => void
  placeholder?: string
  notesLabel?: string
  disabled?: boolean
}

// Photos went from the browser into an open folder that everybody could read. They come back in part 3 of
// docs/CHANGE_PLAN.md, through the backend. Until then only photos that are already there are shown.
export function PhotoEvidenceField({
  notes,
  photoUrls,
  onNotesChange,
  onPhotoUrlsChange,
  placeholder = 'e.g. handed to customer; one shirt slightly damp',
  notesLabel = 'Notes',
  disabled
}: PhotoEvidenceFieldProps) {
  return (
    <div className="space-y-3">
      <label className="block">
        <span className="text-xs font-medium uppercase tracking-wide text-gray-500">{notesLabel}</span>
        <textarea
          value={notes}
          onChange={(event) => onNotesChange(event.target.value)}
          disabled={disabled}
          rows={2}
          placeholder={placeholder}
          className="mt-1 w-full rounded-lg border border-ironman-navy-100 bg-white px-3 py-2 text-sm focus-ring disabled:opacity-60"
        />
      </label>

      {photoUrls.length > 0 ? (
        <div>
          <span className="flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-gray-500">
            <Camera className="h-3.5 w-3.5" aria-hidden /> Photo evidence
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {photoUrls.map((url) => (
              <figure
                key={url}
                className="relative h-20 w-20 overflow-hidden rounded-lg border border-ironman-navy-100 bg-ironman-navy-50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="evidence" className="h-full w-full object-cover" />
                {!disabled ? (
                  <button
                    type="button"
                    onClick={() => onPhotoUrlsChange(photoUrls.filter((value) => value !== url))}
                    aria-label="Remove photo"
                    className="focus-ring absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-ironman-navy text-white"
                  >
                    <X className="h-3 w-3" aria-hidden />
                  </button>
                ) : null}
              </figure>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
