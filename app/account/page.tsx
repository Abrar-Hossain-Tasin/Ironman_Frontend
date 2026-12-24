import { AccountPanel } from '@/components/account/account-panel'
import { PortalShell } from '@/components/layout/portal-shell'

export const metadata = {
  title: 'My account — IRONMAN Laundry'
}

export default function AccountPage() {
  return (
    <PortalShell title="My account" subtitle="Password and sign-ins" right="OWN_ACCOUNT">
      <div className="max-w-xl">
        <AccountPanel />
      </div>
    </PortalShell>
  )
}
