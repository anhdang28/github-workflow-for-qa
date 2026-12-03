# 01 · GitHub Actions nhìn từ công việc QA

## Ticket thật sự đang cần gì?

PR đổi công thức tiền. QA muốn test chạy trên đúng revision, ai cũng thấy kết quả, merge bị chặn nếu test đỏ. Để review cách đó, đọc workflow như quy trình:

`event → runner → checkout code → setup runtime → install lockfile → test → report → required check`

| Thành phần | Câu hỏi QA | Ví dụ trong repo |
| --- | --- | --- |
| Event | Chạy khi nào? | `pull_request` vào main, push main, nightly schedule |
| Job | Nhóm công việc nào độc lập? | `smoke`, `regression` |
| Step | Lệnh tuần tự nào chạy trong job? | checkout → setup-node → `npm ci` → test |
| Runner | Máy nào chạy? | `ubuntu-latest` |
| `needs` | Gate phụ thuộc gate nào? | regression đợi smoke pass |
| `permissions` | Workflow token được quyền gì? | chỉ `contents: read` |
| Artifact | Evidence tải ở đâu? | report/test result upload khi fail trong workflow mở rộng |

## Đọc workflow PR theo trình tự

Trong [qa-ci.yml](../.github/workflows/qa-ci.yml):

1. `pull_request.branches: [main]`: PR target main sẽ kích hoạt workflow.
2. `push.branches: [main]`: commit vào main cũng chạy lại gate.
3. `permissions.contents: read`: job không cần quyền ghi repository.
4. `concurrency` group theo workflow/ref: run cũ của cùng PR bị hủy khi revision mới tới.
5. `smoke` cài dependency theo lockfile và chạy test ngắn.
6. `regression.needs: smoke`: không tốn tài nguyên chạy regression nếu smoke đỏ.

Tên job có thể trở thành required check. Đổi `name` hoặc cấu trúc job có thể cần cập nhật branch protection; QA cần biết điều đó khi đổi workflow.

## UTC và lịch chạy

Cron GitHub Actions dùng UTC. `nightly.yml` chạy 18:17 UTC các ngày trong tuần, tương đương 01:17 sáng hôm sau ở Việt Nam (UTC+7). Lịch không nên trùng giờ deploy/data reset nếu test cần môi trường chung. `workflow_dispatch` cho phép chạy tay khi QA cần kiểm tra ngay.

Schedule có thể trễ khi tải cao; không dùng cron như cam kết thời gian chính xác tới phút. Với smoke blocking PR, dùng event PR; nightly bổ sung coverage, không thay gate PR.

## Local test khác workflow test

Local `npm run test:regression` pass chứng minh script ở môi trường đó pass. Nó chưa chứng minh runner GitHub, permission, cache hoặc branch protection đúng. Ngược lại workflow fail ở `npm ci` chưa nói regression có bug. QA phải xem job/step fail và tách product/test/environment/workflow.

## Bài tập

1. Tạm đổi script smoke thành lệnh fail; xác nhận job regression bị skip do `needs`.
2. Đổi branch filter khỏi main; lập danh sách PR nào sẽ không chạy.
3. Đổi timezone 18:17 UTC sang giờ VN dự kiến và ghi trong runbook.
4. Liệt kê permission cần nếu job chỉ chạy Node test; so với quyền write package/deploy.

---

[← 00 · Plan](00-plan.md) · [🏠 Trang chủ](../README.md) · [02 · Chiến lược phân tầng CI →](02-workflow-strategy.md)
