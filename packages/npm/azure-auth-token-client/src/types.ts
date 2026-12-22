export type AuthMode = 'default-credential' | 'client-secret';

export interface AzureToken {
  token: string;
  expiresOnTimestamp: number;
}

export interface FetchAzureTokenOptions {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  resource: string;
  acquisitionTimeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
}

export interface AzureAuthTokenClientOptions {
  serviceTokenMap: Record<string, string>;
  authMode?: AuthMode;
  tenantId?: string;
  clientId?: string;
  clientSecret?: string;
  refreshSkewSeconds?: number;
  acquisitionTimeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
  credential?: TokenAcquirer;
}

export interface TokenAcquirer {
  getToken(scopes: string | string[], options?: { abortSignal?: AbortSignal }): Promise<AzureToken | null>;
}

export interface CachedToken {
  token: string;
  expiresOnTimestamp: number;
}
