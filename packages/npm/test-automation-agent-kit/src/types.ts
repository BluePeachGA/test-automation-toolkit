export type AgentKitMode = 'disabled' | 'read-only' | 'propose';

export interface NormalizedTestDefinition {
  name: string;
  source: string;
  jiraId?: string;
  framework?: 'playwright' | 'webdriverio' | 'selenium' | 'other';
  tags?: string[];
  suite?: string;
  status?: 'pass' | 'fail' | 'skip' | 'unknown';
  durationMs?: number;
}

export interface ZephyrScope {
  projectId?: number | string;
  versionId?: number | string;
  cycleId?: number | string;
  folderId?: number | string;
  projectKey?: string;
}

export interface JiraReader {
  getIssue?(keyOrId: string): Promise<any>;
  searchJql?(jql: string, options?: any): Promise<any>;
  searchAllJql?(jql: string, options?: any): Promise<any[]>;
}

export interface ZephyrReader {
  listTestCases?(scope: ZephyrScope): Promise<any[]>;
  listExecutions?(cycleId: number | string, folderId?: number | string): Promise<any>;
  listStatuses?(): Promise<any>;
}

export interface CreateOptions {
  mode: AgentKitMode;
  jira?: JiraReader;
  zephyr?: ZephyrReader;
}

export interface TraceabilityInput {
  Test?: NormalizedTestDefinition[];
  tests?: NormalizedTestDefinition[];
  zephyrScope?: ZephyrScope;
}

export interface PlaceholderMapping {
  testName: string;
  source: string;
  jiraId: string;
  reason: 'empty' | 'placeholder' | 'invalid-format';
}

export interface DuplicateMapping {
  jiraId: string;
  tests: Array<{ name: string; source: string }>;
}

export interface CandidateJiraTest {
  jiraId: string;
  summary: string;
  key: string;
  matchScore: number;
}

export interface CandidateMapping {
  testName: string;
  source: string;
  candidates: CandidateJiraTest[];
}

export interface ZephyrCaseWithoutAutomation {
  id: string;
  name: string;
  reason: 'no-name-match' | 'outside-scope';
}

export interface ExecutionUpdateProposal {
  zephyrExecutionId?: string;
  zephyrTestCaseId?: string;
  jiraId?: string;
  proposedStatus: 'PASS' | 'FAIL' | 'SKIP';
  comment?: string;
  write: false;
}

export interface TraceabilityReport {
  mode: AgentKitMode;
  placeholders: PlaceholderMapping[];
  duplicateMappings: DuplicateMapping[];
  candidateJiraTests: CandidateMapping[];
  zephyrCasesWithoutMatchingAutomation: ZephyrCaseWithoutAutomation[];
  executionUpdateProposals: ExecutionUpdateProposal[];
  summary: {
    normalizedTests: number;
    mappedTests: number;
    placeholderCount: number;
    duplicateMappingCount: number;
  };
}
