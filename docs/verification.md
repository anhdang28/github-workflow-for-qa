# Verification Log — GitHub Workflow for QA

Tài liệu phân biệt rõ kết quả **chạy local thực tế** với trạng thái **GitHub Actions trên remote** (chỉ ghi PASS sau khi push lên GitHub và có Run URL thật).

## Bảng trạng thái kiểm chứng (cập nhật 2026-12-06)

- **Môi trường:** macOS local, Node.js `v26.13.1`, Ruby YAML parser

| Hạng mục | Lệnh đã chạy | Trạng thái | Chi tiết kết quả |
| --- | --- | --- | --- |
| **Smoke test + JUnit XML** | `npm run test:smoke:report` | **PASS (1/1 local)** | `SMOKE-01` pass, sinh thật `reports/smoke-junit.xml`. |
| **Full regression + Policy + Env + JUnit XML** | `npm run test:regression:report` | **PASS (13/13 local)** | `SMOKE-01`, `REG-01..04`, `WF-01..05`, `ENV-01..03` đều pass, sinh thật `reports/regression-junit.xml`. |
| **Validate YAML workflows & Docker Compose** | `ruby -ryaml -e 'YAML.load_file(...)'` | **PASS (3/3 file)** | `.github/workflows/qa-ci.yml`, `.github/workflows/nightly.yml` và `docker-compose.test.yml` hợp lệ cú pháp YAML. |
| **Docker Compose stack execution (`docker-compose.test.yml`)** | Chờ chạy trên môi trường có Docker Compose v2 / GitHub Actions runner | **CHƯA CHẠY CONTAINER** | Máy local không cài plugin `docker compose`; contract live HTTP đã được xác minh qua `ENV-03` bằng ephemeral server. |
| **GitHub Actions PR gate (`qa-ci.yml`)** | Chờ push & mở PR trên GitHub | **CHƯA CHẠY** | Chưa có run URL, runner log hay artifact trên GitHub cho 3 job (`smoke`, `regression`, `docker-env-check`). |
| **GitHub Actions Nightly / Dispatch (`nightly.yml`)** | Chờ push lên default branch `main` | **CHƯA CHẠY** | Chưa có scheduled run hoặc `workflow_dispatch` run trên GitHub. |

## Danh sách 13 local tests đã PASS

### Nghiệp vụ MiniShop (5 tests)
1. `SMOKE-01` (`tests/smoke.test.mjs`): tính được tổng giỏ hàng MiniShop hợp lệ (`285000`).
2. `REG-01` (`tests/order-total.test.mjs`): kiểm boundary `quantity` (`1`, `5`, `0`, `6`, `"2"`) và SKU không tồn tại.
3. `REG-02` (`tests/order-total.test.mjs`): chặn hai dòng trùng SKU ngoài ý muốn.
4. `REG-03` (`tests/order-total.test.mjs`): chặn giỏ rỗng, sai kiểu mảng, số âm hoặc số thập phân.
5. `REG-04` (`tests/order-total.test.mjs`): giá giả mạo trong item payload bị bỏ qua, tính theo giá catalog.

### Workflow Security & Gate Policy (5 tests)
6. `WF-01` (`tests/workflow-policy.test.mjs`): cả `qa-ci.yml` và `nightly.yml` dùng quyền tối thiểu `permissions.contents: read`.
7. `WF-02` (`tests/workflow-policy.test.mjs`): mọi job đều khai báo `timeout-minutes` (3 job trong `qa-ci.yml`: `smoke`, `regression`, `docker-env-check`; 1 job trong `nightly.yml`) và không dùng `pull_request_target`.
8. `WF-03` (`tests/workflow-policy.test.mjs`): `regression` phụ thuộc `needs: smoke`, có `cancel-in-progress: true`, upload artifact dùng `if: ${{ !cancelled() }}` và `retention-days`.
9. `WF-04` (`tests/workflow-policy.test.mjs`): input của `workflow_dispatch` truyền qua biến `env:`, không nội suy trực tiếp vào shell `run:`.
10. `WF-05` (`tests/workflow-policy.test.mjs`): `docker-env-check` phụ thuộc `needs: smoke`, chạy `docker compose -f docker-compose.test.yml config --quiet`, chạy stack với `--abort-on-container-exit --exit-code-from qa-runner`, và luôn dọn dẹp qua `down -v` dưới `if: ${{ always() }}`.

### Isolated Docker Environment & Service Virtualization Policy (3 tests)
11. `ENV-01` (`tests/docker-env-policy.test.mjs`): `Dockerfile.test` pin base image `node:22-alpine` (không dùng `:latest`), chạy non-root `USER node`, và cài phụ thuộc bằng `npm ci`.
12. `ENV-02` (`tests/docker-env-policy.test.mjs`): `docker-compose.test.yml` có `healthcheck` trỏ vào `http://127.0.0.1:4010/health`, `condition: service_healthy`, mạng cô lập `qa-isolated-net`, `read_only: true` + `tmpfs: [/tmp]`, không chứa hardcoded secret hay URL staging/production.
13. `ENV-03` (`tests/docker-env-policy.test.mjs`): khởi chạy live ephemeral HTTP mock server `Wallet ABC` (`createWalletMockServer()`) trên port `0`, xác minh `GET /health` (`200`), `POST /payments/intents` idempotent (`201` lần đầu, `200` replay, `409` xung đột payload) và cô lập dữ liệu qua `POST /qa/reset`.

## Kiểm chứng cần làm ngay sau khi push lên GitHub

1. Push lên `main`, sau đó mở một PR thử nghiệm sửa nhẹ `src/order-total.mjs`.
2. Xác nhận `Fast smoke checks` chạy trước; sau khi xanh, cả `Regression suite` và `Isolated Docker env check` (`docker-compose.test.yml`) đều chạy và PASS.
3. Kiểm tra tab **Summary** hiển thị `$GITHUB_STEP_SUMMARY` của cả 3 job và tải được 2 artifact `qa-smoke-report-*`, `qa-regression-report-*`.
4. Chạy tay `Nightly QA regression` qua `workflow_dispatch` với `suite=smoke` và cập nhật Run URL + Commit SHA thật vào bảng này.

---

[← 09 · Môi trường Test Cô lập](09-isolated-test-environments.md) · [🏠 Trang chủ](../README.md)
