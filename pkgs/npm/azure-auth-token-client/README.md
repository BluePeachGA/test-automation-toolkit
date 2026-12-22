# @bluepeach/azure-auth-token-client

Reusable Node.js/TypeScript client for acquiring Azure Entra ID access tokens for internal APIM-fronted service test automation.

The package does not run tests or send service requests. It acquires and caches bearer tokens only.

## Install

```bash
npm install @bluepeach/azure-auth-token-client@0.1.0
```

## Authentication modes

### Default Azure credential

This is the default and attempts Azure SDK credentials in sequence, including environment credentials, Managed Identity, developer credentials, Azure CLI, and Azure PowerShell:

```ts
import { createAzureAuthTokenClient } from '@bluepeach/azure-auth-token-client';

const tokens = createAzureAuthTokenClient({
  serviceTokenMap: {
    orders: 'api://orders-service',
    inventory: 'api://inventory-service'
  }
});

const token = await tokens.getToken('orders');
```

A local developer can authenticate with `az login`. CI sets:

```text
AZURE_CLIENT_ID
AZURE_CLIENT_SECRET
AZURE_TENANT_ID
```

### Explicit client secret

```ts
import { fetchAzureToken } from '@bluepeach/azure-auth-token-client';

const access = await fetchAzureToken({
  tenantId: process.env.AZURE_TENANT_ID!,
  clientId: process.env.AZURE_CLIENT_ID!,
  clientSecret: process.env.AZURE_CLIENT_SECRET!,
  resource: 'api://orders-service'
});
```

Or set `authMode: 'client-secret'` on `createAzureAuthTokenClient`.

## Environment factory

```ts
import { createAzureAuthTokenClientFromEnv } from '@bluepeach/azure-auth-token-client';

const client = createAzureAuthTokenClientFromEnv({
  orders: 'api://orders-service',
  inventory: 'api://inventory-service'
});
```

Set `AZURE_AUTH_MODE=client-secret` for explicit client-secret authentication.

## URL resolution

```ts
const token = await client.getTokenForUrl('https://inventory.example.internal/api/orders');
```

The URL is matched against service keys and resource values, equivalent to URL-based APIM token generation.

## Cache behavior

- Per-service in-memory cache
- JWT `exp`-aware expiry
- Default 120-second refresh skew
- Default 3-second acquisition timeout
- One retry after a 1-second delay
- Concurrent `getToken()` calls are deduplicated
- `invalidate(serviceKey)` forces re-authentication

Use `invalidate('orders')` after an HTTP 401.

## k6 usage

k6 JavaScript cannot load this Node package. Acquire the token in a Node-side pre-test process, pass it through the child-process environment, and start k6 with that environment:

```bash
node examples/acquire-k6-token.mjs
k6 run examples/k6-service-test.js
```

The example sets `K6_APIM_TOKEN`, which k6 reads using `__ENV.K6_APIM_TOKEN`.
