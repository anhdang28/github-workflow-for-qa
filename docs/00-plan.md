# Repo plan: GitHub Actions workflow cho QA

## Mục tiêu portfolio

Minh họa QA hiểu CI là một phần của quy trình chất lượng: chọn event đúng, đặt gate hợp lý, chạy test có thể lặp lại, giữ report khi fail và diễn giải trạng thái trung thực. Mẫu dùng một module tính tiền MiniShop để mỗi workflow gắn với kết quả cụ thể.

## Hạng mục và tiêu chí hoàn thành

| Hạng mục | Thực hiện trong repo | Tiêu chí review |
| --- | --- | --- |
| 1. CI cho pull request | `.github/workflows/qa-ci.yml` chạy smoke rồi regression | PR fail khi assertion fail; regression chỉ chạy sau smoke |
| 2. Lịch regression | `nightly.yml` theo UTC và chạy tay | Có lịch, manual dispatch, timeout và lý do chạy riêng |
| 3. Dependency/runtime | Node 22, `npm ci`, cache npm, lockfile | Không cài package nổi; cùng revision chạy được |
| 4. Quyền và concurrency | `contents: read`, group theo workflow/ref, cancel run cũ | Token workflow quyền tối thiểu, push mới không tạo run chồng |
| 5. Evidence khi lỗi | Report artifact, summary, trace strategy cho suite UI | QA biết tìm test fail và không nhầm retry-pass với sạch |
| 6. Secrets/environment | Không dùng secret trong sample; hướng dẫn env protection | Secret chỉ vào job cần thiết, không echo vào log |
| 7. Chọn chiến lược theo team | Ma trận team nhỏ/vừa/lớn | Mỗi mức giải thích tradeoff/owner/cost |
| 8. Casebook QA | Mapping bug → gate → workflow result | Có failure triage và report mẫu |

## Các deliverable cụ thể

1. Workflow PR: lint/typecheck/unit/smoke → regression → browser/E2E gate khi cần.
2. Nightly: regression rộng hơn, schedule UTC, dispatch để chạy điều tra.
3. Branch protection checklist: required checks, review, status check names và tình huống merge bị block.
4. Artifacts: HTML/JUnit report, Playwright trace và retention phù hợp.
5. Secrets: GitHub Actions secrets/environment, approval protection, fork PR và nguy cơ từ untrusted code.
6. Caching: cache package manager và browser binary có cân nhắc version/key; cache không phải nơi lưu secret.
7. Parallelism: matrix/sharding, worker, dữ liệu test riêng; quyết định khi suite dài.
8. Observability: workflow summary, duration, flaky trend, failure owner, rerun policy.
9. Runbook: PR đỏ, nightly đỏ, workflow bị skip, permission fail, secret thiếu, flaky fail.

## Ranh giới và bằng chứng

Workflow sample chạy test Node local, không deploy và không gọi dịch vụ ngoài. Repo hiện chưa được publish nên không có run GitHub Actions thật. README/verification chỉ được ghi discovery hoặc local test pass nếu thực sự đã chạy; CI pass chỉ ghi khi có URL run cụ thể.

## Review checklist

- Event/branch filter đúng mục tiêu và không chạy mất gate quan trọng.
- `permissions` tối thiểu, secrets không có ở job không cần.
- `npm ci` dùng lockfile; action version được pin theo policy team.
- Cache key có lockfile/runtime version; không cache dữ liệu nhạy cảm.
- Smoke/regression tách theo thời gian và risk, không nhân đôi vô ích.
- Artifact được upload khi fail và có retention/owner.
- Retry dùng để thu evidence; flaky không được âm thầm gọi pass.
- Required check ổn định, tên job không đổi tùy nhánh.
