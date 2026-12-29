import type { Care, ShopOrder } from '@/types'

/*
 * What somebody has written down or photographed about a piece, and what is not sent yet. It stays on this phone when the window is
 * closed, the internet is gone or the app is ended, until it is sent, thrown away or the person signs out. Nothing is sent by itself:
 * the person looks at it again and taps.
 */
export type Unsent = {
  /** Whose words these are. Somebody else at the same phone does not see them. */
  userId: string
  pieceId: string
  /** "Tag 104: Shirt, IRN-…", for the list of what is not sent. */
  name: string
  /** As it was then, so the piece opens without internet too. */
  order: ShopOrder
  see?: { marks: string[]; care: Care | null; note: string }
  ask?: string
  refuse?: string
  photo?: { file: Blob; takenAt: string }
  changedAt: string
}
export type UnsentWords = Partial<Pick<Unsent, 'see' | 'ask' | 'refuse' | 'photo'>>

export type UnsentStore = { all: () => Promise<Unsent[]>; put: (one: Unsent) => Promise<void>; remove: (pieceId: string) => Promise<void>; clear: () => Promise<void> }

/** After that the piece has long left the shop. */
const DAYS_KEPT = 14

const isEmpty = ({ see, ask, refuse, photo }: UnsentWords) => !photo && !ask?.trim() && !refuse?.trim() && !(see && (see.marks.length || see.care || see.note.trim()))

export function unsentList(store: UnsentStore, now = () => Date.now()) {
  let list: Unsent[] = []
  let loading: Promise<void> | null = null
  /** One after the other, or an older state could be written last. */
  let writing = Promise.resolve()
  const listeners = new Set<() => void>()
  const tell = () => listeners.forEach((one) => one())
  // Without storage it stays as long as the page is open
  const write = (work: () => Promise<void>) => (writing = writing.then(work).catch(() => {}))

  return {
    subscribe: (then: () => void) => (listeners.add(then), () => void listeners.delete(then)),
    now: () => list,
    /** Once for each start of the page. What was changed in the meantime is newer. */
    load: () =>
      (loading ??= store
        .all()
        .then((saved) => {
          const fresh = saved.filter((one) => now() - new Date(one.changedAt).getTime() < DAYS_KEPT * 86_400_000)
          saved.filter((one) => !fresh.includes(one)).forEach((one) => void write(() => store.remove(one.pieceId)))
          list = [...fresh.filter((one) => !list.some((newer) => newer.pieceId === one.pieceId)), ...list]
          tell()
        })
        .catch(() => {})),
    /** Undefined takes a part away. What has nothing left is forgotten. */
    keep(piece: Pick<Unsent, 'userId' | 'pieceId' | 'name' | 'order'>, words: UnsentWords) {
      const before = list.find((one) => one.pieceId === piece.pieceId && one.userId === piece.userId)
      const next: Unsent = { ...before, ...words, userId: piece.userId, pieceId: piece.pieceId, name: piece.name, order: piece.order, changedAt: new Date(now()).toISOString() }
      const others = list.filter((one) => one.pieceId !== piece.pieceId)
      if (isEmpty(next)) {
        if (!before) return
        list = others
        void write(() => store.remove(piece.pieceId))
      } else {
        list = [...others, next]
        void write(() => store.put(next))
      }
      tell()
    },
    forget() {
      list = []
      tell()
      return write(store.clear)
    },
    /** Until everything is written. Only for tests. */
    written: () => writing
  }
}

const NAME = 'ironman-unsent'
const PIECES = 'pieces'

function work<T>(mode: IDBTransactionMode, ask: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(NAME, 1)
    opening.onupgradeneeded = () => opening.result.createObjectStore(PIECES, { keyPath: 'pieceId' })
    opening.onerror = () => reject(opening.error)
    opening.onsuccess = () => {
      const database = opening.result
      const change = database.transaction(PIECES, mode)
      const answer = ask(change.objectStore(PIECES))
      change.oncomplete = () => (database.close(), resolve(answer.result))
      change.onabort = change.onerror = () => (database.close(), reject(change.error))
    }
  })
}

/** Photos are too big for the storage of single words, so this is the database of the browser. The app has it too. */
export const unsent = unsentList({
  all: async () => (typeof indexedDB === 'undefined' ? [] : work<Unsent[]>('readonly', (store) => store.getAll())),
  put: async (one) => void (await work('readwrite', (store) => store.put(one))),
  remove: async (pieceId) => void (await work('readwrite', (store) => store.delete(pieceId))),
  clear: async () => void (typeof indexedDB === 'undefined' || (await work('readwrite', (store) => store.clear())))
})
