export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8090/api/v1'

/** An answer of the backend that is not a yes. No answer at all is another error. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public detail?: string,
    /** A tap that did not fit any more, but the office has it on its list. */
    public isKept = false
  ) {
    super(message)
  }
}
