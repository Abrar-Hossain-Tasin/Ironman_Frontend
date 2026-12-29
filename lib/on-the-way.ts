import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'

/** Instead of an order: during the working hours, see use-follow.app.ts. */
export const DAY = 'day'

/** The Android side is OnTheWayService.java: it goes on while the phone is in the pocket. Only files of the app may use it. */
export type OnTheWay = { order?: string | null; sharing: 'off' | 'on' | 'blocked' }

type Plugin = {
  /** With `ask` Android may ask the person. The words are for the notification that stays there all the way. */
  begin(way: { order: string; ask: boolean; /** Left out: as long as one way takes. */ minutes?: number; title: string; text: string; channel: string }): Promise<OnTheWay>
  /** Only with it the shop takes his place. `taken` is false if this way is over meanwhile. */
  takeKey(key: { order: string; url: string; key: string }): Promise<{ taken: boolean }>
  /** During the working hours: more often while he is on the way to a customer. */
  hurry(way: { fast: boolean }): Promise<void>
  end(): Promise<void>
  now(): Promise<OnTheWay & { hasKey: boolean; isAllowed: boolean }>
  openSettings(): Promise<void>
  addListener(event: 'changed', listener: (way: OnTheWay) => void): Promise<PluginListenerHandle>
}

export const onTheWay = registerPlugin<Plugin>('OnTheWay')
