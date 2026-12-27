/** Opened from the Home Screen of an iPhone or iPad. Only Apple's browsers have this word. */
export const fromHomeScreen = () => 'standalone' in navigator && navigator.standalone === true

/**
 * Where an iPhone has the website open. The window of another app, for example Facebook, has no "Add to Home Screen", and
 * it does not call itself Safari. Chrome and the other browsers of an iPhone do both.
 *
 * @returns null, if it is no iPhone, or if the website is on the Home Screen already
 */
export function iphoneWindow(agent: string, isFromHomeScreen: boolean) {
  if (!agent.includes('iPhone') || isFromHomeScreen) return null
  return agent.includes('Safari/') ? 'browser' : 'other-app'
}
