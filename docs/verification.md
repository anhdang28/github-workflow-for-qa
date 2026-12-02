# Verification log

| Hạng mục | Lệnh | Kết quả |
| --- | --- | --- |
| Smoke test | `npm run test:smoke` | PASS 1/1 local |
| Full local regression | `npm run test:regression` | PASS 3/3 local |
| GitHub Actions PR gate | Workflow run URL + SHA | Chưa có run cho tới khi repo được publish |
| Nightly/manual dispatch | Workflow run URL + event | Chưa có run cho tới khi repo được publish |

Hai lệnh local chạy trên Node v26.13.1 vào 2026-12-02. Workflow GitHub chưa chạy vì repo vẫn local; không có run URL/SHA từ Actions để báo.
