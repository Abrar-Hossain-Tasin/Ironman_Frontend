const MOST = 200
const seen = new Set<string>()

/** What the browser would have blocked, see next.config.mjs. Every kind is written down once, so that nobody can fill the log. */
export async function POST(request: Request) {
  const text = (await request.text().catch(() => '')).slice(0, 4000)
  try {
    const report = JSON.parse(text)['csp-report'] ?? {}
    const short = (value: unknown) => String(value ?? '').split('?')[0].replace(/[^\x20-\x7e]/g, '').slice(0, 120)
    const line = `${short(report['effective-directive'] ?? report['violated-directive'])} ${short(report['blocked-uri'])} on ${short(report['document-uri']).replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, '…')}`
    if (!seen.has(line) && seen.size < MOST) {
      seen.add(line)
      console.warn(`Content-Security-Policy would block: ${line}`)
    }
  } catch {
    // Not a report
  }
  return new Response(null, { status: 204 })
}
