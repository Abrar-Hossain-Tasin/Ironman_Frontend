import type { DoorStop } from '@/types'

/** What he has to bring home from the doors that are left. A parcel that is still in the shop cannot be paid at a door yet. */
export const toCollect = (open: Pick<DoorStop, 'stop' | 'canBegin' | 'payLater' | 'due'>[]) =>
  open.reduce((sum, door) => sum + (door.stop.kind === 'delivery' && door.canBegin && !door.payLater ? door.due : 0), 0)
