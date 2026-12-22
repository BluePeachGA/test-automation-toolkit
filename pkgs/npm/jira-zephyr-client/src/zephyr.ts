import { HttpClient } from './http.js';
import { ClientConfig, ZephyrExecution, ZephyrTestStep } from './types.js';

export class ZephyrClient {
  private http: HttpClient;

  constructor(config: ClientConfig) {
    const baseUrl = config.zephyrBaseUrl ?? config.baseUrl;
    this.http = new HttpClient(baseUrl, { ...config, bearerToken: config.bearerToken });
  }

  private path(projectKey: string, suffix: string) { return `/public/rest/api/1.0/${suffix}`; }

  async listTestSteps(testCaseId: string) { return this.http.request<any>('GET', `/public/rest/api/1.0/testcases/${encodeURIComponent(testCaseId)}/teststeps`); }
  async addTestStep(testCaseId: string, step: ZephyrTestStep) { return this.http.request<any>('POST', `/public/rest/api/1.0/testcases/${encodeURIComponent(testCaseId)}/teststeps`, step); }
  async updateTestStep(testCaseId: string, stepId: string, step: Partial<ZephyrTestStep>) { return this.http.request<any>('PUT', `/public/rest/api/1.0/testcases/${encodeURIComponent(testCaseId)}/teststeps/${encodeURIComponent(stepId)}`, step); }
  async deleteTestStep(testCaseId: string, stepId: string) { return this.http.request<any>('DELETE', `/public/rest/api/1.0/testcases/${encodeURIComponent(testCaseId)}/teststeps/${encodeURIComponent(stepId)}`); }

  async listVersions(projectId: number | string) { return this.http.request<any>('GET', '/public/rest/api/1.0/versions', undefined, { params: { projectId } }); }
  async listCycles(projectId: number | string, versionId: number | string) { return this.http.request<any>('GET', '/public/rest/api/1.0/cycles', undefined, { params: { projectId, versionId } }); }
  async createCycle(projectId: number | string, versionId: number | string, name: string, options: Record<string, unknown> = {}) { return this.http.request<any>('POST', '/public/rest/api/1.0/cycles', { name, projectId, versionId, ...options }); }

  async ensureCycle(projectId: number | string, versionId: number | string, name: string, options: Record<string, unknown> = {}) {
    const data = await this.listCycles(projectId, versionId);
    const values = data.values ?? (Array.isArray(data) ? data : []);
    const found = values.find((cycle: any) => cycle.name === name);
    return found ?? this.createCycle(projectId, versionId, name, options);
  }

  async listFolders(projectId: number | string, versionId: number | string, cycleId: number | string) { return this.http.request<any>('GET', '/public/rest/api/1.0/folders', undefined, { params: { projectId, versionId, cycleId } }); }
  async createFolder(projectId: number | string, versionId: number | string, cycleId: number | string, name: string, options: Record<string, unknown> = {}) { return this.http.request<any>('POST', '/public/rest/api/1.0/folders', { name, projectId, versionId, cycleId, ...options }); }
  async ensureFolder(projectId: number | string, versionId: number | string, cycleId: number | string, name: string, options: Record<string, unknown> = {}) {
    const data = await this.listFolders(projectId, versionId, cycleId);
    const values = data.values ?? (Array.isArray(data) ? data : []);
    const found = values.find((folder: any) => folder.name === name);
    return found ?? this.createFolder(projectId, versionId, cycleId, name, options);
  }

  async listExecutions(cycleId: number | string, folderId?: number | string) {
    return this.http.request<any>('GET', '/public/rest/api/1.0/executions', undefined, { params: { cycleId, folderId } }); }
  async createExecution(cycleId: number | string, testCaseId: number | string, options: Record<string, unknown> = {}) { return this.http.request<ZephyrExecution>('POST', '/public/rest/api/1.0/executions', { cycleId, testCaseId, ...options }); }
  async updateExecution(executionId: number | string, update: Record<string, unknown>) { return this.http.request<ZephyrExecution>('PUT', `/public/rest/api/1.0/executions/${encodeURIComponent(String(executionId))}`, update); }
  async listStatuses() { return this.http.request<any>('GET', '/public/rest/api/1.0/statuses'); }
}
