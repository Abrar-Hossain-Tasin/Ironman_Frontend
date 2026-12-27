'use client'

import { momentText } from '@/lib/days'
import type { TextVersion } from '@/types/shop'

const FIRST = 20

/** Every version stays, so an older one can be copied back. */
export function OlderTexts({ texts, nameOf }: { texts: TextVersion[]; nameOf: (key: string) => string }) {
  if (!texts.length) return null
  return (
    <section aria-label="Recent changes">
      <h2 className="heading">Recent changes</h2>
      <ul className="card lines mt-3 px-5 py-1 text-sm text-muted">
        {texts.slice(0, FIRST).map((text) => (
          <li key={text.at + text.key} className="py-3">
            <strong>{nameOf(text.key)}</strong>: {!text.shown ? 'Not shown any more' : text.english || text.bangla ? 'New text' : 'The text of the system'}
            <span className="block">
              “{text.reason}”, {text.by}, {momentText(text.at)}
            </span>
            {text.english || text.bangla ? (
              <details className="mt-1">
                <summary className="btn-text cursor-pointer">Show this version</summary>
                {[text.bangla, text.english].filter(Boolean).map((words) => (
                  <p key={words} translate="no" className="well mt-2 max-h-72 select-text overflow-y-auto whitespace-pre-wrap p-3">
                    {words}
                  </p>
                ))}
              </details>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
