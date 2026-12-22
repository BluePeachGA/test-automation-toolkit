import { ClientSecretCredential, DefaultAzureCredential } from '@azure/identity';
import { createAzureAuthTokenClient } from './client.js';
import { AzureAuthTokenClientOptions, AuthMode, TokenAcquirer } from './types.js';

export interface AzureEnvironment {
  AZURE_TENANT_ID?: string;
  AZURE_CLIENT_ID?: string;
  AZURE_CLIENT_SECRET?: string;
  AZURE_AUTH_MODE?: string;
}

export function authModeFromEnv(env: AzureEnvironment = process.env as AzureEnvironment): AuthMode {
  const mode = env.AZURE_AUTH_MODE?.toLowerCase();
  return mode === 'client-secret' ? 'client-secret' : 'default-credential';
}

export function credentialFromEnv(env: AzureEnvironment = process.env as AzureEnvironment): TokenAcquirer {
  const mode = authModeFromEnv(env);
  if (mode === 'client-secret') {
    if (!env.AZURE_TENANT_ID || !env.AZURE_CLIENT_ID || !env.AZURE_CLIENT_SECRET) {
      throw new Error('AZURE_TENANT_ID, AZURE_CLIENT_ID, and AZURE_CLIENT_SECRET are required for client-secret mode');
    }
    return new ClientSecretCredential(env.AZURE_TENANT_ID, env.AZURE_CLIENT_ID, env.AZURE_CLIENT_SECRET);
  }
  return new DefaultAzureCredential();
}

export function createAzureAuthTokenClientFromEnv(
  serviceTokenMap: Record<string, string>,
  env: AzureEnvironment = process.env as AzureEnvironment,
  overrides: Partial<AzureAuthTokenClientOptions> = {}
) {
  return createAzureAuthTokenClient({
    serviceTokenMap,
    authMode: authModeFromEnv(env),
    tenantId: env.AZURE_TENANT_ID,
    clientId: env.AZURE_CLIENT_ID,
    clientSecret: env.AZURE_CLIENT_SECRET,
    credential: overrides.credential ?? credentialFromEnv(env),
    ...overrides
  });
}
