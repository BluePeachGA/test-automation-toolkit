import test from 'node:test';
import assert from 'node:assert/strict';
import { createAzureAuthTokenClient, expiresFromJwt, createAzureAuthTokenClientFromEnv } from '../dist/index.js';

function jwt(exp) {
  const header = Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ exp })).toString('base64url');
  return `${header}.${payload}.signature`;
}

test('JWT expiration is parsed', () => {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  assert.equal(expiresFromJwt(jwt(exp)), exp * 1000);
});

test('cache, invalidate, and concurrent deduplication', async () => {
  let calls = 0;
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const credential = {
    getToken: async () => { calls++; await new Promise(resolve => setTimeout(resolve, 20)); return { token: jwt(exp), expiresOnTimestamp: exp * 1000 }; }
  };
  const client = createAzureAuthTokenClient({
    serviceTokenMap: { orders: 'api://orders' },
    credential,
    refreshSkewSeconds: 0
  });
  const [a, b] = await Promise.all([client.getToken('orders'), client.getToken('orders')]);
  assert.equal(a, b);
  assert.equal(calls, 1);
  await client.getToken('ORDERS');
  assert.equal(calls, 1);
  client.invalidate('orders');
  await client.getToken('orders');
  assert.equal(calls, 2);
});

test('getTokenForUrl resolves a URL fragment to a service key', async () => {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const client = createAzureAuthTokenClient({
    serviceTokenMap: { inventory: 'https://apim.example/api/inventory' },
    credential: { getToken: async () => ({ token: jwt(exp), expiresOnTimestamp: exp * 1000 }) },
    refreshSkewSeconds: 0
  });
  assert.ok(await client.getTokenForUrl('https://inventory.apim.example/orders'));
});

test('environment factory defaults to Azure DefaultAzureCredential', () => {
  const client = createAzureAuthTokenClientFromEnv(
    { orders: 'api://orders' },
    { AZURE_AUTH_MODE: 'default-credential' },
    { credential: { getToken: async () => null } }
  );
  assert.ok(client);
});
