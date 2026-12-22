# @bluepeach/test-automation-agent-kit

Framework-neutral, opt-in tooling for AI-assisted test traceability.

This package does not:

- run Playwright, WebdriverIO, Selenium, or any browser tests
- load credentials or environment secrets
- call an LLM
- create or update Jira or Zephyr records

It accepts normalized test definitions and read-only Jira/Zephyr adapters. Playwright, WebdriverIO, and Selenium integrations are consumers' responsibility.

## Install

```bash
npm install @bluepeach/test-automation-agent-kit
```

## Modes

| Mode | Behavior |
|---|---|
| `disabled` | Refuses every operation |
| `read-only` | Builds traceability reports using read adapters |
| `propose` | Adds execution-update proposals; proposals always have `write: false` |

## Example

```ts
import { createTestAutomationAgentKit } from '@bluepeach/test-automation-agent-kit';

const kit = createTestAutomationAgentKit({
  mode: 'read-only',
  jira,
  zephyr
});

const report = await kit.buildTraceabilityReport({
  Test: [
    { name: 'createTestUser', source: 'test/spec/testuser.e2e.js', jiraId: '' }
  ],
  zephyrScope: { projectKey: 'QA', cycleId: 100 }
});
```

The report identifies:

- placeholder and invalid Jira mappings
- duplicate Jira mappings
- candidate Jira test issues
- Zephyr cases without matching automation
- execution-update proposals in `propose` mode

## Framework-neutral inputs

```ts
interface NormalizedTestDefinition {
  name: string;
  source: string;
  jiraId?: string;
  framework?: 'playwright' | 'webdriverio' | 'selenium' | 'other';
  tags?: string[];
  suite?: string;
  status?: 'pass' | 'fail' | 'skip' | 'unknown';
  durationMs?: number;
}

interface ZephyrScope {
  projectId?: number | string;
  versionId?: number | string;
  cycleId?: number | string;
  folderId?: number | string;
  projectKey?: string;
}
```

## Read adapters

The optional Jira adapter can implement `searchAllJql`, `searchJql`, or `getIssue`. The Zephyr adapter can implement `listTestCases`. The kit only reads through these methods and never exposes write operations.

## AI integration

The kit may be used to prepare safe context for an AI system, but it is not an LLM client. Applications remain responsible for LLM credentials, prompts, and policy enforcement.
