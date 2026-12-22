function textNode(node: any): string {
  if (typeof node?.text === 'string') return node.text;
  if (Array.isArray(node?.content)) return node.content.map(textNode).join('');
  return '';
}

export function adfToPlainText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';
  const node: any = value;
  if (node.type === 'text') return node.text ?? '';
  const content = Array.isArray(node.content) ? node.content : [];
  const blockTypes = new Set(['paragraph', 'heading', 'blockquote', 'codeBlock', 'bulletList', 'orderedList', 'listItem']);
  if (Array.isArray(content)) {
    const parts = content.map((child: any) => textNode(child));
    if (blockTypes.has(node.type)) return parts.join(node.type === 'listItem' ? '\n- ' : '\n').trim();
  }
  return content.map((child: any) => adfToPlainText(child)).filter(Boolean).join(node.type === 'text' ? '' : '\n');
}

export function textToAdf(text: string): unknown {
  return { type: 'doc', version: 1, content: text.split(/\r?\n/).filter(line => line.length).map(line => ({ type: 'paragraph', content: [{ type: 'text', text: line }] })) };
}
