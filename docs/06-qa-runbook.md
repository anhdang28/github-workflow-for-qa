# 06 · QA runbook: PR đỏ, nightly đỏ, job bị skip và branch protection

## 1. Xử lý khi PR Smoke fail (`Fast smoke checks`)

1. Mở job `Fast smoke checks` trên GitHub Actions, xác định lỗi xảy ra ở bước setup (`npm ci`) hay bước test (`npm run test:smoke:report`).
2. **Nếu fail ở `npm ci`:** kiểm tra `package-lock.json`, phiên bản Node (`22`), hoặc sự cố npm registry. Chưa có test nghiệp vụ nào chạy → phân loại **Environment/CI setup**, không báo product bug.
3. **Nếu fail ở assertion (`SMOKE-01`):** tải artifact `qa-smoke-report-<attempt>` (`smoke-junit.xml`), đọc expected/actual, đối chiếu PR diff ở `src/order-total.mjs`.
4. **Chú ý trạng thái `Regression suite`:** vì có `needs: smoke`, job này sẽ ở trạng thái **`skipped`**. Tuyệt đối không hiểu nhầm `skipped` là “không có lỗi regression”.
5. Sau khi Dev sửa và push commit mới, concurrency sẽ hủy run cũ và kích hoạt run mới trên SHA mới; không dùng kết quả artifact của SHA cũ cho commit mới.

## 2. Ví dụ thực tế một bản Triage khi PR đỏ (mô phỏng)

```text
PR / Build:     PR #42 — Refactor calculateOrderTotal() (mô phỏng)
Commit:         <sha-pr-42>
Checks:
  - Fast smoke checks:  FAILED (SMOKE-01: Expected 285000, Received 165000)
  - Regression suite:   SKIPPED (do phụ thuộc needs: smoke)
Phân loại:      Product bug (sai phép nhân quantity trong vòng lặp tính tổng)
Impact / Risk:  P0 — Tính thiếu tiền đơn hàng khi khách mua quantity > 1
Owner & Action: @dev-author sửa công thức và push commit mới; QA review lại full regression sau khi smoke xanh
Artifact:       qa-smoke-report-1 (smoke-junit.xml)
Recommendation: DO NOT MERGE — Block bởi required check Fast smoke checks
```

## 3. Xử lý khi Nightly fail (`Nightly regression suite`)

1. Kiểm tra `Trigger` trong `$GITHUB_STEP_SUMMARY`: chạy theo `schedule` (`18:17 UTC` = `01:17 UTC+7` thứ 2–6) hay `workflow_dispatch` (kèm `suite` và `reason` do ai kích hoạt).
2. Kiểm tra `Commit SHA` chạy trên `main` và lịch reset/deploy của môi trường staging (nếu có).
3. Tải artifact `qa-nightly-report-<attempt>` và đối chiếu với run liền trước để tách **regression mới** khỏi **flaky lặp lại**.
4. Nếu là lỗi sản phẩm: mở bug có đủ SHA, JUnit/trace, expected/actual. Nếu là flaky: chỉ quarantine khi có owner, link ticket và hạn xử lý; không âm thầm tắt gate P0/P1.

## 4. Branch Protection & Required Checks (cần kiểm trước khi bật)

| Thiết lập cần khớp | Giá trị trong repo này | Rủi ro nếu cấu hình lệch |
| --- | --- | --- |
| Required check #1 | `Fast smoke checks` | Đổi `name:` trong YAML mà không cập nhật branch protection khiến PR treo mãi ở trạng thái “Expected — Waiting for status” |
| Required check #2 | `Regression suite` | Nếu chỉ yêu cầu `smoke`, lỗi ở `REG-01..04` có thể không chặn merge nếu nhánh điều kiện sai |
| Target branch | `main` | Workflow chỉ lắng nghe `main` sẽ không chạy nếu team đổi nhánh tích hợp sang `develop` |
| Fork PR & Secrets | Không truyền secret vào PR untrusted | Cấp secret cho fork PR hoặc dùng `pull_request_target` thiếu kiểm soát dễ gây lộ credential |

## 5. Xử lý khi Workflow không chạy hoặc bị Skip

- Kiểm tra `on.pull_request.branches` (hiện là `[main]`), draft PR policy, và path filters (nếu team thêm sau này).
- Lưu ý: `workflow_dispatch` chỉ hiện nút **Run workflow** trên UI GitHub sau khi file workflow đã tồn tại trên default branch (`main`).
- Với PR từ fork: GitHub không truyền repository secrets theo thiết kế bảo mật; cần ghi rõ test tích hợp nào bị skip thay vì báo full pass.

## 6. Mẫu thông báo trạng thái cho team (copy-paste)

```text
PR/build:
Commit:
Checks: Fast smoke checks (__) / Regression suite (__) / Nightly (__)
Failing test and symptom:
Phân loại: Product bug | Test issue | Environment/CI | Requirement gap
Impact/risk:
Owner and next action:
Artifact/report:
Release recommendation: Ready | Ready with known risk | Not ready
```

---

[← 05 · Scale & Độ ổn định](05-scale-and-stability.md) · [🏠 Trang chủ](../README.md) · [07 · Casebook →](07-casebook.md)
