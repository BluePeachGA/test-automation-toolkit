export interface NormalizedResult {
  jiraId: string;
  title: string;
  status: 'PASS' | 'FAIL' | 'SKIP';
  durationMs: number;
  error?: string;
  attachments: string[];
}

export function normalizePlaywrightJson(report: any): { results: NormalizedResult[]; duplicateTags: string[] } {
  const grouped = new Map<string, NormalizedResult[]>();
  const duplicates = new Set<string>();
  const visit = (suite: any) => {
    for (const spec of suite.specs ?? []) {
      const tags = (spec.tags ?? []).filter((tag: string) => /^JIRA-[A-Za-z]+-\d+$/i.test(tag));
      for (const tag of tags) {
        const normalized = tag.toUpperCase();
        if (tags.filter((t: string) => t.toUpperCase() === normalized).length > 1 || grouped.has(normalized)) duplicates.add(normalized);
      }
      const jiraTag = tags.map((tag: string) => tag.toUpperCase()).find((tag: string) => /^JIRA-/.test(tag));
      if (!jiraTag) continue;
      const jiraId = jiraTag.slice(5);
      for (const test of spec.tests ?? []) {
        const result = test.results?.at(-1);
        let status: NormalizedResult['status'] = 'SKIP';
        if (result?.status === 'passed') status = 'PASS';
        else if (result?.status === 'failed' || result?.status === 'timedOut') status = 'FAIL';
        const item: NormalizedResult = { jiraId, title: spec.title ?? test.title ?? '', status, durationMs: result?.duration ?? 0, error: result?.error?.message, attachments: (result?.attachments ?? []).map((a: any) => a.path).filter(Boolean) };
        const items = grouped.get(jiraId) ?? [];
        items.push(item);
        grouped.set(jiraId, items);
      }
    }
    for (const child of suite.suites ?? []) visit(child);
  };
  visit(report);
  return { results: [...grouped.values()].flat(), duplicateTags: [...duplicates] };
}
