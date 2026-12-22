import http from 'k6/http';

export const options = { vus: 1, iterations: 1 };

export default function () {
  const response = http.get(__ENV.ORDERS_URL ?? 'https://apim.example/orders', {
    headers: {
      Authorization: `Bearer ${__ENV.K6_APIM_TOKEN}`
    }
  });
  if (response.status >= 400) throw new Error(`Service returned ${response.status}`);
}
