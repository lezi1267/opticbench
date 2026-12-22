import { useEffect, useState } from 'react'
import { CheckCircle2, HardDrive, MailCheck, ShieldCheck, X } from 'lucide-react'
import { COPY, Locale, localizeBackendError } from '../i18n'
import {
  AuthUser,
  confirmEmailSignUp,
  isCloudBackendConfigured,
  resendEmailSignUpCode,
  signInWithEmail,
  signUpWithEmail
} from '../lib/backend'

interface AuthModalProps {
  open: boolean
  onClose: () => void
  onAuthenticated: (user: AuthUser) => void
  locale: Locale
}

export function AuthModal({ open, onClose, onAuthenticated, locale }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'confirm'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const t = COPY[locale]
  const cloudConfigured = isCloudBackendConfigured()

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setSubmitting(true)
    try {
      if (mode === 'confirm') {
        const res = await confirmEmailSignUp(email.trim(), code.trim(), password)
        if (res.error) {
          setError(localizeBackendError(res.error, locale))
        } else if (res.user) {
          onAuthenticated(res.user)
          onClose()
        }
        return
      }

      const res =
        mode === 'signup'
          ? await signUpWithEmail(email.trim(), password, name.trim() || email.split('@')[0])
          : await signInWithEmail(email.trim(), password)

      if (res.needsConfirmation) {
        setMode('confirm')
        setNotice(
          locale === 'zh'
            ? `验证码已发送至 ${email.trim()}，请查收邮件并输入 6 位验证码。`
            : `We sent a 6-digit verification code to ${email.trim()}. Enter it below to finish.`
        )
        return
      }

      if (res.error) {
        setError(localizeBackendError(res.error, locale))
      } else if (res.user) {
        onAuthenticated(res.user)
        onClose()
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleResend = async () => {
    setError(null)
    setNotice(null)
    const res = await resendEmailSignUpCode(email.trim())
    if (res.error) {
      setError(localizeBackendError(res.error, locale))
    } else {
      setNotice(
        locale === 'zh'
          ? '已重新发送 6 位验证码，请检查邮箱（含垃圾邮件箱）。'
          : 'A new 6-digit verification code has been sent to your email.'
      )
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div
        className="w-full max-w-sm border border-[var(--border-strong)] bg-[var(--bg-panel)] p-5 animate-reveal"
        style={{ boxShadow: 'var(--shadow-popover)' }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="font-serif-plate text-lg font-semibold text-[var(--text-primary)]">
              {!cloudConfigured
                ? locale === 'zh'
                  ? '本地离线模式'
                  : 'Local Offline Mode'
                : mode === 'signin'
                  ? t.auth.signInTitle
                  : mode === 'signup'
                    ? t.auth.signUpTitle
                    : locale === 'zh'
                      ? '验证邮箱'
                      : 'Verify Email'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              {cloudConfigured ? t.auth.subtitleCloud : t.auth.subtitleLocal}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={locale === 'zh' ? '关闭登录窗口' : 'Close sign-in modal'}
            className="p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!cloudConfigured ? (
          <div className="mt-4 space-y-3">
            <div className="border border-[var(--border-subtle)] bg-[var(--bg-bench)] p-3.5 text-xs text-[var(--text-secondary)]">
              <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                <HardDrive className="h-4 w-4 text-[var(--accent-primary)]" />
                <span>{locale === 'zh' ? '无需登录，已解锁全部本地实验能力' : 'Full lab features ready — no sign-in needed'}</span>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-[11.5px] leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-emerald)]" />
                  <span>
                    {locale === 'zh'
                      ? '实时 3D 追迹、DLS 自动优化、点列图 / MTF / 像差分析全功能可用'
                      : 'Exact 3D ray tracing, DLS optimization, Spot/MTF/Ray Fan & Abbe glass map'}
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-emerald)]" />
                  <span>
                    {locale === 'zh'
                      ? '方案保存、快照对比与闯关进度自动保存在当前浏览器本地存储'
                      : 'Saved benches, before/after snapshots, and lab progress persist locally in this browser'}
                  </span>
                </li>
                <li className="flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-emerald)]" />
                  <span>
                    {locale === 'zh'
                      ? '支持一键分享链接及 Zemax (.zmx)、CSV、JSON、PNG 工程导出'
                      : 'Instant shareable URLs plus Zemax (.zmx), CSV, JSON, and PNG exports'}
                  </span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex w-full items-center justify-center bg-[var(--accent-primary)] px-3 py-2 text-xs font-semibold text-[var(--accent-primary-ink)] transition-colors hover:bg-[var(--accent-primary-hover)]"
            >
              {locale === 'zh' ? '知道了，继续实验' : 'Got It, Back to Lab'}
            </button>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === 'confirm' ? (
            <>
              <div className="text-xs text-[var(--text-secondary)]">
                {locale === 'zh' ? '目标邮箱：' : 'Email: '}
                <span className="font-mono-num font-semibold text-[var(--text-primary)]">{email}</span>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                  {locale === 'zh' ? '6 位邮箱验证码' : '6-Digit Verification Code'}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  placeholder="123456"
                  autoComplete="one-time-code"
                  className="font-mono-num w-full border border-[var(--border-strong)] bg-[var(--bg-bench)] px-3 py-2 text-sm tracking-widest text-[var(--text-primary)]"
                />
              </div>
            </>
          ) : (
            <>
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
                {mode === 'signup' && (
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {locale === 'zh'
                      ? '需至少 8 位，包含大小写字母、数字与符号（如 Optic@2026）。'
                      : 'Min 8 chars with uppercase, lowercase, number, and symbol.'}
                  </p>
                )}
              </div>
            </>
          )}

          {notice && (
            <div className="border border-[var(--accent-emerald)] bg-[var(--accent-emerald)]/10 px-3 py-2 text-xs text-[var(--accent-emerald)]">
              {notice}
            </div>
          )}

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
            {mode === 'confirm' ? <MailCheck className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
            <span>
              {submitting
                ? t.auth.working
                : mode === 'signin'
                  ? t.auth.submitSignIn
                  : mode === 'signup'
                    ? t.auth.submitSignUp
                    : locale === 'zh'
                      ? '验证并登录'
                      : 'Verify & Sign In'}
            </span>
          </button>
        </form>

        <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3 text-center">
          {mode === 'confirm' ? (
            <>
              <button
                type="button"
                onClick={handleResend}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                {locale === 'zh' ? '没收到邮件？重新发送验证码' : 'Resend verification code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null)
                  setNotice(null)
                  setMode('signin')
                }}
                className="text-xs text-[var(--text-muted)] hover:underline"
              >
                {t.auth.switchToSignIn}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setError(null)
                setNotice(null)
                setMode((m) => (m === 'signin' ? 'signup' : 'signin'))
              }}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              {mode === 'signin' ? t.auth.switchToSignUp : t.auth.switchToSignIn}
            </button>
          )}
        </div>
          </>
        )}
      </div>
    </div>
  )
}
