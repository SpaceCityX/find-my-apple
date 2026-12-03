export type AppView = 'welcome' | 'webview'

export interface AccountCredentials {
  email: string
  password: string
  autoLaunch: boolean
  hasSaved: boolean
}

export const FIND_MY_URL = 'https://www.icloud.com/find'