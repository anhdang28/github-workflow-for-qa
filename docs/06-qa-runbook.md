# 06 · QA runbook: PR đỏ, nightly đỏ, job bị skip

## PR smoke fail

1. Mở job `Fast smoke checks`, xác định fail ở setup hay test assertion.
2. Nếu `npm ci` fail: kiểm lockfile/runtime/registry; chưa có test nào chứng minh sản phẩm lỗi.
3. Nếu assertion fail: đọc input/expected/actual; tạo issue nếu contract bị vi phạm.
4. Regression job phụ thuộc smoke nên có thể `skipped`; ghi đúng trạng thái, không xem skip là pass.
5. Sau fix, push commit mới; không rerun artifact cũ rồi gắn cho revision mới.

## Nightly fail

1. Kiểm commit SHA, runner, environment và lịch reset dữ liệu.
2. Xác định test fail mới hay flaky đã lặp; đối chiếu run gần nhất.
3. Nếu test staging dùng chung, kiểm rate limit/data pollution/cleanup.
4. Tạo bug với evidence; chỉ quarantine khi có owner, lý do, thời hạn và không bỏ P0/P1 risk âm thầm.
5. Tóm tắt regression pass/fail/skipped và risk còn lại cho team trước release.

## Workflow không chạy

- Xem event, target branch, path filters, draft state và event policy.
- Kiểm required checks có đúng tên job hiện tại.
- `workflow_dispatch` chỉ hiện khi workflow có trên default branch theo policy GitHub; xác nhận branch và quyền người chạy.
- Với fork PR, kiểm secrets/permissions; test cần secret có thể bị skip theo thiết kế.

## Mẫu thông báo team

```text
PR/build:
Commit:
Checks: smoke __ / regression __ / UI __
Failing test and symptom:
Product bug / test issue / environment / requirement gap:
Impact/risk:
Owner and next action:
Artifact/report:
Release recommendation:
```

Không gắn nhãn “QA approve” chỉ vì workflow xanh; xem scope và test bị bỏ qua.
