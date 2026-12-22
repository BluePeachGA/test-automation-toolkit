import { ClientConfig } from './types.js';

export function jiraConfigFromEnv(env: Record<string, string | undefined> = process.env): ClientConfig {
  const baseUrl = env.JIRA_BASE_URL ?? env.JIRA_URL;
  if (!baseUrl) throw new Error('Set JIRA_BASE_URL (or JIRA_URL)');
  return {
    baseUrl,
    email: env.JIRA_EMAIL ?? env.JIRA_USER,
    token: env.JIRA_API_TOKEN ?? env.JIRA_TOKEN,
    bearerToken: env.JIRA_BEARER_TOKEN,
    zephyrBaseUrl: env.ZEPHYR_BASE_URL,
    maxRetries: env.HTTP_MAX_RETRIES ? Number(env.HTTP_MAX_RETRIES) : undefined,
    timeoutMs: env.HTTP_TIMEOUT_MS ? Number(env.HTTP_TIMEOUT_MS) : undefined
  };
}

export function zephyrConfigFromEnv(env: Record<string, string | undefined> = process.env): ClientConfig {
  const config = jiraConfigFromEnv(env);
  return { ...config, bearerToken: env.ZEPHYR_API_TOKEN ?? config.bearerToken, baseUrl: config.zephyrBaseUrl ?? config.baseUrl };
}
