import FormData from 'form-data';
import fs from 'node:fs/promises';
import { HttpClient } from './http.js';
import { adfToPlainText } from './adf.js';
import { AttachmentInput, ClientConfig, JiraCreateIssueInput, JiraIssue, Page } from './types.js';

export class JiraClient {
  private http: HttpClient;

  constructor(private config: ClientConfig) {
    this.http = new HttpClient(config.baseUrl, config);
  }

  async getIssue(keyOrId: string, fields?: string[]) {
    const params = fields?.length ? { fields: fields.join(',') } : undefined;
    return this.http.request<JiraIssue>('GET', `/rest/api/3/issue/${encodeURIComponent(keyOrId)}`, undefined, { params });
  }

  async searchJql(jql: string, options: { startAt?: number; maxResults?: number; fields?: string[] } = {}) {
    const data = await this.http.request<any>('GET', '/rest/api/3/search/jql', undefined, { params: { jql, startAt: options.startAt ?? 0, maxResults: options.maxResults ?? 50, fields: options.fields?.join(',') } });
    return { startAt: data.startAt ?? options.startAt ?? 0, maxResults: data.maxResults ?? options.maxResults ?? 50, total: data.total ?? data.issues?.length ?? 0, values: data.issues ?? [], isLast: data.isLast ?? ((data.startAt ?? 0) + (data.issues?.length ?? 0) >= (data.total ?? 0)) } as Page<JiraIssue>;
  }

  async searchAllJql(jql: string, options: { maxResults?: number; fields?: string[] } = {}) {
    const pageSize = options.maxResults ?? 50;
    const issues: JiraIssue[] = [];
    let startAt = 0;
    for (;;) {
      const page = await this.searchJql(jql, { startAt, maxResults: pageSize, fields: options.fields });
      issues.push(...page.values);
      if (page.isLast || !page.values.length) break;
      startAt += page.values.length;
    }
    return issues;
  }

  async getComments(issueKey: string) {
    const data = await this.http.request<any>('GET', `/rest/api/3/issue/${encodeURIComponent(issueKey)}/comment`);
    return (data.comments ?? []).map((comment: any) => ({ ...comment, plainText: adfToPlainText(comment.body) }));
  }

  async addComment(issueKey: string, body: unknown | string) {
    const adf = typeof body === 'string' ? { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: body }] }] } : body;
    return this.http.request<any>('POST', `/rest/api/3/issue/${encodeURIComponent(issueKey)}/comment`, { body: adf });
  }

  async createVersion(projectKey: string, name: string, options: Record<string, unknown> = {}) {
    return this.http.request<any>('POST', '/rest/api/3/version', { name, project: projectKey, ...options });
  }

  async lookupAccounts(query: string) {
    return this.http.request<any[]>('GET', '/rest/api/3/user/search', undefined, { params: { query, maxResults: 50 } });
  }

  async getCreateMetadata(projectKey: string, issueType?: string) {
    const data = await this.http.request<any>('GET', '/rest/api/3/issue/createmeta', undefined, { params: { projectKeys: projectKey, issuetypeNames: issueType, expand: 'projects.issuetypes.fields' } });
    return data;
  }

  resolveCascadingOption(fieldMetadata: any, parentName: string, childName: string) {
    const parent = (fieldMetadata.allowedValues ?? []).find((value: any) => value.value === parentName || value.id === parentName);
    if (!parent) throw new Error(`Unknown cascading parent: ${parentName}`);
    const child = (parent.children ?? parent.optionValues ?? []).find((value: any) => value.value === childName || value.id === childName);
    if (!child) throw new Error(`Unknown cascading child: ${childName}`);
    return { id: parent.id, value: parent.value, child: { id: child.id, value: child.value } };
  }

  async createIssue(input: JiraCreateIssueInput) {
    const fields: Record<string, unknown> = { project: { key: input.projectKey }, issuetype: { name: input.issueType }, summary: input.summary, ...input.fields };
    if (input.description) fields.description = input.description;
    const issue = await this.http.request<JiraIssue>('POST', '/rest/api/3/issue', { fields });
    if (input.link) await this.linkIssue(issue.key, input.link.type, input.link.outwardIssue);
    return issue;
  }

  async linkIssue(outwardIssue: string, linkType: string, inwardIssue: string) {
    return this.http.request<any>('POST', '/rest/api/3/issueLink', { type: { name: linkType }, inwardIssue, outwardIssue });
  }

  async uploadAttachment(issueKey: string, attachments: AttachmentInput | AttachmentInput[]) {
    const list = Array.isArray(attachments) ? attachments : [attachments];
    const form = new FormData();
    for (const attachment of list) form.append('file', attachment.content, { filename: attachment.filename, contentType: attachment.mimeType });
    return this.http.axios.request({ method: 'POST', url: `/rest/api/3/issue/${encodeURIComponent(issueKey)}/attachments`, data: form, headers: { ...form.getHeaders(), 'X-Atlassian-Token': 'no-check' } });
  }

  async uploadAttachmentFromDisk(issueKey: string, filePaths: string | string[]) {
    const paths = Array.isArray(filePaths) ? filePaths : [filePaths];
    const attachments = await Promise.all(paths.map(async path => ({ filename: path.split(/[\\/]/).pop() ?? 'attachment', content: await fs.readFile(path) })));
    return this.uploadAttachment(issueKey, attachments);
  }

  renderDescription(issue: JiraIssue) { return adfToPlainText(issue.fields?.description); }
}
