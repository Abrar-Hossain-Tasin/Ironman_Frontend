import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'

/** The Android side is OnTheWayService.java: it goes on while the phone is in the pocket. Only files of the app may use it. */
export type OnTheWay = { order?: string | null; sharing: 'off' | 'on' | 'blocked' }

type Plugin = {
  /** With `ask` Android may ask the person. The words are for the notification that stays there all the way. */
  begin(way: { order: string; ask: boolean; title: string; text: string; channel: string }): Promise<OnTheWay>
  /** Only with it the shop takes his place. `taken` is false if this way is over meanwhile. */
  takeKey(key: { order: string; url: string; key: string }): Promise<{ taken: boolean }>
  end(): Promise<void>
  now(): Promise<OnTheWay & { hasKey: boolean }>
  openSettings(): Promise<void>
  addListener(event: 'changed', listener: (way: OnTheWay) => void): Promise<PluginListenerHandle>
}

export const onTheWay = registerPlugin<Plugin>('OnTheWay')
