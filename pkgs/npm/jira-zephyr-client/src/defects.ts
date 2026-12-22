import fs from 'node:fs/promises';
import path from 'node:path';
import { JiraClient } from './jira.js';
import { adfToPlainText } from './adf.js';

export interface DefectManifest {
  id: string;
  summary: string;
  projectKey: string;
  issueType?: string;
  parentKey?: string;
  labels?: string[];
  customFields?: Record<string, unknown>;
  descriptionFile?: string;
  evidenceFiles?: string[];
  linkType?: string;
}

export async function loadDefectFolder(folder: string): Promise<DefectManifest & { description: string; evidence: string[] }> {
  const manifestPath = path.join(folder, 'manifest.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8')) as DefectManifest;
  const id = manifest.id;
  if (!id) throw new Error(`Missing defect id in ${manifestPath}`);
  const descriptionFile = manifest.descriptionFile ? path.join(folder, manifest.descriptionFile) : path.join(folder, 'description.md');
  let description = '';
  try { description = await fs.readFile(descriptionFile, 'utf8'); } catch {}
  const evidence: string[] = [];
  for (const file of manifest.evidenceFiles ?? []) evidence.push(path.resolve(folder, file));
  return { ...manifest, id, description, evidence };
}

export async function resolveManifestCustomFields(jira: JiraClient, manifest: DefectManifest) {
  const metadata = await jira.getCreateMetadata(manifest.projectKey, manifest.issueType ?? 'Bug');
  const fields = manifest.customFields ?? {};
  const resolved: Record<string, unknown> = {};
  for (const [fieldName, value] of Object.entries(fields)) {
    resolved[fieldName] = value;
  }
  return resolved;
}

export async function fileDefect(jira: JiraClient, folder: string, options: { dryRun?: boolean; evidenceDir?: string } = {}) {
  const defect = await loadDefectFolder(folder);
  const marker = `DEFECT-ID:${defect.id}`;
  const existing = await jira.searchAllJql(`project = ${defect.projectKey} AND text ~ "${marker}"`, { fields: ['summary', 'description', 'labels'] });
  if (existing.length) return { action: 'skipped', reason: 'idempotency-marker-found', issueKey: existing[0].key };

  const customFields = await resolveManifestCustomFields(jira, defect);
  const result = {
    action: options.dryRun === false ? 'created' : 'dry-run',
    marker,
    projectKey: defect.projectKey,
    issueType: defect.issueType ?? 'Bug',
    summary: defect.summary,
    description: `${defect.description}\n\n${marker}`,
    fields: { ...customFields, ...(defect.labels?.length ? { labels: defect.labels } : {}) },
    parentKey: defect.parentKey,
    evidence: defect.evidence,
  };

  if (options.dryRun !== false) return result;
  const issue = await jira.createIssue({
    projectKey: defect.projectKey,
    issueType: defect.issueType ?? 'Bug',
    summary: defect.summary,
    description: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: `${defect.description}\n\n${marker}` }] }] },
    fields: { ...customFields, ...(defect.labels?.length ? { labels: defect.labels } : {}) },
    link: defect.parentKey ? { type: defect.linkType ?? 'Relates', outwardIssue: defect.parentKey } : undefined
  });
  if (defect.evidence.length) await jira.uploadAttachmentFromDisk(issue.key, defect.evidence);
  return { ...result, action: 'created', issueKey: issue.key };
}
