import { ClientSecretCredential, DefaultAzureCredential } from '@azure/identity';
import { expiresOnTimestamp } from './jwt.js';
import { AzureAuthTokenClientOptions, AzureToken, CachedToken, TokenAcquirer } from './types.js';

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function resourceScope(resource: string): string {
  const trimmed = resource.replace(/\/$/, '');
  return /\/\.default$/.test(trimmed) ? trimmed : `${trimmed}/.default`;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Azure token acquisition timed out after ${timeoutMs}ms`)), timeoutMs);
  });
  try { return await Promise.race([promise, timeout]); }
  finally { if (timer) clearTimeout(timer); }
}

export class AzureAuthTokenClient {
  readonly options: Required<Pick<AzureAuthTokenClientOptions, 'refreshSkewSeconds' | 'acquisitionTimeoutMs' | 'retries' | 'retryDelayMs'>>;
  readonly credential: TokenAcquirer;
  readonly serviceTokenMap: Record<string, string>;
  private cache = new Map<string, CachedToken>();
  private inflight = new Map<string, Promise<string>>();

  constructor(options: AzureAuthTokenClientOptions) {
    if (!options.serviceTokenMap || typeof options.serviceTokenMap !== 'object') throw new Error('serviceTokenMap is required');
    this.serviceTokenMap = Object.fromEntries(Object.entries(options.serviceTokenMap).map(([key, value]) => [key.toLowerCase(), value]));
    this.options = {
      refreshSkewSeconds: options.refreshSkewSeconds ?? 120,
      acquisitionTimeoutMs: options.acquisitionTimeoutMs ?? 3000,
      retries: options.retries ?? 1,
      retryDelayMs: options.retryDelayMs ?? 1000
    };
    if (options.authMode === 'client-secret') {
      if (!options.tenantId || !options.clientId || !options.clientSecret) {
        throw new Error('tenantId, clientId, and clientSecret are required for client-secret authMode');
      }
      this.credential = options.credential ?? new ClientSecretCredential(options.tenantId, options.clientId, options.clientSecret);
    } else {
      this.credential = options.credential ?? new DefaultAzureCredential();
    }
  }

  private async acquire(resource: string): Promise<AzureToken> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= this.options.retries; attempt++) {
      try {
        const acquired = await withTimeout(Promise.resolve(this.credential.getToken(resourceScope(resource))), this.options.acquisitionTimeoutMs);
        if (!acquired?.token) throw new Error(`Azure returned no access token for resource ${resource}`);
        return { token: acquired.token, expiresOnTimestamp: expiresOnTimestamp(acquired.token, acquired.expiresOnTimestamp) };
      } catch (error) {
        lastError = error;
        if (attempt < this.options.retries) await delay(this.options.retryDelayMs);
      }
    }
    throw lastError;
  }

  async getToken(serviceKey: string): Promise<string> {
    const key = serviceKey.toLowerCase();
    const resource = this.serviceTokenMap[key];
    if (!resource) throw new Error(`Unknown Azure/APIM service key: ${serviceKey}`);

    const cached = this.cache.get(key);
    if (cached && cached.expiresOnTimestamp - this.options.refreshSkewSeconds * 1000 > Date.now()) return cached.token;

    const existing = this.inflight.get(key);
    if (existing) return existing;

    const request = this.acquire(resource).then(acquired => {
      this.cache.set(key, { token: acquired.token, expiresOnTimestamp: acquired.expiresOnTimestamp });
      return acquired.token;
    }).finally(() => { this.inflight.delete(key); });
    this.inflight.set(key, request);
    return request;
  }

  async getTokenForUrl(url: string): Promise<string> {
    const normalized = url.toLowerCase();
    let matchedKey: string | undefined;

    for (const [key, resource] of Object.entries(this.serviceTokenMap)) {
      if (normalized.includes(key) || normalized.includes(resource.toLowerCase().replace(/\/$/, '').split('/').pop() ?? '')) {
        matchedKey = key;
        break;
      }
    }

    if (!matchedKey) {
      try {
        const parsed = new URL(url);
        matchedKey = Object.keys(this.serviceTokenMap).find(key => normalized.includes(key) || parsed.hostname.toLowerCase().includes(key));
      } catch {}
    }

    if (!matchedKey) throw new Error(`Unable to resolve an Azure/APIM service key from URL: ${url}`);
    return this.getToken(matchedKey);
  }

  invalidate(serviceKey: string): void {
    this.cache.delete(serviceKey.toLowerCase());
  }

  invalidateAll(): void {
    this.cache.clear();
  }
}

export function createAzureAuthTokenClient(options: AzureAuthTokenClientOptions): AzureAuthTokenClient {
  return new AzureAuthTokenClient(options);
}
