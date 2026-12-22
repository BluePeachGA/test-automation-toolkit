import axios, { AxiosInstance, AxiosRequestConfig, Method } from 'axios';
import { ClientConfig } from './types.js';

export class HttpClient {
  readonly axios: AxiosInstance;
  readonly maxRetries: number;

  constructor(baseUrl: string, config: ClientConfig) {
    this.maxRetries = config.maxRetries ?? 3;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (config.email && config.token) {
      headers.Authorization = `Basic ${Buffer.from(`${config.email}:${config.token}`).toString('base64')}`;
    } else if (config.bearerToken) {
      headers.Authorization = `Bearer ${config.bearerToken}`;
    }
    this.axios = axios.create({ baseURL: baseUrl.replace(/\/$/, ''), headers, timeout: config.timeoutMs ?? 30000 });
  }

  async request<T>(method: Method, path: string, data?: unknown, options: AxiosRequestConfig = {}): Promise<T> {
    let attempt = 0;
    for (;;) {
      try {
        const response = await this.axios.request<T>({ ...options, method, url: path, data });
        return response.data;
      } catch (error: any) {
        const status = error.response?.status;
        const retry = attempt < this.maxRetries && (status === 429 || (status >= 500 && status <= 599));
        if (!retry) throw error;
        const retryAfter = Number(error.response?.headers?.['retry-after']);
        const delay = Number.isFinite(retryAfter) ? retryAfter * 1000 : 250 * 2 ** attempt;
        await new Promise(resolve => setTimeout(resolve, delay));
        attempt++;
      }
    }
  }
}
