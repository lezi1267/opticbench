import { useState } from 'react'
import { ShieldCheck, X } from 'lucide-react'
import { COPY, Locale } from '../i18n'
import { AuthUser, isCloudBackendConfigured, signInWithEmail, signUpWithEmail } from '../lib/backend'

interface AuthModalProps {
  open: boolean
  onClose: () => void
  onAuthenticated: (user: AuthUser) => void
  locale: Locale
}

export function AuthModal({ open, onClose, onAuthenticated, locale }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const t = COPY[locale]
  const cloudConfigured = isCloudBackendConfigured()

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const res =
        mode === 'signup'
          ? await signUpWithEmail(email.trim(), password, name.trim() || email.split('@')[0])
          : await signInWithEmail(email.trim(), password)
      if (res.error) {
        setError(res.error)
      } else if (res.user) {
        onAuthenticated(res.user)
        onClose()
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div
        className="w-full max-w-sm border border-[var(--border-strong)] bg-[var(--bg-panel)] p-5 animate-reveal"
        style={{ boxShadow: 'var(--shadow-popover)' }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="font-serif-plate text-lg font-semibold text-[var(--text-primary)]">
              {mode === 'signin' ? t.auth.signInTitle : t.auth.signUpTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {cloudConfigured ? t.auth.subtitleCloud : t.auth.subtitleLocal}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-xs text-[var(--text-secondary)]">{t.auth.nameLabel}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full border border-[var(--border-strong)] bg-[var(--bg-bench)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">{t.auth.emailLabel}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full border border-[var(--border-strong)] bg-[var(--bg-bench)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-[var(--text-secondary)]">{t.auth.passwordLabel}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              className="w-full border border-[var(--border-strong)] bg-[var(--bg-bench)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </div>

          {error && (
            <div className="border border-[var(--accent-crimson)] bg-[var(--accent-crimson)]/10 px-3 py-2 text-xs text-[var(--accent-crimson)]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !cloudConfigured}
            className="flex w-full items-center justify-center gap-1.5 bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary-ink)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{submitting ? t.auth.working : mode === 'signin' ? t.auth.submitSignIn : t.auth.submitSignUp}</span>
          </button>
        </form>

        <div className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-center">
          <button
            type="button"
            onClick={() => {
              setError(null)
              setMode((m) => (m === 'signin' ? 'signup' : 'signin'))
            }}
            className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
          >
            {mode === 'signin' ? t.auth.switchToSignUp : t.auth.switchToSignIn}
          </button>
        </div>
      </div>
    </div>
  )
}
