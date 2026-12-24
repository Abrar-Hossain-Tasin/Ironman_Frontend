import { AdminExpenses } from '@/components/admin/admin-expenses'
import { PortalShell } from '@/components/layout/portal-shell'

export default function AdminExpensesPage() {
  return (
    <PortalShell title="Expenses" subtitle="Office" right="EXPENSES">
      <AdminExpenses />
    </PortalShell>
  )
}
