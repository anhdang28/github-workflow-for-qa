import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolveBody, rejectBody) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolveBody({});
        return;
      }
      try {
        resolveBody(JSON.parse(raw));
      } catch {
        rejectBody(new SyntaxError('Invalid JSON payload'));
      }
    });
    req.on('error', rejectBody);
  });
}

export function createWalletMockServer() {
  const intentsByKey = new Map();
  let sequence = 0;

  const server = createServer(async (req, res) => {
    const method = req.method || 'GET';
    const url = new URL(req.url || '/', 'http://127.0.0.1');

    if (method === 'GET' && url.pathname === '/health') {
      sendJson(res, 200, { status: 'ok', service: 'wallet-abc-mock' });
      return;
    }

    if (method === 'POST' && url.pathname === '/qa/reset') {
      const clearedIntents = intentsByKey.size;
      intentsByKey.clear();
      sequence = 0;
      sendJson(res, 200, { status: 'reset', service: 'wallet-abc-mock', clearedIntents });
      return;
    }

    if (method === 'POST' && url.pathname === '/payments/intents') {
      const rawKey = req.headers['idempotency-key'];
      const idempotencyKey = typeof rawKey === 'string' ? rawKey.trim() : '';

      if (!idempotencyKey) {
        sendJson(res, 400, { error: 'Missing required header: Idempotency-Key' });
        return;
      }

      let payload;
      try {
        payload = await readJsonBody(req);
      } catch {
        sendJson(res, 400, { error: 'Invalid JSON payload' });
        return;
      }

      const { orderId, amount, currency = 'VND' } = payload;
      if (typeof orderId !== 'string' || !orderId.trim() || !Number.isSafeInteger(amount) || amount <= 0) {
        sendJson(res, 400, { error: 'Invalid payment intent payload: require non-empty orderId and positive integer amount' });
        return;
      }

      const fingerprint = `${orderId.trim()}:${amount}:${currency}`;
      const existing = intentsByKey.get(idempotencyKey);
      if (existing) {
        if (existing.fingerprint !== fingerprint) {
          sendJson(res, 409, {
            error: 'Idempotency-Key reused with a different payload',
            idempotencyKey,
          });
          return;
        }
        sendJson(res, 200, {
          ...existing.intent,
          idempotentReplay: true,
        });
        return;
      }

      sequence += 1;
      const intent = {
        intentId: `wabc_intent_${String(sequence).padStart(4, '0')}`,
        orderId: orderId.trim(),
        amount,
        currency,
        status: 'authorized',
        provider: 'wallet-abc-mock',
        idempotencyKey,
      };
      intentsByKey.set(idempotencyKey, { fingerprint, intent });

      sendJson(res, 201, {
        ...intent,
        idempotentReplay: false,
      });
      return;
    }

    sendJson(res, 404, { error: 'Not Found' });
  });

  return server;
}

const isDirectExecution =
  Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  const port = Number.parseInt(process.env.PORT || '4010', 10);
  const host = process.env.HOST || '0.0.0.0';
  const server = createWalletMockServer();

  server.listen(port, host, () => {
    console.log(`[wallet-abc-mock] listening on http://${host}:${port}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
