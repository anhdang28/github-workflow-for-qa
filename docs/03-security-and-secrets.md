# 03 · Secrets và quyền: QA phải review cả đường dữ liệu

## Vì sao workflow có thể làm lộ credential?

Workflow chạy code từ PR. Log có thể in environment; artifact có thể chứa trace/network body; fork PR có thể chạy nội dung do người ngoài gửi. QA review workflow phải theo dõi secret từ nơi lưu → job được cấp → process sử dụng → log/artifact được giữ.

## Checklist permission

```yaml
# ĐÚNG — Least privilege ở cấp workflow, chỉ cấp quyền tối thiểu từng job cần
permissions:
  contents: read

# TRÁNH — Quyền mặc định quá rộng hoặc write-all trên job chạy untrusted PR code
# permissions: write-all
```

- Đặt `permissions` tối thiểu ở workflow/job; chỉ cấp `write` khi lệnh thật sự cần.
- Không dùng PAT cá nhân để thay `GITHUB_TOKEN` nếu token theo job đủ quyền.
- Tách job test untrusted code khỏi job dùng credential deploy/publish.
- Không chạy `pull_request_target` với checkout/chạy code PR tùy tiện; event này có quyền base repo và đòi review bảo mật đặc biệt.
- Pin action theo policy tổ chức; tổ chức yêu cầu SHA pin thì tuân theo, kèm quy trình update version.

## Secret và environment

Repo sample không cần secret. Với test staging thật:

1. Lưu credential trong GitHub Actions secret hoặc environment secret, không commit `.env`.
2. Chỉ truyền ở step/job cần; tránh khai báo ở workflow global.
3. Không `echo`, dump `env`, ghi Authorization header, hoặc serialize toàn bộ response vào report.
4. Dùng environment protection/approval cho deploy hoặc dữ liệu nhạy cảm.
5. Ưu tiên credential ngắn hạn/ít quyền nếu identity provider hỗ trợ OIDC thay secret dài hạn.
6. Nếu nghi lộ: revoke/rotate ngay, xem log/artifact/cache và lịch sử truy cập.

GitHub masking giảm rủi ro log nhưng không thay việc tránh in secret. Biến đổi/substring của secret có thể không được che như mong muốn.

## Fork pull request

PR từ fork thường không được cấp repository secrets. Test cần secret không nên bị “sửa” bằng cách đưa secret vào untrusted PR job. Có thể chạy suite không secret, dùng mock, hoặc gate test staging trong workflow tin cậy sau review. QA phải ghi test nào bị skip và lý do, không báo full regression pass.

## Trace, report và dữ liệu cá nhân

Playwright trace có thể chứa URL, request/response, DOM và screenshot. Trước khi upload artifact, xác định retention, ai có quyền đọc, dữ liệu nào cần che và môi trường nào được dùng. Không đính report thật vào repo public. Sample ở đây không dùng secret thật.

## Bài review

1. Tìm mọi nơi `secrets.*` trong một workflow staging và đánh dấu job/step nhận secret.
2. Tạo trace khi request có Authorization header; đề xuất cách tránh giữ header/body nhạy cảm.
3. Giải thích vì sao PR từ fork không chạy test staging có credential và cách ghi trạng thái report.
4. Nếu job chỉ đọc source và test, đề xuất permissions tối thiểu, rồi kiểm hành động thực tế có cần quyền khác không.

Nguồn: [GitHub Actions security hardening](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions), [Using secrets](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions), [Events that trigger workflows](https://docs.github.com/en/actions/writing-workflows/choosing-when-your-workflow-runs/events-that-trigger-workflows).

---

[← 02 · Chiến lược phân tầng CI](02-workflow-strategy.md) · [🏠 Trang chủ](../README.md) · [04 · Artifacts & Evidence →](04-artifacts-and-evidence.md)
