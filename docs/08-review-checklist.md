# 08 · Checklist review GitHub Actions cho QA

## Triggers và gate

- Pull request target/branch filter có đúng không?
- Push, schedule và manual dispatch có mục đích riêng?
- Có path filter làm bỏ sót shared code?
- Job bắt buộc merge có status ổn định; skipped/fail được xử lý rõ?
- `needs`, `if`, `always()`/`!cancelled()` có đúng semantics?

## Reproducibility

- Checkout revision đúng; Node/runtime pin theo policy.
- Package dùng lockfile và `npm ci`/tương đương.
- Cache key đủ OS/runtime/lockfile khi phù hợp.
- Runner/browser dependency cài rõ; không dựa state runner còn sót.

## Security

- Workflow/job permissions tối thiểu?
- Secret có ở đúng job, không đi vào log/artifact?
- Fork/untrusted PR được xử lý an toàn?
- Action versions tuân policy pin/version update?
- Deploy environment có approval/protection phù hợp?

## QA evidence và vận hành

- Report/artifact có thể tìm và mở; retention hợp lý?
- Retry/flaky được thể hiện riêng?
- Failure có owner/runbook/summary?
- Concurrency cancel có thể hủy run cần hoàn tất không?
- Matrix/shard/worker có dữ liệu độc lập và report merge?
- Chi phí/thời lượng được đo sau tối ưu?

## Chấm điểm tự review

Mỗi nhóm (trigger, reproducibility, security, evidence, vận hành) 0–2 điểm. 9–10: sẵn sàng peer review; 6–8: cần sửa gap cụ thể; 0–5: thiết kế lại gate/security. Khung này giúp review workflow, không đánh giá năng lực người viết.

---

[← 07 · Casebook](07-casebook.md) · [🏠 Trang chủ](../README.md) · [09 · Môi trường Test Cô lập →](09-isolated-test-environments.md)
