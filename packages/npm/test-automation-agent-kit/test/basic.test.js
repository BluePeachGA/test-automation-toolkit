import test from 'node:test';
import assert from 'node:assert/strict';
import { createTestAutomationAgentKit, isValidJiraId } from '../dist/index.js';

test('disabled mode refuses operations', async () => {
  const kit = createTestAutomationAgentKit({ mode: 'disabled' });
  await assert.rejects(() => kit.buildTraceabilityReport({ Test: [] }), /disabled/);
});

test('detects placeholders and duplicate Jira mappings', async () => {
  const kit = createTestAutomationAgentKit({ mode: 'read-only' });
  const report = await kit.buildTraceabilityReport({ Test: [
    { name: 'create user', source: 'a.js', jiraId: '' },
    { name: 'checkout', source: 'b.js', jiraId: 'QA-123' },
    { name: 'payment', source: 'c.js', jiraId: 'QA-123' }
  ] });
  assert.equal(report.placeholders[0].reason, 'empty');
  assert.equal(report.duplicateMappings[0].jiraId, 'QA-123');
  assert.equal(report.summary.duplicateMappingCount, 1);
});

test('read-only mode does not produce execution proposals', async () => {
  const kit = createTestAutomationAgentKit({ mode: 'read-only' });
  const report = await kit.buildTraceabilityReport({ Test: [{ name: 'test', source: 'a.js', jiraId: 'QA-1', status: 'fail' }] });
  assert.equal(report.executionUpdateProposals.length, 0);
});

test('propose mode produces write-false proposals only', async () => {
  const kit = createTestAutomationAgentKit({ mode: 'propose' });
  const report = await kit.buildTraceabilityReport({ Test: [{ name: 'test', source: 'a.js', jiraId: 'QA-1', status: 'fail' }] });
  assert.equal(report.executionUpdateProposals.length, 1);
  assert.equal(report.executionUpdateProposals[0].proposedStatus, 'FAIL');
  assert.equal(report.executionUpdateProposals[0].write, false);
});

test('Jira ID validation', () => {
  assert.equal(isValidJiraId('QA-123'), true);
  assert.equal(isValidJiraId(''), false);
  assert.equal(isValidJiraId('TBD'), false);
});

test('finds candidate Jira tests and unmatched Zephyr cases', async () => {
  const kit = createTestAutomationAgentKit({
    mode: 'read-only',
    jira: { searchAllJql: async () => [{ key: 'QA-555', fields: { summary: 'Create test user' } }] },
    zephyr: { listTestCases: async () => [{ id: 12, name: 'Delete test user' }] }
  });
  const report = await kit.buildTraceabilityReport({ Test: [{ name: 'Create test user', source: 'test.js', jiraId: '' }] });
  assert.equal(report.candidateJiraTests[0].candidates[0].jiraId, 'QA-555');
  assert.equal(report.zephyrCasesWithoutMatchingAutomation[0].id, '12');
});
