# 02 · Thiết kế workflow theo nhịp làm việc của team QA

## Phân tầng CI

```mermaid
flowchart TD
    G1["Tầng 1 · Fast Feedback (mỗi PR · vài phút đầu)<br/>Lint · Typecheck · Unit · API Smoke"] --> G2["Tầng 2 · PR Regression Gate (trước merge)<br/>API Regression · Contract · Browser Smoke"]
    G2 --> G3["Tầng 3 · Nightly / Dispatch (hằng đêm)<br/>Full E2E · Multi-browser Matrix · Dữ liệu mở rộng"]
    G3 --> G4["Tầng 4 · Release Gate (trước deploy)<br/>P0/P1 Critical Flows · Health & Env Check"]
```

| Gate | Thời gian mục tiêu (team tự đo) | Chạy khi | Nội dung |
| --- | --- | --- | --- |
| Fast feedback | phút đầu | mỗi PR | lint, unit, API smoke |
| PR regression | theo budget đội thống nhất | PR trước merge | API regression, browser smoke, contract |
| Nightly | có thể lâu hơn | mỗi đêm/dispatch | full browser, nhiều cấu hình, dữ liệu mở rộng |
| Release gate | theo rủi ro release | trước deploy | P0/P1 critical flow, health/environment check |

Các mức thời gian là thứ team đo và thống nhất, không phải benchmark của repo. Đưa toàn bộ suite dài vào mỗi PR khiến feedback chậm; chỉ chạy smoke thì có thể bỏ regression. Chọn theo lịch release, thời lượng suite, độ ổn định môi trường và chi phí runner.

## Ví dụ theo quy mô team

| Team/sản phẩm | Bắt đầu với | Tăng cấp khi có bằng chứng |
| --- | --- | --- |
| 1–3 QA, một app | Một workflow PR: lint/unit/API smoke + một browser smoke; nightly full suite | Suite PR chậm/flaky thì tách job; đặt owner và report |
| Nhiều squad/service | Workflow reusable/template; job theo service; contract gate; environment secrets riêng | Chia ownership theo CODEOWNERS, parallelize theo dependency |
| Nhiều browser/region, suite lớn | Projects/matrix, shard, artifact merge, concurrency policy rõ | Đo duration, flake rate, runner cost; chỉ thêm shard nếu giảm feedback |

“Team lớn” không tự động cần matrix lớn; mỗi dimension tăng chi phí và tổ hợp cần triage. QA chọn test theo risk, không chạy mọi case mọi browser nếu khác biệt không có rủi ro.

## Pull request gates và skipped jobs

Branch protection cần required checks ổn định. Nếu workflow chỉ chạy trên `main` nhưng yêu cầu check cho PR, PR sẽ không nhận status. Nếu job bị skip vì path filter, check có thể ở trạng thái không như team mong đợi. Trước khi merge policy, QA cần thử cả: PR có code thay đổi, PR chỉ đổi docs, PR draft/ready, workflow fail và workflow bị cancel.

Chỉ thêm path filters khi biết chính xác file nào ảnh hưởng gate. Một shared helper đổi có thể ảnh hưởng nhiều service; path filter quá hẹp sẽ bỏ regression cần chạy.

## Quyết định concurrency

`cancel-in-progress: true` hợp với workflow kiểm PR khi commit mới thay commit cũ và kết quả cũ không còn hữu ích. Với deploy/release hoặc test cần hoàn tất để tạo evidence, cancellation có thể không phù hợp. Group key phải tách theo workflow/ref để tránh hủy nhầm job khác.

## Khi dùng reusable workflow

Dùng khi nhiều repo lặp cùng policy CI và có owner duy trì template. Không dùng chỉ để giảm vài dòng nếu team chưa thống nhất input/output/permission. QA cần kiểm version workflow được gọi, required input, secret passing, quyền caller/callee và cách debug lỗi bên trong.

## Exercise

Đội QA có 900 test UI, PR chạy 28 phút, 12% test fail ngẫu nhiên. Trước khi thêm shard, đo: runtime theo spec, failure reason, shared data, retry-pass rate. Viết quyết định gồm gate PR, nightly, shard strategy, owner flaky và cách theo dõi 2 tuần. Không ghi con số hiệu quả trước khi đo.

---

[← 01 · Actions cho QA](01-actions-for-qa.md) · [🏠 Trang chủ](../README.md) · [03 · Secrets & Bảo mật →](03-security-and-secrets.md)
