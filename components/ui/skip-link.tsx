'use client'

/** The first stop of the keyboard on every page. It is seen only when the keyboard is there, and leads past the menu. */
export function SkipLink() {
  return (
    <a
      href="#content"
      className="btn-main sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70]"
      onClick={(event) => {
        const page = document.querySelector('main')
        if (!page) return
        event.preventDefault() // the address stays as it is
        page.tabIndex = -1
        page.focus()
      }}
    >
      Skip to the content
    </a>
  )
}
