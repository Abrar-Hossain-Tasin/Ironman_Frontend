export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8090/api/v1'

/** The backend does not work with this version of the app any more, see AppVersion.java. */
export const TOO_OLD = 'ironman-app-too-old'

/** An answer of the backend that is not a yes. No answer at all is another error. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public detail?: string,
    /** A tap that did not fit any more, but the office has it on its list. */
    public isKept = false,
    /** And the rule of the database that it broke, if it was one. */
    public rule: string | null = null
  ) {
    super(message)
  }
}

/** No answer at all. Every browser has other words for that, and nobody understands them. */
export class NoAnswerError extends Error {
  constructor() {
    super('No answer. Please check your internet connection and try again.')
  }
}

/** How long somebody waits before the page says that no answer came. Photos and files need longer on a weak line. */
const PATIENCE = 20_000
const PATIENCE_FOR_FILES = 120_000

/**
 * Like fetch, but without internet, or when no answer comes in time, it says so. Who stops a request himself gets the
 * error of the browser and sets his own limit.
 *
 * @param isFile a photo that is sent, or a file that is loaded
 */
export async function ask(url: string, init: RequestInit, isFile = init.body instanceof FormData || init.body instanceof Blob) {
  // The limit goes on while the answer is read: a line can also die in the middle of it
  const limit = init.signal ? null : new AbortController()
  if (limit) setTimeout(() => limit.abort(), isFile ? PATIENCE_FOR_FILES : PATIENCE)
  try {
    const answer = await fetch(url, limit ? { ...init, signal: limit.signal } : init)
    if (answer.status === 426) window.dispatchEvent(new Event(TOO_OLD))
    return answer
  } catch (err) {
    throw init.signal?.aborted ? err : new NoAnswerError()
  }
}

/** The words of an answer. If the line dies while they come, it is as if there was no answer. */
export async function read<T>(answer: Promise<T>): Promise<T> {
  try {
    return await answer
  } catch (err) {
    throw err instanceof SyntaxError ? err : new NoAnswerError()
  }
}

/** The backend was not there. Later the same request can work. */
export const hadNoAnswer = (err: unknown) => !(err instanceof ApiError) || err.status >= 500

/** What was asked for is not there, or not for this person. The same question gets the same answer. */
export const isNotThere = (err: unknown) => err instanceof ApiError && [400, 403, 404].includes(err.status)
