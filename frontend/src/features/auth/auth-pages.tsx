import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { CheckCircle2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/field'
import { Card } from '@/components/ui/primitives'
import { api, ApiError } from '@/lib/api'
import { COMPANY_NAME, LOGO_SRC } from '@/lib/brand'
import { ROLE_LABELS } from '@/lib/permissions'
import { useSession } from '@/lib/session'
import type { RoleKey } from '@/types'

const DEMO_ACCOUNTS: { role: RoleKey; email: string }[] = [
  { role: 'crm_manager', email: 'shilpa.gohil@mrsbearings.example' },
  { role: 'sales_manager', email: 'sales.manager@mrsbearings.example' },
  { role: 'sales_executive', email: 'sales@mrsbearings.example' },
  { role: 'support_executive', email: 'support@mrsbearings.example' },
  { role: 'viewer', email: 'viewer@mrsbearings.example' },
  { role: 'super_admin', email: 'admin@mrsbearings.example' },
]

function AuthLayout({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="flex w-full max-w-md flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <img src={LOGO_SRC} alt="MRS Bearings" className="h-24 w-auto" />
          <div>
            <p className="text-md font-semibold text-ink">{COMPANY_NAME}</p>
            <p className="text-sm text-ink-soft">Customer Relationship Management</p>
          </div>
        </div>
        <Card className="flex flex-col gap-4 p-6">
          <div>
            <h1 className="text-lg font-semibold text-ink">{title}</h1>
            <p className="text-base text-ink-soft">{description}</p>
          </div>
          {children}
        </Card>
      </div>
    </main>
  )
}

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email').email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
})

export function LoginPage() {
  const userId = useSession((s) => s.userId)
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [formError, setFormError] = useState('')
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })
  const { errors, isSubmitting } = form.formState

  if (userId) return <Navigate to="/" replace />

  const submit = form.handleSubmit(async ({ email, password }) => {
    setFormError('')
    try {
      await api.auth.login(email, password)
      queryClient.clear()
      navigate((location.state as { from?: string } | null)?.from ?? '/dashboard', {
        replace: true,
      })
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : 'Could not sign in. Please try again.',
      )
    }
  })

  return (
    <AuthLayout title="Sign in" description="Use your work email to continue.">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {formError && (
          <p
            role="alert"
            className="rounded-control bg-danger-tint px-3 py-2 text-sm text-danger-ink"
          >
            {formError}
          </p>
        )}
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            aria-invalid={!!errors.email}
            {...form.register('email')}
          />
        </Field>
        <Field label="Password" htmlFor="password" error={errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...form.register('password')}
          />
        </Field>
        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="rounded-chip text-sm text-primary-ink hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <Button type="submit" variant="primary" loading={isSubmitting}>
          Sign in
        </Button>
      </form>

      <div className="border-t border-line pt-4">
        <p className="text-sm font-medium text-ink">Demo: sign in as a role</p>
        <p className="mb-2 text-xs text-ink-soft">Fills in a sample account. Password: demo1234</p>
        <div className="flex flex-wrap gap-1">
          {DEMO_ACCOUNTS.map((a) => (
            <Button
              key={a.role}
              size="sm"
              onClick={() => {
                form.setValue('email', a.email)
                form.setValue('password', 'demo1234')
                setFormError('')
              }}
            >
              {ROLE_LABELS[a.role]}
            </Button>
          ))}
        </div>
      </div>
    </AuthLayout>
  )
}

const forgotSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email').email('Enter a valid email'),
})

export function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState('')
  const form = useForm({ resolver: zodResolver(forgotSchema), defaultValues: { email: '' } })
  const { errors, isSubmitting } = form.formState

  const submit = form.handleSubmit(async ({ email }) => {
    await api.auth.forgotPassword(email)
    setSentTo(email)
  })

  return (
    <AuthLayout
      title="Reset your password"
      description="We'll email you a link to set a new password."
    >
      {sentTo ? (
        <p
          role="status"
          className="flex gap-2 rounded-control bg-success-tint px-3 py-2 text-sm text-success-ink"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          If {sentTo} has an account, a reset link is on its way.
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <Field label="Email" htmlFor="email" error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              aria-invalid={!!errors.email}
              {...form.register('email')}
            />
          </Field>
          <Button type="submit" variant="primary" loading={isSubmitting}>
            Send reset link
          </Button>
        </form>
      )}
      <Link to="/login" className="rounded-chip text-sm text-primary-ink hover:underline">
        Back to sign in
      </Link>
    </AuthLayout>
  )
}
