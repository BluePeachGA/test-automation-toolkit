import { escapeJql, isPlaceholder, isValidJiraId, jiraIdOf, nameScore, normalizeTestDefinitions } from './normalization.js';
import { CreateOptions, CandidateJiraTest, ExecutionUpdateProposal, TraceabilityInput, TraceabilityReport } from './types.js';

export class TestAutomationAgentKit {
  constructor(private options: CreateOptions) {
    if (!['disabled', 'read-only', 'propose'].includes(options.mode)) throw new Error(`Unknown agent kit mode: ${options.mode}`);
  }

  assertAllowed() {
    if (this.options.mode === 'disabled') throw new Error('Test automation agent kit is disabled');
  }

  async buildTraceabilityReport(input: TraceabilityInput): Promise<TraceabilityReport> {
    this.assertAllowed();
    const tests = normalizeTestDefinitions(input.Test ?? input.tests ?? []);
    const placeholders = [] as TraceabilityReport['placeholders'];
    const duplicateGroups = new Map<string, Array<{ name: string; source: string }>>();

    for (const test of tests) {
      const jiraId = jiraIdOf(test.jiraId);
      if (isPlaceholder(test.jiraId)) {
        placeholders.push({ testName: test.name, source: test.source, jiraId, reason: !jiraId ? 'empty' : 'placeholder' });
      } else if (!isValidJiraId(jiraId)) {
        placeholders.push({ testName: test.name, source: test.source, jiraId, reason: 'invalid-format' });
      } else {
        const group = duplicateGroups.get(jiraId) ?? [];
        group.push({ name: test.name, source: test.source });
        duplicateGroups.set(jiraId, group);
      }
    }

    const duplicateMappings = [...duplicateGroups.entries()].filter(([, mapped]) => mapped.length > 1).map(([jiraId, mapped]) => ({ jiraId, tests: mapped }));
    const candidateJiraTests: TraceabilityReport['candidateJiraTests'] = [];

    if (this.options.jira) {
      for (const test of tests) {
        if (test.jiraId && isValidJiraId(test.jiraId)) continue;
        let candidates: any[] = [];
        if (this.options.jira.searchAllJql) {
          candidates = await this.options.jira.searchAllJql(`text ~ "${escapeJql(test.name)}"`, { fields: ['summary', 'issuetype'] });
        } else if (this.options.jira.searchJql) {
          const result = await this.options.jira.searchJql(`text ~ "${escapeJql(test.name)}"`, { maxResults: 10, fields: ['summary', 'issuetype'] });
          candidates = result.values ?? result.issues ?? (Array.isArray(result) ? result : []);
        }
        const mapped: CandidateJiraTest[] = candidates.slice(0, 10).map((issue: any) => {
          const summary = issue.fields?.summary ?? issue.summary ?? '';
          return { jiraId: issue.key ?? issue.id, summary, key: issue.key ?? issue.id, matchScore: nameScore(test.name, summary) };
        }).filter(candidate => candidate.matchScore >= 0.2).sort((a, b) => b.matchScore - a.matchScore);
        if (mapped.length) candidateJiraTests.push({ testName: test.name, source: test.source, candidates: mapped });
      }
    }

    const automationNames = tests.map(test => test.name.toLowerCase());
    const zephyrCasesWithoutMatchingAutomation: TraceabilityReport['zephyrCasesWithoutMatchingAutomation'] = [];
    if (this.options.zephyr?.listTestCases) {
      const cases = await this.options.zephyr.listTestCases(input.zephyrScope ?? {});
      for (const item of cases) {
        const name = item.name ?? item.testCase?.name ?? item.object?.name ?? item.summary ?? '';
        const exact = automationNames.some(automationName => automationName === name.toLowerCase() || nameScore(automationName, name) >= 0.8);
        if (!exact) zephyrCasesWithoutMatchingAutomation.push({ id: String(item.id ?? item.key ?? ''), name, reason: 'no-name-match' });
      }
    }

    const executionUpdateProposals: ExecutionUpdateProposal[] = [];
    if (this.options.mode === 'propose') {
      for (const test of tests) {
        if (test.status && test.status !== 'unknown') {
          executionUpdateProposals.push({ jiraId: jiraIdOf(test.jiraId) || undefined, proposedStatus: test.status === 'pass' ? 'PASS' : test.status === 'fail' ? 'FAIL' : 'SKIP', comment: `Normalized proposal for ${test.name}`, write: false });
        }
      }
    }

    const mappedTests = tests.filter(test => isValidJiraId(test.jiraId)).length;
    return {
      mode: this.options.mode,
      placeholders,
      duplicateMappings,
      candidateJiraTests,
      zephyrCasesWithoutMatchingAutomation,
      executionUpdateProposals,
      summary: { normalizedTests: tests.length, mappedTests, placeholderCount: placeholders.length, duplicateMappingCount: duplicateMappings.length }
    };
  }
}

export function createTestAutomationAgentKit(options: CreateOptions): TestAutomationAgentKit {
  return new TestAutomationAgentKit(options);
}
