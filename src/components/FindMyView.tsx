import { useEffect, useState } from 'react'
import { isNativeAndroid, openNativeFindMy } from '../services/findMyNative'
import { FIND_MY_URL } from '../types'

interface Props {
  email: string
  password: string
  onBackToWelcome: () => void
}

type SimStep = 'loading' | 'signin' | 'twofa' | 'signedin'

export default function FindMyView({ email, password, onBackToWelcome }: Props) {
  const native = isNativeAndroid()
  const hasCredentials = Boolean(email || password)

  const [nativeStatus, setNativeStatus] = useState<'opening' | 'returned'>('opening')
  const [simStep, setSimStep] = useState<SimStep>('loading')
  const [simEmail, setSimEmail] = useState('')
  const [simPassword, setSimPassword] = useState('')
  const [simStatusText, setSimStatusText] = useState('Connecting to icloud.com/find…')
  const [assistCollapsed, setAssistCollapsed] = useState(false)
  const [spinning, setSpinning] = useState(false)

  // On native Android APK, immediately open our in-app native FindMyWebViewActivity
  useEffect(() => {
    if (!native) return
    let cancelled = false
    setNativeStatus('opening')

    openNativeFindMy(email, password)
      .then((res) => {
        if (cancelled) return
        if (res.action === 'edit_credentials') {
          onBackToWelcome()
        } else {
          setNativeStatus('returned')
        }
      })
      .catch(() => {
        if (!cancelled) setNativeStatus('returned')
      })

    return () => {
      cancelled = true
    }
  }, [native, email, password, onBackToWelcome])

  // On web preview, simulate the native in-app WebView loading & auto-populating Apple ID/password
  useEffect(() => {
    if (native) return
    setSimStep('loading')
    setSimEmail('')
    setSimPassword('')
    setSimStatusText('Loading icloud.com/find…')

    const t1 = setTimeout(() => {
      setSimStep('signin')
      setSimStatusText(
        hasCredentials ? 'Auto-populating saved Apple ID…' : 'Enter your Apple ID to sign in',
      )
    }, 550)

    const t2 = setTimeout(() => {
      if (email) {
        setSimEmail(email)
        setSimStatusText('Apple ID auto-filled')
      }
    }, 1050)

    const t3 = setTimeout(() => {
      if (password) {
        setSimPassword(password)
        setSimStatusText('Password auto-filled — ready to sign in')
      }
    }, 1500)

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [native, email, password, hasCredentials])

  const handleReload = () => {
    setSpinning(true)
    setTimeout(() => setSpinning(false), 750)
    if (!native) {
      setSimStep('signin')
      if (email) setSimEmail(email)
      if (password) setSimPassword(password)
      setSimStatusText(hasCredentials ? 'Auto-fill refreshed' : 'Page reloaded')
    }
  }

  // Native Android fallback state (visible if user dismisses native WebView activity)
  if (native) {
    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, #090d18, #0c1220)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 28,
          textAlign: 'center',
          gap: 16,
        }}
      >
        <div
          style={{
            width: 68,
            height: 68,
            borderRadius: 20,
            background: 'linear-gradient(145deg, #2563eb, #1d4ed8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 12px 32px rgba(37, 99, 235, 0.35)',
          }}
        >
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </div>

        <div>
          <div style={{ fontSize: 19, fontWeight: 800, marginBottom: 6 }}>
            {nativeStatus === 'opening' ? 'Opening Find My…' : 'Find My Closed'}
          </div>
          <div style={{ fontSize: 13, color: '#94a3b8', lineHeight: 1.5, maxWidth: 260 }}>
            {hasCredentials
              ? `Auto-fill ready for ${email}. Persistent cookies keep your session active after 2FA.`
              : 'Sign in with your Apple ID inside the in-app Find My browser.'}
          </div>
        </div>

        <button
          type="button"
          className="fma-btn-primary"
          style={{ maxWidth: 260 }}
          onClick={() => openNativeFindMy(email, password)}
        >
          Re-open Find My iPhone
        </button>

        <button
          type="button"
          onClick={onBackToWelcome}
          style={{
            padding: '12px 22px',
            borderRadius: 13,
            border: '1px solid rgba(255, 255, 255, 0.12)',
            background: 'rgba(255, 255, 255, 0.05)',
            color: '#cbd5e1',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          ← Edit Saved Credentials
        </button>
      </div>
    )
  }

  // Web interactive preview matching the native Android FindMyWebViewActivity layout
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: '#090d18',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top In-App Browser Chrome */}
      <div
        style={{
          padding: '38px 12px 10px',
          background: '#0e1526',
          borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={onBackToWelcome}
          style={{
            padding: '7px 10px',
            borderRadius: 10,
            border: 'none',
            background: '#1b253c',
            color: '#e2e8f0',
            fontSize: 12,
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
            flexShrink: 0,
          }}
        >
          ‹ Account
        </button>

        <div style={{ flex: 1, textAlign: 'center', minWidth: 0 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: '#f8fafc',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            🔒 icloud.com/find
          </div>
          <div
            style={{
              fontSize: 10,
              color: '#34d399',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {simStatusText}
          </div>
        </div>

        <button
          type="button"
          aria-label="Reload"
          onClick={handleReload}
          style={{
            width: 32,
            height: 32,
            borderRadius: 10,
            border: 'none',
            background: '#1b253c',
            color: '#cbd5e1',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            style={{ animation: spinning ? 'spin 0.75s linear infinite' : 'none' }}
          >
            <path d="M23 4v6h-6M1 20v-6h6" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
          </svg>
        </button>
      </div>

      {/* Main WebView Surface */}
      <div
        style={{
          flex: 1,
          position: 'relative',
          overflowY: 'auto',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          background: 'linear-gradient(180deg, #0d1424 0%, #090e1a 100%)',
        }}
      >
        {simStep === 'loading' && (
          <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                border: '2.5px solid rgba(59, 130, 246, 0.25)',
                borderTopColor: '#3b82f6',
                margin: '0 auto 12px',
                animation: 'spin 0.8s linear infinite',
              }}
            />
            Opening {FIND_MY_URL}…
          </div>
        )}

        {simStep === 'signin' && (
          <div
            style={{
              width: '100%',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.09)',
              borderRadius: 20,
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: 4 }}>
              <div style={{ fontSize: 11, color: '#60a5fa', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 4 }}>
                In-App WebView Preview
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#f8fafc' }}>
                Sign in with Apple Account
              </div>
            </div>

            <div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 5 }}>
                Email or Phone Number
              </div>
              <input
                className="fma-input"
                type="email"
                value={simEmail}
                onChange={(e) => setSimEmail(e.target.value)}
                placeholder="Apple Account"
              />
            </div>

            <div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 5 }}>
                Password
              </div>
              <input
                className="fma-input"
                type="password"
                value={simPassword}
                onChange={(e) => setSimPassword(e.target.value)}
                placeholder="Password"
              />
            </div>

            <button
              type="button"
              className="fma-btn-primary"
              style={{ marginTop: 4 }}
              onClick={() => {
                setSimStep('twofa')
                setSimStatusText('2FA verification — tap Trust Browser to persist')
              }}
            >
              Continue to Find My →
            </button>

            <a
              href={FIND_MY_URL}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                textAlign: 'center',
                fontSize: 11,
                color: '#64748b',
                textDecoration: 'underline',
                marginTop: 2,
              }}
            >
              Open real icloud.com/find in new tab
            </a>
          </div>
        )}

        {simStep === 'twofa' && (
          <div
            style={{
              width: '100%',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.09)',
              borderRadius: 20,
              padding: 20,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ fontSize: 17, fontWeight: 800 }}>Two-Factor Authentication</div>
            <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5 }}>
              On your Android APK, enter Apple&apos;s 6-digit code once and tap{' '}
              <strong style={{ color: '#f8fafc' }}>Trust</strong>. Persistent WebView
              cookies keep you signed in on future opens.
            </div>
            <button
              type="button"
              className="fma-btn-primary"
              onClick={() => {
                setSimStep('signedin')
                setSimStatusText('Session active · Cookies persisted')
              }}
            >
              Simulate Verified &amp; Trust Browser
            </button>
          </div>
        )}

        {simStep === 'signedin' && (
          <div
            style={{
              width: '100%',
              background: 'rgba(52, 211, 153, 0.08)',
              border: '1px solid rgba(52, 211, 153, 0.24)',
              borderRadius: 20,
              padding: 20,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ fontSize: 17, fontWeight: 800, color: '#34d399' }}>
              Find My Session Active
            </div>
            <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.5 }}>
              Signed in as <strong>{simEmail || email || 'Apple ID'}</strong>. Next time
              you open the APK, Android WebView loads your trusted session directly.
            </div>
            <button
              type="button"
              onClick={() => setSimStep('signin')}
              style={{
                padding: '10px 16px',
                borderRadius: 12,
                border: '1px solid rgba(255, 255, 255, 0.14)',
                background: 'rgba(255, 255, 255, 0.06)',
                color: '#e2e8f0',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              Replay Auto-Fill Flow
            </button>
          </div>
        )}

        {hasCredentials && assistCollapsed && (
          <button
            type="button"
            onClick={() => setAssistCollapsed(false)}
            style={{
              position: 'absolute',
              right: 12,
              bottom: 12,
              padding: '8px 12px',
              borderRadius: 10,
              border: 'none',
              background: '#1d4ed8',
              color: 'white',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            🔑 Auto-Fill
          </button>
        )}
      </div>

      {/* Bottom Native Auto-Fill Assist Bar */}
      {hasCredentials && !assistCollapsed && (
        <div
          style={{
            padding: '8px 10px 12px',
            background: '#0e1526',
            borderTop: '1px solid rgba(255, 255, 255, 0.07)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={() => {
              setSimEmail(email)
              setSimStatusText('Apple ID filled via assist bar')
            }}
            style={{
              flex: 1,
              padding: '9px 10px',
              borderRadius: 10,
              border: 'none',
              background: '#2563eb',
              color: 'white',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            Fill Apple ID
          </button>
          <button
            type="button"
            onClick={() => {
              setSimPassword(password)
              setSimStatusText('Password filled via assist bar')
            }}
            style={{
              flex: 1,
              padding: '9px 10px',
              borderRadius: 10,
              border: 'none',
              background: '#1e3a5f',
              color: '#e2e8f0',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            Fill Password
          </button>
          <button
            type="button"
            onClick={() => setAssistCollapsed(true)}
            style={{
              padding: '9px 11px',
              borderRadius: 10,
              border: 'none',
              background: '#182135',
              color: '#94a3b8',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            Hide
          </button>
        </div>
      )}
    </div>
  )
}
