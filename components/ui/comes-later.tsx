/** For pages that wait for their step of docs/CHANGE_PLAN.md. */
export function ComesLater({ what, step }: { what: string; step: string }) {
  return (
    <div className="rounded-lg border border-dashed border-ironman-navy-200 bg-white p-6 text-center">
      <p className="font-semibold text-ironman-navy">{what}</p>
      <p className="mt-1 text-sm text-gray-600">This page is being built anew. It comes back with {step} of the change plan.</p>
    </div>
  )
}
