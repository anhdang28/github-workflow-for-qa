# GitHub Actions cho QA: từ PR xanh đến quyết định release

Một PR đổi cách tính tổng đơn hàng. Dev thấy unit test local pass, nhưng QA cần biết: regression có chạy đúng commit không, ai thấy fail, report nằm ở đâu, và có thể merge nếu workflow bị skip không? Repo này giải thích Actions qua các quyết định QA thực tế và workflow mẫu có code chạy được.

Sample dùng MiniShop giả định, không phải dự án Annie từng làm. Đọc [plan](docs/00-plan.md), sau đó xem [CI workflow](.github/workflows/qa-ci.yml) và [nightly workflow](.github/workflows/nightly.yml).

## Nội dung review

| Hạng mục | Tài liệu |
| --- | --- |
| Event, job, step, runner, dependency graph | [Actions cho QA](docs/01-actions-for-qa.md) |
| PR gate, smoke/regression/nightly, team size | [Workflow strategy](docs/02-workflow-strategy.md) |
| Secrets, permission, fork PR, environments | [Security](docs/03-security-and-secrets.md) |
| Cache, artifacts, report, trace, summary | [Evidence](docs/04-artifacts-and-evidence.md) |
| Matrix, workers, sharding, flaky | [Scale and stability](docs/05-scale-and-stability.md) |
| Triage và mẫu report | [QA runbook](docs/06-qa-runbook.md) |
| Các case đã thực thi | [Casebook](docs/07-casebook.md) |
| Review workflow | [Checklist](docs/08-review-checklist.md) |
| Trạng thái xác minh thực tế | [Verification](docs/verification.md) |

## Trạng thái local

Đã chạy `npm run test:smoke` (**1/1 pass**) và `npm run test:regression` (**3/3 pass**) trên Node v26.13.1 ngày 2026-12-02. Đây là kết quả test sample local; GitHub Actions chưa có run vì repo chưa push.

## Chạy mẫu local

```bash
npm ci
npm run test:smoke
npm run test:regression
```

Workflow có sample static test để quan sát gate; nó không giả làm đầy đủ project thực tế. Muốn chạy GitHub Actions, tạo repo riêng, push branch và mở PR; đến lúc có run mới ghi kết quả Actions.

## Một workflow khác test script

QA review workflow theo thứ tự: event và branch → quyền token → dependency install → test gate → artifact/report → notification/owner → branch protection. File YAML hợp lệ về cú pháp vẫn có thể sai hành vi, ví dụ job regression không phụ thuộc smoke, fork PR có secret, hoặc check bị skip mà branch protection không block.

Nguồn kỹ thuật chính: [GitHub Actions documentation](https://docs.github.com/en/actions), [workflow syntax](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions), [security hardening](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions).
