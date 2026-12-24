import { ForgotPasswordView } from '@/components/auth/forgot-password-view'

export const metadata = {
  title: 'Reset password — IRONMAN Laundry'
}

export default function ResetPasswordPage() {
  return <ForgotPasswordView haveCode />
}
