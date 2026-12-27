/** What a new password needs. The backend asks for the 8 characters, letter and digit are asked for here. */
export const passwordRule = {
  pattern: '(?=.*[A-Za-z])(?=.*[0-9]).{8,}',
  hint: 'At least 8 characters, including an English letter and a digit.',
  mistake: 'Your password needs at least 8 characters, including an English letter and a digit.'
}

export function isGoodPassword(password: string) {
  return new RegExp(`^${passwordRule.pattern}$`).test(password)
}
