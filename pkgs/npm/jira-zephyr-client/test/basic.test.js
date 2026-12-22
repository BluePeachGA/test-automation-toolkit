import test from 'node:test';
import assert from 'node:assert/strict';
import { adfToPlainText, normalizePlaywrightJson, jiraConfigFromEnv } from '../dist/index.js';

test('ADF plain text', () => {
  assert.equal(adfToPlainText({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] }] }), 'Hello');
});

test('Playwright report normalization and Jira id', () => {
  const report = { suites: [{ specs: [{ title: 'Login', tags: ['JIRA-QA-123'], tests: [{ results: [{ status: 'passed', duration: 42 }] }] }] }] };
  const result = normalizePlaywrightJson(report);
  assert.equal(result.results[0].jiraId, 'QA-123');
  assert.equal(result.results[0].status, 'PASS');
  assert.equal(result.results[0].durationMs, 42);
});

test('duplicate Jira tags are detected', () => {
  const report = { suites: [{ specs: [{ tags: ['JIRA-QA-1', 'JIRA-QA-1'] }] }] };
  assert.deepEqual(normalizePlaywrightJson(report).duplicateTags, ['JIRA-QA-1']);
});

test('environment factory requires base URL', () => {
  assert.throws(() => jiraConfigFromEnv({}), /JIRA_BASE_URL/);
});
