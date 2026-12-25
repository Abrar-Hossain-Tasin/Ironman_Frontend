import { PortalShell } from '@/components/layout/portal-shell'
import { NotificationsView } from '@/components/notifications/notifications-view'

export const metadata = {
  title: 'Notifications — IRONMAN Laundry'
}

export default function NotificationsPage() {
  return (
    <PortalShell title="Notifications">
      <NotificationsView />
    </PortalShell>
  )
}
