# @bluepeach/jira-zephyr-client

Reusable Node.js/TypeScript client for Jira Cloud and Zephyr Scale.

## Install

```bash
npm install @bluepeach/jira-zephyr-client
```

## Configuration

```bash
JIRA_BASE_URL=https://example.atlassian.net
JIRA_EMAIL=user@example.com
JIRA_API_TOKEN=...
ZEPHYR_API_TOKEN=...
ZEPHYR_BASE_URL=https://api.zephyrscale.smartbear.com
```

```ts
import { JiraClient, ZephyrClient, jiraConfigFromEnv, zephyrConfigFromEnv } from '@bluepeach/jira-zephyr-client';

const jira = new JiraClient(jiraConfigFromEnv());
const issue = await jira.getIssue('PROJ-123');
const issues = await jira.searchAllJql('project = PROJ AND status = Open');

const zephyr = new ZephyrClient(zephyrConfigFromEnv());
const cycle = await zephyr.ensureCycle(10000, 10001, 'Release Cycle');
```

## Jira

- `getIssue`, `searchJql`, `searchAllJql`
- `getComments`, `addComment`
- `createVersion`, `lookupAccounts`
- `getCreateMetadata`, `resolveCascadingOption`
- `createIssue`, optional issue linking
- `uploadAttachment`, `uploadAttachmentFromDisk`
- `adfToPlainText` and `textToAdf`

Jira API responses and methods use Atlassian REST API v3. Custom fields are supplied under `fields` by their Jira custom-field IDs.

## Zephyr Scale

- Test steps: list, add, update, and delete
- Versions and cycles
- `ensureCycle(projectId, versionId, name)` get-or-create
- Folders and `ensureFolder(...)`
- Executions and status operations

## Playwright report normalization

Tag test titles/specifications with `JIRA-<PROJECT>-<NUMBER>`, for example `JIRA-QA-123`. `normalizePlaywrightJson()` returns one normalized result per Jira ID and reports duplicate tags.

```ts
import { normalizePlaywrightJson } from '@bluepeach/jira-zephyr-client';
const normalized = normalizePlaywrightJson(reportJson);
```

## Dry-run defect filing

Create `docs/defects/<id>/manifest.json`, `description.md`, and optional evidence files. The default behavior is a dry run. Set `dryRun: false` to create the issue.

```ts
import { fileDefect } from '@bluepeach/jira-zephyr-client';
const plan = await fileDefect(jira, 'docs/defects/DEF-001');
const created = await fileDefect(jira, 'docs/defects/DEF-001', { dryRun: false });
```

A `DEFECT-ID:<id>` marker is added to descriptions and used to prevent duplicate creation.

## Retry behavior

HTTP 429 responses and 5xx server responses are retried with exponential backoff. `Retry-After` is honored when supplied. Configure `maxRetries` or `HTTP_MAX_RETRIES`.

## CLI

```bash
npx jira-zephyr issue QA-123
npx jira-zephyr search "project = QA ORDER BY created DESC"
npx jira-zephyr zephyr-statuses
```

## AI-ready templates

Templates are available in `docs/templates/` for release cycles, feature-folder maps, execution logs, and defect manifests.
