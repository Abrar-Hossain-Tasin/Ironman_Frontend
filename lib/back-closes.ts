/*
 * "Back" of the browser closes an open box first, and the page below it stays.
 *
 * As long as a box is open there is one more step in the history of the browser, the mark, at the same address. When the box is
 * closed in another way, the mark stays, and the next "Back" passes over it by itself. So closing a box never moves the history,
 * and a box may be closed by a link that opens another page.
 */
type State = { box?: string; at?: string; under?: string } | null

type Browser = Pick<Window, 'addEventListener' | 'history' | 'location'>

export function backCloses(browser: Browser) {
  const boxes: (() => void)[] = []
  const { history, location } = browser
  const state = () => history.state as State
  const address = () => location.pathname + location.search
  /** The mark on which the browser stands. */
  const markHere = () => (state()?.at === address() ? (state()?.box ?? null) : null)
  let here = markHere() // the page can be loaded again while a box is open

  function mark() {
    if (markHere()) return
    const box = Math.random().toString(36).slice(2)
    history.replaceState({ ...state(), under: box }, '')
    // What a page keeps with its entry, for example a filter, is there on this one too
    history.pushState({ ...state(), under: undefined, box, at: address() }, '')
    here = box
  }

  browser.addEventListener('popstate', () => {
    const left = here
    here = markHere()
    if (!left || here || state()?.under !== left) return
    if (!boxes.length) return history.back()
    mark() // the box can stay open, for example to ask about what is typed
    boxes.at(-1)?.()
  })

  /** @returns what to call when the box is closed */
  return (onBack: () => void) => {
    boxes.push(onBack)
    mark()
    return () => {
      boxes.splice(boxes.indexOf(onBack), 1)
    }
  }
}
