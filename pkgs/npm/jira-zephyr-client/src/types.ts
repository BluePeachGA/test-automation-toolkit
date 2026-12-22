export interface ClientConfig {
  baseUrl: string;
  email?: string;
  token?: string;
  bearerToken?: string;
  zephyrBaseUrl?: string;
  maxRetries?: number;
  timeoutMs?: number;
}

export interface JiraIssue {
  id: string;
  key: string;
  self: string;
  fields: Record<string, any>;
}

export interface Page<T> {
  startAt: number;
  maxResults: number;
  total: number;
  values: T[];
  isLast: boolean;
}

export interface AttachmentInput {
  filename: string;
  content: Buffer;
  mimeType?: string;
}

export interface JiraCreateIssueInput {
  projectKey: string;
  issueType: string;
  summary: string;
  description?: unknown;
  fields?: Record<string, unknown>;
  link?: { type: string; outwardIssue: string };
}

export interface ZephyrTestStep {
  id?: string;
  index?: number;
  description: string;
  expectedResult?: string;
  testData?: string;
}

export interface ZephyrExecution {
  id: string;
  testCaseId?: string;
  cycleId?: string;
  status?: string;
  comment?: string;
  [key: string]: unknown;
}
