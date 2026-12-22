import { ClientSecretCredential, DefaultAzureCredential } from '@azure/identity';
import { AzureToken, FetchAzureTokenOptions } from './types.js';

export function resourceScope(resource: string): string {
  const trimmed = resource.replace(/\/$/, '');
  return /\/\.default$/.test(trimmed) ? trimmed : `${trimmed}/.default`;
}

export async function fetchAzureToken(options: FetchAzureTokenOptions): Promise<AzureToken> {
  if (!options.tenantId) throw new Error('tenantId is required');
  if (!options.clientId) throw new Error('clientId is required');
  if (!options.clientSecret) throw new Error('clientSecret is required');
  if (!options.resource) throw new Error('resource is required');

  const credential = new ClientSecretCredential(options.tenantId, options.clientId, options.clientSecret);
  const timeoutMs = options.acquisitionTimeoutMs ?? 3000;
  const retries = options.retries ?? 1;
  const retryDelayMs = options.retryDelayMs ?? 1000;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Azure token acquisition timed out after ${timeoutMs}ms`)), timeoutMs);
      });
      const result = await Promise.race([credential.getToken(resourceScope(options.resource)), timeout]);
      if (!result) throw new Error('Azure returned no access token');
      return result;
    } catch (error) {
      lastError = error;
      if (attempt < retries) await new Promise(resolve => setTimeout(resolve, retryDelayMs));
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw lastError;
}

export function createDefaultAzureCredential(): DefaultAzureCredential {
  return new DefaultAzureCredential();
}
