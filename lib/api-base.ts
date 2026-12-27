export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8090/api/v1'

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

/** Like fetch, but without internet it says so. Who stops a request himself gets the error of the browser. */
export async function ask(url: string, init: RequestInit) {
  try {
    return await fetch(url, init)
  } catch (err) {
    throw init.signal?.aborted ? err : new NoAnswerError()
  }
}

/** The backend was not there. Later the same request can work. */
export const hadNoAnswer = (err: unknown) => !(err instanceof ApiError) || err.status >= 500
