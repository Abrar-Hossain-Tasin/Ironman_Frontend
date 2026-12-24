import { PortalShell } from '@/components/layout/portal-shell'
import { MoneyDay } from '@/components/money/money-day'

export default function MoneyPage() {
  return (
    <PortalShell title="Money" subtitle="Every taka" right="SEE_MONEY">
      <MoneyDay />
    </PortalShell>
  )
}
