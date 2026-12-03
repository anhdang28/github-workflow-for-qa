# 05 · Scale và độ ổn định: đừng chữa flaky bằng thêm máy

## Thứ tự điều tra trước khi scale

1. Đo thời lượng theo test/job, không chỉ tổng suite.
2. Phân loại fail: product, test, data, environment, runner.
3. Kiểm isolation, thứ tự, port, rate limit và await.
4. Tách test theo rủi ro/tầng; giữ fast feedback.
5. Chỉ sau đó xem matrix, workers hoặc sharding.

## Matrix

Matrix phù hợp khi cùng bộ test cần Node version/browser/OS/region khác nhau. Mỗi tổ hợp tạo thêm thời gian và failure cần triage. Ưu tiên ma trận đại diện cho support policy; nightly có thể chạy ma trận rộng, PR chỉ chạy cấu hình quan trọng.

## Sharding

Sharding chia test thành nhiều runner qua `--shard=1/4`…`4/4`. Cần merge report và đảm bảo test không chia sẻ dữ liệu hoặc dựa thứ tự. Shard cân bằng theo thời gian, không theo số file; một file dài có thể làm một shard kéo chậm cả job. Nếu dùng test env chung, namespace theo shard/run.

Mẫu sharding + merge report cho bộ Playwright quy mô lớn (template tham chiếu):

```yaml
strategy:
  fail-fast: false
  matrix:
    shard: [1/4, 2/4, 3/4, 4/4]
steps:
  - run: npx playwright test --shard=${{ matrix.shard }} --reporter=blob
  - uses: actions/upload-artifact@v4
    if: ${{ !cancelled() }}
    with:
      name: blob-report-${{ strategy.job-index }}
      path: blob-report/
      retention-days: 3
# Sau đó một job merge-reports dùng `npx playwright merge-reports --reporter html ./all-blob-reports`
```

## Workers và dữ liệu

Tăng workers giảm elapsed time nhưng tăng tải backend, tranh chấp data/rate limit và khó debug. Với Playwright, mỗi worker/test phải có state an toàn. Bắt đầu với CI workers 1 khi cần ổn định; tăng có đo lường và theo dõi flake/duration, không áp dụng con số chung cho mọi team.

## Retry policy

Retry hữu ích để giữ trace và cho phép suite tiếp tục, nhưng làm tăng thời gian và che độ bất ổn nếu report chỉ nhìn final status. Theo dõi `failed`, `flaky`, `passed`, `skipped` riêng. Đặt owner/SLA triage cho flaky; không retry vô hạn và không tự động xóa test đỏ khỏi gate.

## Caching

Cache npm dựa lockfile giảm thời gian install. Cache Playwright browser cần cân nhắc browser revision/OS; cache sai key làm browser binary không tương thích. Cache không dùng để truyền output test làm nguồn sự thật hoặc lưu credential. So sánh elapsed time trước/sau và đảm bảo clean install vẫn pass.

## Bài tập

Suite 40 phút, 10% flaky, một runner staging giới hạn 20 request/giây. Đề xuất phân tầng PR/nightly, worker/shard, rate limit strategy, report flaky riêng và cách đo trước/sau. Không đưa ra tuyên bố “nhanh hơn 4 lần” chỉ vì tạo 4 shard; overhead và queue cũng ảnh hưởng.

---

[← 04 · Artifacts & Evidence](04-artifacts-and-evidence.md) · [🏠 Trang chủ](../README.md) · [06 · QA Runbook →](06-qa-runbook.md)
