export interface OpenOptions {
  url: string;
  email?: string;
  password?: string;
}

export interface OpenResult {
  closed: boolean;
  action?: 'done' | 'edit_credentials';
}

export interface SaveCredentialsOptions {
  email: string;
  password: string;
  autoLaunch: boolean;
}

export interface LoadedCredentials {
  email: string;
  password: string;
  autoLaunch: boolean;
  hasSaved: boolean;
}

export interface FindMyWebViewPlugin {
  open(options: OpenOptions): Promise<OpenResult>;
  saveCredentials(options: SaveCredentialsOptions): Promise<void>;
  loadCredentials(): Promise<LoadedCredentials>;
  clearCredentials(): Promise<void>;
}

export declare const FindMyWebView: FindMyWebViewPlugin;
