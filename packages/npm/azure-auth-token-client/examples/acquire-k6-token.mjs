import { createAzureAuthTokenClientFromEnv } from '../dist/index.js';

const client = createAzureAuthTokenClientFromEnv({
  orders: process.env.ORDERS_APIM_RESOURCE ?? 'api://orders-service'
});

const token = await client.getToken('orders');
console.log(`export K6_APIM_TOKEN=${JSON.stringify(token)}`);
