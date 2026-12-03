# GitHub Actions cho QA — Từ PR Xanh Đến Quyết Định Release

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-CI%2FCD-2088FF?logo=githubactions&logoColor=white)
![JUnit XML](https://img.shields.io/badge/Reports-JUnit_XML_%2B_Step_Summary-6E40C9)
![Security](https://img.shields.io/badge/Security-Least_Privilege_%26_Policy_Tests-D97706)

> **File YAML hợp lệ cú pháp vẫn có thể để lọt bug lên `main`.**  
> Một PR sửa công thức tính tiền đơn hàng: local dev chạy unit test pass, nhưng trên CI job regression bị skip âm thầm vì path filter, hoặc `workflow_dispatch` dính shell injection, hoặc artifact biến mất đúng lúc test fail. Repo này xây dựng **hệ thống kiến thức + workflow chạy được + policy test tự kiểm soát YAML** dưới góc nhìn **QA Engineering (Middle / Senior)**.

> [!NOTE]
> **Minh bạch phạm vi:** Module tính tiền MiniShop là hệ thống mô phỏng để gắn mỗi quyết định CI/CD với code và report JUnit XML thật — không phải dự án production của công ty. Mọi trạng thái chạy local và GitHub Actions được tách bạch rõ tại [verification.md](docs/verification.md).

---

## Kiến trúc Pipeline trong Repo

```mermaid
flowchart LR
    PR["Pull Request / Push<br/>(branch: main)"] --> CONC["Concurrency Guard<br/>cancel-in-progress: true"]
    CONC --> SMOKE["Job 1: Fast smoke checks<br/>SMOKE-01 + JUnit XML + Summary"]
    SMOKE -->|"needs: smoke"| REG["Job 2: Regression suite<br/>SMOKE + REG-01..04 + WF-01..04<br/>JUnit XML + Summary"]
    REG --> GATE["Branch Protection<br/>Required Checks Gate"]

    CRON["Schedule (18:17 UTC Mon–Fri)<br/>hoặc workflow_dispatch"] --> NIGHTLY["Nightly QA regression<br/>Selected Suite + JUnit (14d) + Summary"]
```

---

## Lộ trình tài liệu (8 chuyên đề + Verification)

| # | Chuyên đề | Câu hỏi QA trọng tâm | Tài liệu |
| --- | --- | --- | --- |
| 0 | **Kế hoạch & Kiến trúc** | Tiêu chí thiết kế repo và deliverable CI/CD cho QA | [00-plan.md](docs/00-plan.md) |
| 1 | **Actions nhìn từ QA** | Event, job, runner, `needs`, UTC cron vs giờ VN (UTC+7), local vs CI | [01-actions-for-qa.md](docs/01-actions-for-qa.md) |
| 2 | **Chiến lược phân tầng CI** | Fast PR vs Regression vs Nightly vs Release gate, path filter, concurrency, quy mô team | [02-workflow-strategy.md](docs/02-workflow-strategy.md) |
| 3 | **Secrets & Bảo mật YAML** | Least privilege, chống script injection, fork PR untrusted, OIDC & bảo vệ trace/PII | [03-security-and-secrets.md](docs/03-security-and-secrets.md) |
| 4 | **Artifacts & Evidence** | JUnit XML, `$GITHUB_STEP_SUMMARY`, `!cancelled()`, `run_attempt` & mẫu QA summary | [04-artifacts-and-evidence.md](docs/04-artifacts-and-evidence.md) |
| 5 | **Scale & Độ ổn định** | Điều tra trước khi scale, matrix, Playwright sharding + blob merge, retry vs flaky tracking | [05-scale-and-stability.md](docs/05-scale-and-stability.md) |
| 6 | **QA Runbook thực chiến** | Quy trình xử lý PR đỏ, Nightly đỏ, job bị skip, lệch tên required checks + mẫu báo cáo | [06-qa-runbook.md](docs/06-qa-runbook.md) |
| 7 | **Casebook lỗi CI hay gặp** | 5 lỗi kinh điển kèm YAML sai vs đúng & 5 tình huống tự kiểm tra (Incident Drill) | [07-casebook.md](docs/07-casebook.md) |
| 8 | **Review Checklist (0–10 điểm)** | Bộ tiêu chí peer-review workflow PR theo 5 trục: Trigger, Reproducibility, Security, Evidence, Ops | [08-review-checklist.md](docs/08-review-checklist.md) |
| ✓ | **Bằng chứng xác minh** | Nhật ký chạy local (JUnit XML + YAML lint + Policy tests) vs trạng thái remote CI | [verification.md](docs/verification.md) |

---

## Điểm nổi bật & Năng lực QA CI/CD thể hiện

- **CI-as-Code Policy Testing ([workflow-policy.test.mjs](tests/workflow-policy.test.mjs)):** Tự động kiểm tra chính 2 file `.github/workflows/*.yml` bằng `node:test` (`WF-01..04`) để chặn cấu hình vi phạm: quyền vượt `contents: read`, thiếu `timeout-minutes`, dùng `pull_request_target`, thiếu `needs: smoke` hoặc nội suy `${{ inputs.* }}` trực tiếp trong shell `run:`.
- **Evidence thật không cần phụ thuộc ngoài:** Dùng Node built-in `--test-reporter=junit` xuất file XML thật (`reports/smoke-junit.xml`, `reports/regression-junit.xml`), upload bằng `if: ${{ !cancelled() }}` kèm `github.run_attempt` và xuất `$GITHUB_STEP_SUMMARY` để reviewer đọc ngay trên GitHub UI.
- **Tư duy Release Governance trưởng thành:** Phân biệt rạch ròi `passed` / `failed` / `skipped` / `flaky (retry-pass)`; không gộp retry-pass vào "100% xanh"; không tắt gate hay cấp secret cho fork PR để làm xanh pipeline.

---

## Kết quả kiểm chứng thực tế (Local)

Xem chi tiết tại [docs/verification.md](docs/verification.md).

| Hạng mục | Lệnh thực thi | Kết quả | Chi tiết |
| --- | --- | --- | --- |
| Fast Smoke + JUnit XML | `npm run test:smoke:report` | **1/1 PASS** | `SMOKE-01` + sinh thật `reports/smoke-junit.xml` |
| Full Regression + Policy + JUnit | `npm run test:regression:report` | **9/9 PASS** | `SMOKE-01`, `REG-01..04`, `WF-01..04` + sinh thật `reports/regression-junit.xml` |
| YAML Syntax Validation | `ruby -ryaml -e ...` | **2/2 VALID** | `.github/workflows/qa-ci.yml` & `.github/workflows/nightly.yml` |
| GitHub Actions Remote Run | Chờ push & mở PR trên GitHub | **CHƯA CHẠY** | Ghi nhận sau khi có run URL & commit SHA thực tế trên GitHub |

---

## Chạy thử nhanh (Quick Start)

Yêu cầu: **Node.js 20+** (không cần tải thư viện ngoài).

```bash
# Chạy nhanh smoke check (1 test)
npm run test:smoke

# Chạy toàn bộ regression + workflow security policy tests (9 tests)
npm run test:regression

# Xuất báo cáo JUnit XML thật vào thư mục reports/ (đã gitignore)
npm run test:smoke:report
npm run test:regression:report
```

---

## Cấu trúc thư mục

```text
github-workflow-for-qa/
├── .github/workflows/
│   ├── qa-ci.yml                  # PR/Push gate: smoke -> needs -> regression + JUnit + Summary
│   └── nightly.yml                # Schedule (18:17 UTC) + workflow_dispatch an toàn qua env
├── docs/                          # 8 chương tài liệu + plan + verification log
├── src/order-total.mjs            # Module tính tổng giỏ hàng MiniShop
└── tests/
    ├── smoke.test.mjs             # SMOKE-01 (fast feedback gate)
    ├── order-total.test.mjs       # REG-01..04 (boundary, duplicate SKU, invalid input, price tamper)
    └── workflow-policy.test.mjs   # WF-01..04 (tự kiểm tra bảo mật & gate của chính file YAML)
```

---

**Nguồn kỹ thuật gốc:** [GitHub Actions Documentation](https://docs.github.com/en/actions) · [Workflow Syntax](https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions) · [Security Hardening for GitHub Actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions)
