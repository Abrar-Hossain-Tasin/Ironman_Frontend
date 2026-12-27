import { ForgotPasswordView } from '@/components/auth/forgot-password-view'

export const metadata = {
  title: 'Reset password'
}

export default function ResetPasswordPage() {
  return <ForgotPasswordView haveCode />
}
