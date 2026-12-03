import { useCallback, useEffect, useState } from 'react'
import { AccountCredentials, AppView } from '../types'
import {
  clearSavedAccount,
  isNativeAndroid,
  loadSavedAccount,
  saveAccount,
} from '../services/findMyNative'
import WelcomeScreen from '../components/WelcomeScreen'
import FindMyView from '../components/FindMyView'

export default function Home() {
  const [view, setView] = useState<AppView>('welcome')
  const [account, setAccount] = useState<AccountCredentials>({
    email: '',
    password: '',
    autoLaunch: false,
    hasSaved: false,
  })
  const [countdown, setCountdown] = useState<number | null>(null)
  const native = isNativeAndroid()

  useEffect(() => {
    let mounted = true
    loadSavedAccount().then((loaded) => {
      if (!mounted) return
      setAccount(loaded)
      if (loaded.hasSaved && loaded.autoLaunch) {
        setCountdown(2)
      }
    })
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    if (countdown === null || view !== 'welcome') return
    if (countdown <= 0) {
      setCountdown(null)
      setView('webview')
      return
    }
    const timer = setTimeout(() => {
      setCountdown((prev) => (prev === null ? null : prev - 1))
    }, 1000)
    return () => clearTimeout(timer)
  }, [countdown, view])

  const handleLaunch = useCallback(
    async ({
      email,
      password,
      remember,
      autoLaunch,
    }: {
      email: string
      password: string
      remember: boolean
      autoLaunch: boolean
    }) => {
      setCountdown(null)
      if (remember && email) {
        await saveAccount(email, password, autoLaunch)
        setAccount({ email, password, autoLaunch, hasSaved: true })
      } else {
        await clearSavedAccount()
        setAccount({ email, password, autoLaunch: false, hasSaved: false })
      }
      setView('webview')
    },
    [],
  )

  const handleClearSaved = useCallback(async () => {
    setCountdown(null)
    await clearSavedAccount()
    setAccount({ email: '', password: '', autoLaunch: false, hasSaved: false })
  }, [])

  const handleBackToWelcome = useCallback(() => {
    setCountdown(null)
    setView('welcome')
  }, [])

  // On native Android fill the full device screen; on desktop web display inside a sleek mobile frame
  if (native) {
    return (
      <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden' }}>
        {view === 'welcome' ? (
          <WelcomeScreen
            initialEmail={account.email}
            initialPassword={account.password}
            initialAutoLaunch={account.autoLaunch}
            hasSaved={account.hasSaved}
            autoLaunchCountdown={countdown}
            onCancelAutoLaunch={() => setCountdown(null)}
            onLaunch={handleLaunch}
            onClearSaved={handleClearSaved}
          />
        ) : (
          <FindMyView
            email={account.email}
            password={account.password}
            onBackToWelcome={handleBackToWelcome}
          />
        )}
      </div>
    )
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: 'var(--bg-950)',
        padding: 16,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: 390,
          height: 820,
          maxHeight: 'calc(100vh - 32px)',
          borderRadius: 50,
          background: '#0b1120',
          border: '1.5px solid rgba(255, 255, 255, 0.12)',
          boxShadow: '0 40px 80px rgba(0, 0, 0, 0.78)',
          overflow: 'hidden',
        }}
      >
        {view === 'welcome' ? (
          <WelcomeScreen
            initialEmail={account.email}
            initialPassword={account.password}
            initialAutoLaunch={account.autoLaunch}
            hasSaved={account.hasSaved}
            autoLaunchCountdown={countdown}
            onCancelAutoLaunch={() => setCountdown(null)}
            onLaunch={handleLaunch}
            onClearSaved={handleClearSaved}
          />
        ) : (
          <FindMyView
            email={account.email}
            password={account.password}
            onBackToWelcome={handleBackToWelcome}
          />
        )}
      </div>
    </div>
  )
}