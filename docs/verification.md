# Verification Log — GitHub Workflow for QA

Tài liệu phân biệt rõ kết quả **chạy local thực tế** với trạng thái **GitHub Actions trên remote** (chỉ ghi PASS sau khi push lên GitHub và có Run URL thật).

## Bảng trạng thái kiểm chứng (cập nhật 2026-12-04)

- **Môi trường:** macOS local, Node.js `v26.13.1`, Ruby YAML parser

| Hạng mục | Lệnh đã chạy | Trạng thái | Chi tiết kết quả |
| --- | --- | --- | --- |
| **Smoke test + JUnit XML** | `npm run test:smoke:report` | **PASS (1/1 local)** | `SMOKE-01` pass, sinh thật `reports/smoke-junit.xml`. |
| **Full regression + Policy + JUnit XML** | `npm run test:regression:report` | **PASS (9/9 local)** | `SMOKE-01`, `REG-01..04`, `WF-01..04` đều pass, sinh thật `reports/regression-junit.xml`. |
| **Validate YAML workflows** | `ruby -ryaml -e 'YAML.load_file(...)'` | **PASS (2/2 file)** | `.github/workflows/qa-ci.yml` và `.github/workflows/nightly.yml` hợp lệ cú pháp YAML. |
| **GitHub Actions PR gate (`qa-ci.yml`)** | Chờ push & mở PR trên GitHub | **CHƯA CHẠY** | Chưa có run URL, runner log hay artifact trên GitHub. |
| **GitHub Actions Nightly / Dispatch (`nightly.yml`)** | Chờ push lên default branch `main` | **CHƯA CHẠY** | Chưa có scheduled run hoặc `workflow_dispatch` run trên GitHub. |

## Danh sách 9 local tests đã PASS

### Nghiệp vụ MiniShop (5 tests)
1. `SMOKE-01` (`tests/smoke.test.mjs`): tính được tổng giỏ hàng MiniShop hợp lệ (`285000`).
2. `REG-01` (`tests/order-total.test.mjs`): kiểm boundary `quantity` (`1`, `5`, `0`, `6`, `"2"`) và SKU không tồn tại.
3. `REG-02` (`tests/order-total.test.mjs`): chặn hai dòng trùng SKU ngoài ý muốn.
4. `REG-03` (`tests/order-total.test.mjs`): chặn giỏ rỗng, sai kiểu mảng, số âm hoặc số thập phân.
5. `REG-04` (`tests/order-total.test.mjs`): giá giả mạo trong item payload bị bỏ qua, tính theo giá catalog.

### Workflow Security & Gate Policy (4 tests)
6. `WF-01` (`tests/workflow-policy.test.mjs`): cả `qa-ci.yml` và `nightly.yml` dùng quyền tối thiểu `permissions.contents: read`.
7. `WF-02` (`tests/workflow-policy.test.mjs`): mọi job đều khai báo `timeout-minutes` và không dùng `pull_request_target`.
8. `WF-03` (`tests/workflow-policy.test.mjs`): `regression` phụ thuộc `needs: smoke`, có `cancel-in-progress: true`, upload artifact dùng `if: ${{ !cancelled() }}` và `retention-days`.
9. `WF-04` (`tests/workflow-policy.test.mjs`): input của `workflow_dispatch` truyền qua biến `env:`, không nội suy trực tiếp vào shell `run:`.

## Kiểm chứng cần làm ngay sau khi push lên GitHub

1. Push lên `main`, sau đó mở một PR thử nghiệm sửa nhẹ `src/order-total.mjs`.
2. Xác nhận `Fast smoke checks` chạy trước và `Regression suite` chỉ chạy sau khi smoke xanh.
3. Kiểm tra tab **Summary** hiển thị `$GITHUB_STEP_SUMMARY` và tải được 2 artifact `qa-smoke-report-*`, `qa-regression-report-*`.
4. Chạy tay `Nightly QA regression` qua `workflow_dispatch` với `suite=smoke` và cập nhật Run URL + Commit SHA thật vào bảng này.

---

[← 08 · Review Checklist](08-review-checklist.md) · [🏠 Trang chủ](../README.md)
