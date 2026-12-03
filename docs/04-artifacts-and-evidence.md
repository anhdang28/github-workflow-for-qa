# 04 · Artifact và evidence để QA đọc được lần chạy

## Log xanh/đỏ ở terminal chưa đủ cho triage

Khi một PR hoặc nightly run đỏ, QA trực cần trả lời nhanh 5 câu hỏi mà không phải đoán: **spec nào fail, expected/actual là gì, chạy trên commit SHA nào, artifact tải ở đâu, và có job nào bị skip không?**

## 1. Evidence đã triển khai thực tế trong repo này (JUnit XML + Job Summary)

Cả [`.github/workflows/qa-ci.yml`](../.github/workflows/qa-ci.yml) và [`.github/workflows/nightly.yml`](../.github/workflows/nightly.yml) đều dùng reporter tích hợp sẵn của Node.js (`--test-reporter=junit`) để xuất báo cáo XML thật mà không cần cài thêm package ngoài:

```bash
npm run test:smoke:report      # Sinh reports/smoke-junit.xml (1 test)
npm run test:regression:report # Sinh reports/regression-junit.xml (5 tests)
```

Trong workflow, mỗi job đều thực hiện hai bước thu thập bằng chứng với điều kiện `if: ${{ !cancelled() }}` (vẫn chạy ngay cả khi test fail):
1. **Upload JUnit XML artifact** qua `actions/upload-artifact@v4` (`retention-days: 7` cho PR, `14` cho nightly) kèm `github.run_attempt` trong tên artifact để phân biệt lần chạy đầu và lần rerun.
2. **Ghi `$GITHUB_STEP_SUMMARY`** nêu rõ `event_name`, `sha`, `ref`, tên artifact (và lý do chạy tay ở `nightly.yml`).

Thư mục `reports/` được đưa vào `.gitignore` để không vô tình commit báo cáo local lên repository.

## 2. Mẫu Artifact cho Playwright UI/API suite (template tham khảo)

Khi mở rộng sang bộ test browser (xem repo `../playwright-automation-testing`), upload thêm HTML report và trace:

```yaml
- name: Run Playwright suite
  run: npx playwright test
- name: Upload report and traces
  if: ${{ !cancelled() }}
  uses: actions/upload-artifact@v4
  with:
    name: playwright-report-${{ github.run_attempt }}
    path: |
      playwright-report/
      test-results/
    if-no-files-found: ignore
    retention-days: 14
```

*Ghi chú trung thực:* Repo `github-workflow-for-qa` hiện chạy Node test (`node --test`), không cài Playwright. Đoạn YAML trên là template tham chiếu khi áp dụng cho UI suite, không phải workflow đã chạy trong repo này.

## 3. Mẫu QA Summary cho người đọc quyết định release

```text
Commit:         <commit-sha>
Environment:    staging-qa (ví dụ minh họa)
Scope:          checkout smoke + API regression
Result:         42 passed / 1 failed / 2 skipped
Retry-pass:     1 (flaky — cần mở ticket điều tra)
Known bugs:     QA-123 (chưa fix, PO đang đánh giá rủi ro)
Not run:        payment callback (sandbox bên thứ ba bảo trì)
Artifacts:      JUnit XML URL / Playwright trace URL
Recommendation: NOT READY — chờ quyết định cho QA-123 và xác nhận lại payment callback
```

Đây là **mẫu trình bày** (số liệu minh họa, không phải kết quả chạy repo này). Quy tắc bắt buộc: **luôn tách riêng `skipped`, `blocked`, và `retry-pass`**; không bao giờ gộp retry-pass vào “100% xanh”.

## 4. Chọn định dạng report theo mục đích QA

| Format | Dùng khi nào | Tradeoff & lưu ý bảo mật |
| --- | --- | --- |
| **GitHub Job Summary (`$GITHUB_STEP_SUMMARY`)** | Reviewer/PO cần nhìn kết luận ngay trên trang run | Ngắn gọn, không thay được chi tiết từng assertion fail |
| **JUnit XML** *(đã chạy local ở repo này)* | Đọc cấu trúc pass/fail/time, tích hợp test management hoặc PR annotation | Cần tránh đưa token/PII vào tên test case |
| **Playwright HTML Report** | QA điều tra bước fail, DOM, console và ảnh chụp | Dung lượng lớn hơn XML; cần `retention-days` rõ |
| **Playwright Trace ZIP** | Debug flaky, race condition, network request/response | Có thể chứa header `Authorization` hoặc body nhạy cảm — cần kiểm soát quyền truy cập artifact |

## Bài tập

1. Chạy `npm run test:regression:report` ở máy local rồi mở `reports/regression-junit.xml`; đối chiếu các `<testcase>` với `tests/smoke.test.mjs`, `tests/order-total.test.mjs` và `tests/workflow-policy.test.mjs`.
2. Soạn policy artifact cho một team 5 người: retention cho PR vs nightly, ai được tải trace, cách che header `Authorization`.
3. Một PR có `4 passed / 0 failed / 1 retry-pass` ở luồng checkout P0. Viết QA recommendation trung thực và lý do.

---

[← 03 · Secrets & Bảo mật](03-security-and-secrets.md) · [🏠 Trang chủ](../README.md) · [05 · Scale & Độ ổn định →](05-scale-and-stability.md)
