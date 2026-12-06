import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const qaCi = readFileSync(resolve('.github/workflows/qa-ci.yml'), 'utf8');
const nightly = readFileSync(resolve('.github/workflows/nightly.yml'), 'utf8');

test('WF-01: cả hai workflow áp dụng least-privilege permissions (contents: read)', () => {
  for (const [name, content] of [['qa-ci.yml', qaCi], ['nightly.yml', nightly]]) {
    assert.match(content, /^permissions:\s*\n\s+contents:\s*read\b/m, `${name} phải khai báo permissions.contents: read`);
    assert.doesNotMatch(content, /write-all|contents:\s*write/, `${name} không được cấp quyền write ngoài phạm vi test`);
  }
});

test('WF-02: mọi job đều có timeout-minutes và không dùng pull_request_target nguy hiểm', () => {
  assert.doesNotMatch(qaCi, /\bpull_request_target\b/);
  assert.doesNotMatch(nightly, /\bpull_request_target\b/);
  assert.equal((qaCi.match(/timeout-minutes:\s*\d+/g) || []).length, 3, 'qa-ci.yml phải đặt timeout cho cả 3 job (smoke, regression, docker-env-check)');
  assert.equal((nightly.match(/timeout-minutes:\s*\d+/g) || []).length, 1, 'nightly.yml phải đặt timeout cho job nightly');
});

test('WF-03: regression phụ thuộc smoke (needs: smoke) và upload artifact kể cả khi fail (!cancelled)', () => {
  assert.match(qaCi, /regression:[\s\S]*?needs:\s*smoke/);
  assert.match(qaCi, /concurrency:[\s\S]*?cancel-in-progress:\s*true/);
  for (const [name, content] of [['qa-ci.yml', qaCi], ['nightly.yml', nightly]]) {
    assert.match(content, /if:\s*\$\{\{\s*!cancelled\(\)\s*\}\}/, `${name} cần !cancelled() để giữ artifact khi test đỏ`);
    assert.match(content, /retention-days:\s*\d+/, `${name} cần quy định retention-days rõ ràng`);
  }
});

test('WF-04: inputs của workflow_dispatch đi qua env, không nội suy trực tiếp vào shell run', () => {
  const runBlocks = [...nightly.matchAll(/run:\s*\|[\s\S]*?(?=\n\s*-|\n\s*[a-z]+:|$)/g)].map((m) => m[0]);
  assert.ok(runBlocks.length >= 2, 'nightly.yml phải có bước chạy suite và ghi summary');
  for (const block of runBlocks) {
    assert.doesNotMatch(block, /\$\{\{\s*inputs\./, 'Không nội suy ${{ inputs.* }} trực tiếp trong shell run:');
  }
  assert.match(nightly, /DISPATCH_REASON:\s*\$\{\{\s*inputs\.reason/);
});

test('WF-05: docker-env-check phụ thuộc smoke, validate compose config và luôn dọn container sạch sẽ', () => {
  assert.match(qaCi, /docker-env-check:[\s\S]*?needs:\s*smoke/, 'docker-env-check phải phụ thuộc smoke');
  assert.match(
    qaCi,
    /docker-env-check:[\s\S]*?docker compose -f docker-compose\.test\.yml config --quiet/,
    'docker-env-check phải validate cú pháp docker-compose.test.yml trước khi chạy',
  );
  assert.match(
    qaCi,
    /docker-env-check:[\s\S]*?docker compose -f docker-compose\.test\.yml up --build --abort-on-container-exit --exit-code-from qa-runner/,
    'docker-env-check phải chạy stack bằng --abort-on-container-exit và --exit-code-from qa-runner',
  );
  assert.match(
    qaCi,
    /docker-env-check:[\s\S]*?if:\s*\$\{\{\s*always\(\)\s*\}\}[\s\S]*?docker compose -f docker-compose\.test\.yml down -v/,
    'docker-env-check phải luôn dọn container và volume bằng down -v (if: always())',
  );
});
