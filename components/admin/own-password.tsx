import { PasswordField } from '@/components/ui/password-field'

type OwnPasswordProps = { value: string; onChange: (password: string) => void; label?: string }

/** A phone of the owner that lies about is not enough to give work of the office to somebody. */
export function OwnPassword({ value, onChange, label = 'Your own password (required for work of the office)' }: OwnPasswordProps) {
  return <PasswordField label={label} autoComplete="current-password" value={value} onChange={(event) => onChange(event.target.value)} required />
}
