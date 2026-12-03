import { FormEvent, useEffect, useState } from 'react'

interface Props {
  initialEmail: string
  initialPassword: string
  initialAutoLaunch: boolean
  hasSaved: boolean
  autoLaunchCountdown: number | null
  onCancelAutoLaunch: () => void
  onLaunch: (options: {
    email: string
    password: string
    remember: boolean
    autoLaunch: boolean
  }) => void
  onClearSaved: () => void
}

export default function WelcomeScreen({
  initialEmail,
  initialPassword,
  initialAutoLaunch,
  hasSaved,
  autoLaunchCountdown,
  onCancelAutoLaunch,
  onLaunch,
  onClearSaved,
}: Props) {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState(initialPassword)
  const [remember, setRemember] = useState(true)
  const [autoLaunch, setAutoLaunch] = useState(initialAutoLaunch)
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    setEmail(initialEmail)
    setPassword(initialPassword)
    setAutoLaunch(initialAutoLaunch)
  }, [initialEmail, initialPassword, initialAutoLaunch])

  const hasTypedCredentials = Boolean(email.trim() || password)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    onCancelAutoLaunch()
    onLaunch({
      email: email.trim(),
      password,
      remember,
      autoLaunch: remember && autoLaunch,
    })
  }

  const handleClear = () => {
    onCancelAutoLaunch()
    setEmail('')
    setPassword('')
    setAutoLaunch(false)
    onClearSaved()
  }

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background:
          'radial-gradient(circle at 50% -10%, rgba(37, 99, 235, 0.22), transparent 55%), linear-gradient(180deg, #090d18 0%, #0b1120 100%)',
        display: 'flex',
        flexDirection: 'column',
        padding: '44px 22px 28px',
        overflowY: 'auto',
      }}
    >
      {/* Header / Brand */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          marginBottom: 24,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 72,
            height: 72,
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: -4,
              borderRadius: '50%',
              border: '1.5px solid rgba(59, 130, 246, 0.45)',
              animation: 'radarPulse 2.8s ease-out infinite',
            }}
          />
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 22,
              background: 'linear-gradient(145deg, #2563eb, #1d4ed8)',
              boxShadow: '0 14px 36px rgba(37, 99, 235, 0.38)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg
              width="34"
              height="34"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" opacity="0.35" />
              <circle cx="12" cy="12" r="4.5" opacity="0.7" />
              <circle cx="12" cy="12" r="1.8" fill="white" />
              <path d="M12 3v3" />
            </svg>
          </div>
        </div>

        <h1
          style={{
            fontSize: 25,
            fontWeight: 800,
            letterSpacing: '-0.03em',
            color: '#f8fafc',
            marginBottom: 6,
          }}
        >
          Find My Apple
        </h1>
        <p
          style={{
            fontSize: 13,
            color: '#94a3b8',
            lineHeight: 1.45,
            maxWidth: 260,
          }}
        >
          Save your Apple ID once and jump straight into iCloud Find My with
          auto-fill.
        </p>
      </div>

      {/* Optional Auto-launch countdown banner */}
      {autoLaunchCountdown !== null && (
        <div
          style={{
            marginBottom: 16,
            padding: '11px 14px',
            borderRadius: 14,
            background: 'rgba(59, 130, 246, 0.14)',
            border: '1px solid rgba(59, 130, 246, 0.32)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, color: '#93c5fd' }}>
            Opening Find My in {autoLaunchCountdown}s…
          </div>
          <button
            type="button"
            onClick={onCancelAutoLaunch}
            style={{
              padding: '5px 10px',
              borderRadius: 8,
              border: '1px solid rgba(255, 255, 255, 0.16)',
              background: 'rgba(255, 255, 255, 0.08)',
              color: '#f8fafc',
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            Edit instead
          </button>
        </div>
      )}

      {/* Main Credentials Form Card */}
      <form
        onSubmit={handleSubmit}
        style={{
          background: 'rgba(255, 255, 255, 0.035)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 22,
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {hasSaved && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '9px 12px',
              borderRadius: 12,
              background: 'rgba(52, 211, 153, 0.1)',
              border: '1px solid rgba(52, 211, 153, 0.22)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#34d399"
                strokeWidth="2.5"
                style={{ flexShrink: 0 }}
              >
                <path d="M9 12l2 2 4-4" />
                <circle cx="12" cy="12" r="10" />
              </svg>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#34d399',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                Saved on device — ready to auto-fill
              </span>
            </div>
            <button
              type="button"
              onClick={handleClear}
              style={{
                background: 'none',
                border: 'none',
                color: '#f87171',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                flexShrink: 0,
                fontFamily: 'inherit',
              }}
            >
              Clear
            </button>
          </div>
        )}

        {/* Apple ID input */}
        <div>
          <label
            htmlFor="fma-email"
            style={{
              display: 'block',
              fontSize: 11,
              fontWeight: 600,
              color: '#94a3b8',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              marginBottom: 7,
            }}
          >
            Apple ID
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="fma-email"
              className="fma-input"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => {
                onCancelAutoLaunch()
                setEmail(e.target.value)
              }}
              placeholder="name@icloud.com"
              style={{ paddingRight: email ? 38 : 14 }}
            />
            {email && (
              <button
                type="button"
                aria-label="Clear Apple ID"
                onClick={() => setEmail('')}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  border: 'none',
                  background: 'rgba(255, 255, 255, 0.1)',
                  color: '#cbd5e1',
                  fontSize: 12,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                ×
              </button>
            )}
          </div>
        </div>

        {/* Password input */}
        <div>
          <label
            htmlFor="fma-password"
            style={{
              display: 'block',
              fontSize: 11,
              fontWeight: 600,
              color: '#94a3b8',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              marginBottom: 7,
            }}
          >
            Password
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="fma-password"
              className="fma-input"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                onCancelAutoLaunch()
                setPassword(e.target.value)
              }}
              placeholder="••••••••••••"
              style={{ paddingRight: 44 }}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((v) => !v)}
              style={{
                position: 'absolute',
                right: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                padding: 4,
              }}
            >
              {showPassword ? (
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Preferences switches */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            paddingTop: 2,
          }}
        >
          <ToggleRow
            label="Remember Apple ID & password"
            hint="Encrypted locally on this device"
            checked={remember}
            onChange={(next) => {
              setRemember(next)
              if (!next) setAutoLaunch(false)
            }}
          />

          {remember && (
            <ToggleRow
              label="Auto-open Find My on launch"
              hint="Skip straight to icloud.com/find next time"
              checked={autoLaunch}
              onChange={setAutoLaunch}
            />
          )}
        </div>

        {/* Primary Launch CTA */}
        <button id="welcome-launch-btn" type="submit" className="fma-btn-primary">
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          {hasTypedCredentials ? 'Sign In & Open Find My' : 'Open Find My iPhone'}
        </button>
      </form>

      {/* Footer privacy note */}
      <div
        style={{
          marginTop: 'auto',
          paddingTop: 18,
          textAlign: 'center',
          fontSize: 11,
          color: '#64748b',
          lineHeight: 1.5,
        }}
      >
        Opens <span style={{ color: '#94a3b8' }}>icloud.com/find</span> inside the
        app with persistent cookies &amp; Apple-only domain guard. Credentials never
        leave your device.
      </div>
    </div>
  )
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '10px 12px',
        borderRadius: 13,
        background: 'rgba(255, 255, 255, 0.03)',
        border: '1px solid rgba(255, 255, 255, 0.06)',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9' }}>
          {label}
        </div>
        <div style={{ fontSize: 11, color: '#64748b', marginTop: 1 }}>{hint}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        style={{
          width: 44,
          height: 25,
          borderRadius: 13,
          border: 'none',
          background: checked ? '#2563eb' : 'rgba(255, 255, 255, 0.14)',
          cursor: 'pointer',
          position: 'relative',
          transition: 'background 0.18s ease',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 2.5,
            left: checked ? 21.5 : 2.5,
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: '#ffffff',
            boxShadow: '0 1px 4px rgba(0, 0, 0, 0.35)',
            transition: 'left 0.18s ease',
          }}
        />
      </button>
    </div>
  )
}
