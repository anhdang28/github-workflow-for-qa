# 04 · Artifact và evidence để QA đọc được lần chạy

## Log xanh/đỏ chưa đủ

Khi test fail, người trực cần biết spec nào, assertion nào, response nào, trace ở đâu và code revision nào chạy. Workflow có thể upload `playwright-report/`, `test-results/` hoặc JUnit XML. Artifact phải chỉ chứa dữ liệu cần chẩn đoán và có retention phù hợp.

## Artifact workflow mẫu cho Playwright suite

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

`if: !cancelled()` giữ report khi test fail; cancellation có thể bỏ artifact nếu run bị dừng. Nếu artifact có dữ liệu nhạy cảm, giảm quyền truy cập/retention hoặc chỉ upload report đã lọc. Sample workflow hiện chỉ chạy Node test và chưa có Playwright, nên đoạn trên là template hướng dẫn, không được tính là file đã chạy.

## Summary cho release reader

```text
Commit: <sha>
Environment: staging-qa
Scope: checkout smoke + API regression
Result: 42 passed / 1 failed / 2 skipped
Retry-pass: 1 (triage required)
Known bugs: QA-123 (accepted risk by owner)
Not run: payment callback (sandbox unavailable)
Artifacts: report URL, trace URL
Recommendation: not ready until QA-123 decision
```

Đây là **mẫu**, số liệu placeholder không phải run repo. Summary phải nêu skipped/blocked và retry-pass. Đừng gọi “all green” nếu job bị skip hoặc test flaky chỉ pass retry.

## Chọn report format

| Format | Dùng khi | Tradeoff |
| --- | --- | --- |
| GitHub job summary | Người review cần kết luận nhanh | Không thay report từng test |
| HTML report | Điều tra assertion/trace | Artifact lớn, cần retention/access policy |
| JUnit XML | Test management/PR annotations | Metadata có thể làm lộ tên dữ liệu; cấu hình export |
| Trace ZIP | Điều tra UI/network/timing | Có thể chứa data nhạy cảm |

## Bài tập

1. Chỉnh template report cho test API thuần không có browser trace.
2. Ghi policy artifact: retention, access, redaction, owner.
3. Mô phỏng một run có `1 flaky retry-pass`; quyết định release recommendation và lý do.
