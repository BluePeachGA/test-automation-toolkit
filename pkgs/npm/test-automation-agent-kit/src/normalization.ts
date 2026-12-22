import { NormalizedTestDefinition } from './types.js';

export function jiraIdOf(value?: string): string {
  return (value ?? '').trim().toUpperCase();
}

export function isPlaceholder(value?: string): boolean {
  const normalized = jiraIdOf(value);
  if (!normalized) return true;
  return /^(TBD|TODO|NA|N\/A|PLACEHOLDER|UNKNOWN|<[^>]+>|\[[^\]]+\]|\{[^}]+\})$/i.test(normalized);
}

export function isValidJiraId(value?: string): boolean {
  return /^[A-Z][A-Z0-9]+-[1-9]\d*$/.test(jiraIdOf(value));
}

export function escapeJql(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function nameScore(name: string, candidate: string): number {
  const a = name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const b = candidate.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (!a || !b) return 0;
  if (a === b) return 1;
  const aParts = new Set(a.split(/\s+/));
  const bParts = new Set(b.split(/\s+/));
  let overlap = 0;
  for (const part of aParts) if (bParts.has(part)) overlap++;
  return overlap / Math.max(aParts.size, bParts.size);
}

export function normalizeTestDefinitions(input: NormalizedTestDefinition[]): NormalizedTestDefinition[] {
  return input.map(test => ({ ...test, name: test.name.trim(), source: test.source.trim(), jiraId: jiraIdOf(test.jiraId) || undefined }));
}
