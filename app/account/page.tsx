import { AccountPanel } from '@/components/account/account-panel'
import { OwnerMessages } from '@/components/account/owner-messages'
import { PortalShell } from '@/components/layout/portal-shell'
import { MyPayCuts } from '@/components/claims/my-pay-cuts'
import { MyPay } from '@/components/money/my-pay'

export const metadata = {
  title: 'My account'
}

export default function AccountPage() {
  return (
    <PortalShell title="My account" right="OWN_ACCOUNT">
      <div className="max-w-xl space-y-6">
        <MyPayCuts />
        <MyPay />
        <OwnerMessages />
        <AccountPanel />
      </div>
    </PortalShell>
  )
}
