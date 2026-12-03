import { Capacitor } from '@capacitor/core'
import { FindMyWebView } from 'findmy-webview'
import { AccountCredentials, FIND_MY_URL } from '../types'

const KEY_EMAIL = 'fma_email'
const KEY_PASS = 'fma_pass'
const KEY_AUTO_LAUNCH = 'fma_auto_launch'

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
}

export async function loadSavedAccount(): Promise<AccountCredentials> {
  if (isNativeAndroid()) {
    try {
      const res = await FindMyWebView.loadCredentials()
      return {
        email: res.email || '',
        password: res.password || '',
        autoLaunch: Boolean(res.autoLaunch),
        hasSaved: Boolean(res.hasSaved),
      }
    } catch {
      // Fall through to localStorage fallback
    }
  }

  try {
    const email = localStorage.getItem(KEY_EMAIL) || ''
    const password = localStorage.getItem(KEY_PASS) || ''
    const autoLaunch = localStorage.getItem(KEY_AUTO_LAUNCH) === 'true'
    return {
      email,
      password,
      autoLaunch,
      hasSaved: Boolean(email),
    }
  } catch {
    return { email: '', password: '', autoLaunch: false, hasSaved: false }
  }
}

export async function saveAccount(
  email: string,
  password: string,
  autoLaunch: boolean,
): Promise<void> {
  if (isNativeAndroid()) {
    try {
      await FindMyWebView.saveCredentials({ email, password, autoLaunch })
      return
    } catch {
      // Fall through to localStorage fallback
    }
  }

  try {
    localStorage.setItem(KEY_EMAIL, email)
    localStorage.setItem(KEY_PASS, password)
    localStorage.setItem(KEY_AUTO_LAUNCH, String(autoLaunch))
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
}

export async function clearSavedAccount(): Promise<void> {
  if (isNativeAndroid()) {
    try {
      await FindMyWebView.clearCredentials()
    } catch {
      // Fall through to localStorage cleanup
    }
  }

  try {
    localStorage.removeItem(KEY_EMAIL)
    localStorage.removeItem(KEY_PASS)
    localStorage.removeItem(KEY_AUTO_LAUNCH)
  } catch {
    // Ignore storage cleanup errors
  }
}

export async function openNativeFindMy(
  email: string,
  password: string,
): Promise<{ closed: boolean; action?: 'done' | 'edit_credentials' }> {
  return FindMyWebView.open({
    url: FIND_MY_URL,
    email,
    password,
  })
}
