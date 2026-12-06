import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createWalletMockServer } from '../src/wallet-mock-server.mjs';

const dockerfile = readFileSync(resolve('Dockerfile.test'), 'utf8');
const composeFile = readFileSync(resolve('docker-compose.test.yml'), 'utf8');

async function verifyWalletMockContract(baseUrl) {
  const healthRes = await fetch(`${baseUrl}/health`);
  assert.equal(healthRes.status, 200);
  const healthBody = await healthRes.json();
  assert.deepEqual(healthBody, { status: 'ok', service: 'wallet-abc-mock' });

  const resetBefore = await fetch(`${baseUrl}/qa/reset`, { method: 'POST' });
  assert.equal(resetBefore.status, 200);

  const payload = { orderId: 'ORD-MINISHOP-1001', amount: 285000, currency: 'VND' };
  const headers = {
    'content-type': 'application/json',
    'idempotency-key': 'idem-minishop-1001',
  };

  const firstCreate = await fetch(`${baseUrl}/payments/intents`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  assert.equal(firstCreate.status, 201);
  const firstBody = await firstCreate.json();
  assert.equal(firstBody.intentId, 'wabc_intent_0001');
  assert.equal(firstBody.orderId, 'ORD-MINISHOP-1001');
  assert.equal(firstBody.amount, 285000);
  assert.equal(firstBody.status, 'authorized');
  assert.equal(firstBody.idempotentReplay, false);

  const replayRes = await fetch(`${baseUrl}/payments/intents`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  assert.equal(replayRes.status, 200);
  const replayBody = await replayRes.json();
  assert.equal(replayBody.intentId, firstBody.intentId);
  assert.equal(replayBody.idempotentReplay, true);

  const conflictRes = await fetch(`${baseUrl}/payments/intents`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ orderId: 'ORD-MINISHOP-1001', amount: 999000, currency: 'VND' }),
  });
  assert.equal(conflictRes.status, 409);

  const resetAfter = await fetch(`${baseUrl}/qa/reset`, { method: 'POST' });
  assert.equal(resetAfter.status, 200);
  const resetBody = await resetAfter.json();
  assert.equal(resetBody.status, 'reset');
  assert.equal(resetBody.clearedIntents, 1);

  const afterResetCreate = await fetch(`${baseUrl}/payments/intents`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  assert.equal(afterResetCreate.status, 201);
  const afterResetBody = await afterResetCreate.json();
  assert.equal(afterResetBody.intentId, 'wabc_intent_0001');
  assert.equal(afterResetBody.idempotentReplay, false);
}

test('ENV-01: Dockerfile.test pin Node version (không dùng :latest), chạy non-root USER node và cài bằng npm ci', () => {
  assert.match(dockerfile, /^FROM\s+node:22(?:\.\d+(?:\.\d+)?)?-alpine\b/m, 'Dockerfile.test phải pin base image node:22-alpine');
  assert.doesNotMatch(dockerfile, /^FROM\s+\S+:latest\b/m, 'Không được dùng tag :latest trong Dockerfile.test');
  assert.match(dockerfile, /^USER\s+node\b/m, 'Dockerfile.test phải chuyển sang non-root USER node');
  assert.match(dockerfile, /^RUN\s+npm\s+ci\b/m, 'Dockerfile.test phải dùng npm ci theo lockfile');
});

test('ENV-02: docker-compose.test.yml có healthcheck, service_healthy, mạng cô lập, read_only và không chứa secret/staging URL', () => {
  assert.match(composeFile, /healthcheck:/, 'Phải khai báo healthcheck cho dependency service');
  assert.match(composeFile, /http:\/\/127\.0\.0\.1:4010\/health/, 'Healthcheck phải gọi đúng endpoint /health nội bộ');
  assert.match(composeFile, /condition:\s*service_healthy/, 'qa-runner phải đợi wallet-mock đạt service_healthy');
  assert.match(composeFile, /qa-isolated-net:/, 'Phải khai báo mạng riêng qa-isolated-net');
  assert.match(composeFile, /read_only:\s*true/, 'wallet-mock phải chạy filesystem read_only: true');
  assert.match(composeFile, /tmpfs:\s*\n\s*-\s*\/tmp/, 'Phải cấp tmpfs /tmp cho container read_only');
  assert.doesNotMatch(
    composeFile,
    /(?:staging|prod|production)\.[a-z0-9.-]+|https:\/\/(?!127\.0\.0\.1)/i,
    'Không được hardcode URL staging/production trong docker-compose.test.yml',
  );
  assert.doesNotMatch(
    composeFile,
    /(?:API_KEY|SECRET_KEY|PASSWORD|TOKEN|Bearer\s+[A-Za-z0-9._-]+)\s*[:=]\s*["']?[A-Za-z0-9._-]{8,}/i,
    'Không được hardcode secret/credential trong docker-compose.test.yml',
  );
});

test('ENV-03: Wallet ABC mock server hoạt động ổn định, idempotent trên /payments/intents và cô lập dữ liệu qua /qa/reset', async () => {
  const server = createWalletMockServer();
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));

  try {
    const address = server.address();
    assert.ok(address && typeof address === 'object', 'Mock server phải bind được port ephemeral');
    await verifyWalletMockContract(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolveClose) => server.close(resolveClose));
  }

  if (process.env.WALLET_MOCK_URL) {
    await verifyWalletMockContract(process.env.WALLET_MOCK_URL);
  }
});
