import { Suspense } from 'react'
import { AdminPlanning } from '@/components/admin/admin-planning'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminPlanningPage() {
  return (
    <PortalShell title="Plan visits" right="PLAN_WORK">
      <Suspense>
        <AdminPlanning />
      </Suspense>
    </PortalShell>
  )
}
