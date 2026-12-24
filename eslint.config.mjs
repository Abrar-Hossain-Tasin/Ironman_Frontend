import next from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

const rules = [
  ...next,
  ...typescript,
  {
    rules: {
      // For the React Compiler, which this website does not use
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/purity': 'off',
      // An apostrophe in a text is no mistake
      'react/no-unescaped-entities': 'off',
      '@typescript-eslint/no-explicit-any': 'warn'
    }
  },
  { ignores: ['.next/**', 'out-app/**', 'android/**', '.open-next/**', 'next-env.d.ts'] }
]

export default rules
