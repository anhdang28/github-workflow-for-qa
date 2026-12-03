# 07 · Casebook GitHub workflow cho QA

## 1. Bảng ánh xạ Sample Test Code → Workflow Gate trong repo

| Test ID | File | Rủi ro kiểm tra | Job chạy trên CI |
| --- | --- | --- | --- |
| `SMOKE-01` | `tests/smoke.test.mjs` | Tính tổng giỏ MiniShop hợp lệ (`bottle ×2 + notebook ×1 = 285000`) | `Fast smoke checks` **và** `Regression suite` |
| `REG-01` | `tests/order-total.test.mjs` | Biên `quantity` (`1`, `5`, `0`, `6`, `"2"`) và SKU không tồn tại | `Regression suite` + `Nightly regression suite` |
| `REG-02` | `tests/order-total.test.mjs` | Chặn hai dòng trùng SKU trong cùng giỏ hàng | `Regression suite` + `Nightly regression suite` |
| `REG-03` | `tests/order-total.test.mjs` | Chặn giỏ rỗng `[]`, sai kiểu `null`, số âm `-1`, số thập phân `1.5` | `Regression suite` + `Nightly regression suite` |
| `REG-04` | `tests/order-total.test.mjs` | Bỏ qua `price: 1` giả mạo từ payload, tính theo giá catalog (`240000`) | `Regression suite` + `Nightly regression suite` |
| `WF-01..04` | `tests/workflow-policy.test.mjs` | Tự kiểm tra bảo mật & gate của YAML: least privilege, `timeout-minutes`, `needs: smoke`, `!cancelled()`, chặn script injection | `Regression suite` + `Nightly regression suite` |

## 2. Năm tình huống lỗi workflow QA hay gặp (kèm YAML sai vs đúng)

### Case A · PR hiện dấu xanh nhưng `Regression suite` bị skip âm thầm

- **Tình huống:** Dev thêm `paths: ['src/**']` hoặc `if:` sai làm `regression` bị `skipped` khi sửa file config/schema. GitHub vẫn hiện workflow thành công nếu chỉ yêu cầu `smoke` trong branch protection.
- **Cách sửa & kiểm chứng:** Không thêm path filter khi chưa rà soát toàn bộ file ảnh hưởng; bắt buộc cả `Fast smoke checks` và `Regression suite` trong required checks; đọc conclusion của **từng job** chứ không chỉ nhìn icon tổng.

### Case B · Script injection qua `workflow_dispatch` input hoặc tiêu đề PR

```yaml
# SAI (nguy cơ shell injection nếu người chạy nhập ký tự shell vào reason):
- run: echo "Reason: ${{ inputs.reason }}" >> "$GITHUB_STEP_SUMMARY"

# ĐÚNG (đã áp dụng trong .github/workflows/nightly.yml):
- env:
    DISPATCH_REASON: ${{ inputs.reason || 'scheduled nightly run' }}
  run: echo "- Reason: $DISPATCH_REASON" >> "$GITHUB_STEP_SUMMARY"
```

QA review YAML không chỉ kiểm lệnh test mà còn kiểm dữ liệu người dùng nhập có đi thẳng vào shell `run:` hay không.

### Case C · Secret staging không có trong PR từ fork

- **Tình huống:** Test tích hợp đăng nhập staging fail vì `STAGING_TOKEN` rỗng trên PR từ fork ngoài.
- **Quyết định QA:** Không bao giờ dùng `pull_request_target` checkout code PR rồi cấp secret để “làm xanh CI”. Chạy bộ unit/smoke không cần secret trên fork PR, ghi rõ integration staging là **SKIPPED (untrusted fork)**, và chạy integration trên môi trường tin cậy sau khi review code.

### Case D · Test đỏ lần 1, xanh ở lần retry (Flaky che mất rủi ro)

- **Tình huống:** CI bật `retries: 1`, test P0 checkout fail lần 1 do race condition rồi pass ở lần 2.
- **Quyết định QA:** Ghi nhận `flaky (retry-pass: 1)` tách biệt khỏi `passed`. Tải trace của **attempt 1** (bằng tên artifact gắn `github.run_attempt`), mở ticket điều tra nguyên nhân gốc trước khi chấp nhận cho release P0.

### Case E · Nightly xanh nhưng lỗi vẫn lọt lên production

- **Cách QA điều tra khoảng trống (gap analysis):**
  1. Kiểm tra scope: bộ nightly có test luồng vừa lỗi (ví dụ webhook thanh toán, rollback DB) hay đang dùng mock?
  2. Kiểm tra môi trường & dữ liệu: nightly chạy dữ liệu mẫu quá sạch hay contract staging khác production?
  3. Chuyển sự cố production (đã ẩn danh dữ liệu khách hàng) thành một regression test mới có oracle rõ, chạy lại để chứng minh test bắt được bug trước khi fix.

## 3. Incident Drill — Tự Luyện Phản Xạ QA CI/CD

<details>
<summary><strong>Tình huống 1:</strong> Dev đổi tên job <code>Fast smoke checks</code> thành <code>Smoke</code> trong <code>qa-ci.yml</code>. Mọi step đều PASS nhưng nút Merge vẫn bị khóa vĩnh viễn. Nguyên nhân là gì?</summary>

- **Branch Protection** khớp chính xác theo **tên hiển thị (`name:`)** của job. Khi đổi tên mà không cập nhật Required Status Checks trong Settings → Branches, GitHub sẽ chờ mãi check cũ `Fast smoke checks` ("Expected — Waiting for status to be reported").
</details>

<details>
<summary><strong>Tình huống 2:</strong> Một job upload Playwright trace bằng bước mặc định (không có <code>if:</code>). Khi test UI fail, QA mở trang Run nhưng không thấy artifact nào để debug. Tại sao?</summary>

- Mặc định GitHub Actions chỉ chạy step tiếp theo khi tất cả step trước đó `success()`. Khi test fail, bước upload artifact bị skip! Phải thêm `if: ${{ !cancelled() }}` (hoặc `if: failure()`) để vẫn thu được JUnit XML / HTML report / trace khi lỗi xảy ra.
</details>

<details>
<summary><strong>Tình huống 3:</strong> PR của team sửa mỗi file <code>package.json</code> để nâng cấp dependency, nhưng workflow có <code>paths: ['src/**']</code>. Kết quả PR được merge với dấu xanh mà không chạy 1 test nào. Phòng tránh thế nào?</summary>

- Path filter phải bao phủ cả `package.json`, `package-lock.json`, `.github/workflows/**` và các shared config; hoặc tốt nhất với repo quy mô vừa/nhỏ là bỏ `paths:` để mọi PR đều đi qua fast smoke gate.
</details>

---

[← 06 · QA Runbook](06-qa-runbook.md) · [🏠 Trang chủ](../README.md) · [08 · Review Checklist →](08-review-checklist.md)
