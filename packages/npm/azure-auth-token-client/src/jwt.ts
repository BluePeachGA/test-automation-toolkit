export function expiresFromJwt(token: string): number | undefined {
  const parts = token.split('.');
  if (parts.length < 2) return undefined;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as { exp?: number };
    return typeof payload.exp === 'number' ? payload.exp * 1000 : undefined;
  } catch {
    return undefined;
  }
}

export function expiresOnTimestamp(token: string, expiresOnTimestamp?: number): number {
  return expiresFromJwt(token) ?? expiresOnTimestamp ?? Date.now() + 5 * 60 * 1000;
}
