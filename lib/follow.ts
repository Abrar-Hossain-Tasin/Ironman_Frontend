import { create } from 'zustand'

/** What the owner has decided about the place of the delivery men. The answer of /delivery/location/day-key. */
export type FollowRule = { following: boolean; from: string; until: string; customersSee: boolean; key: string | null; stopAt: string | null }

type Follow = {
  /** Null: the shop has not said it yet, for example without internet. */
  rule: FollowRule | null
  /** This phone tells the place now, with or without a visit. */
  active: boolean
  sharing: 'off' | 'on' | 'blocked'
}

export const useFollowStore = create<Follow>(() => ({ rule: null, active: false, sharing: 'off' }))

/** So often a phone asks whether the working hours have begun, or the owner has changed something. */
export const LOOK_EVERY = 5 * 60_000
