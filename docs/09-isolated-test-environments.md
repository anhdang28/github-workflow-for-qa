# 09 · Môi trường Test Cô lập với Docker Compose & CI-as-Code Policy

> **Một bài test đúng logic nhưng chạy trên môi trường dùng chung bẩn vẫn là nguồn sinh flaky lớn nhất của mọi đội QA.**  
> Khi 5 PR cùng bắn đơn hàng vào một server staging duy nhất, PR A xóa mất SKU test của PR B, hoặc cổng thanh toán bên thứ ba (`Wallet ABC` sandbox) đang bảo trì khiến cả team đứng hình không thể merge. Chuyên đề này hướng dẫn cách thiết kế **Ephemeral Test Environment** bằng Docker Compose, kết hợp **Service Virtualization**, **Deterministic Data Reset** và **CI-as-Code Environment Policy Tests**.

---

## 1. Kiến trúc Ephemeral Test Stack trong Repo

Mỗi lần CI chạy job `docker-env-check` (hoặc QA chạy local), hệ thống dựng một stack hoàn toàn mới bên trong mạng cầu nội bộ `qa-isolated-net`, chờ `wallet-mock` đạt trạng thái `service_healthy`, chạy `qa-runner` kiểm chứng toàn bộ regression + live HTTP contract, rồi hủy toàn bộ container & volume bằng `down -v`.

```mermaid
flowchart LR
    CI["GitHub Actions Runner / Local CLI"] --> CFG["Validate Compose Config (config --quiet)"]
    CFG --> NET["Isolated Bridge Network (qa-isolated-net)"]
    NET --> MOCK["wallet-mock (node:22-alpine, USER node, read_only: true)"]
    MOCK -->|"healthcheck: /health -> service_healthy"| RUNNER["qa-runner (WALLET_MOCK_URL=http://wallet-mock:4010)"]
    RUNNER -->|"POST /qa/reset + /payments/intents"| MOCK
    RUNNER -->|"exit code (--exit-code-from qa-runner)"| DOWN["Cleanup: docker compose down -v (if: always)"]
```

> [!NOTE]
> Cả `wallet-mock` và `qa-runner` đều không mở `ports:` ra host trong [docker-compose.test.yml](../docker-compose.test.yml). Điều này đảm bảo không đụng cổng khi nhiều runner/worker chạy song song và loại bỏ rủi ro lộ mock endpoint ra mạng ngoài.

---

## 2. Shared Staging vs Ephemeral Docker Compose CI (Trade-off Matrix)

Một sai lầm phổ biến là cố ép **mọi loại test** lên cùng một kiểu môi trường. Senior QA cần chọn đúng loại môi trường theo rủi ro và tần suất thực thi:

| Tiêu chí đánh giá | Shared Staging Environment | Ephemeral Docker Compose (CI / Local) | Khuyến nghị sử dụng |
| --- | --- | --- | --- |
| **Độ cô lập dữ liệu (Data Isolation)** | Thấp — nhiều PR/QA dễ ghi đè dữ liệu của nhau | Tuyệt đối — mỗi run có state trắng và mạng riêng (`qa-isolated-net`) | Dùng Ephemeral cho PR gate & regression tự động |
| **Tốc độ phản hồi & Tái hiện (Reproducibility)** | Chậm, khó tái hiện lỗi phụ thuộc state cũ | Nhanh (vài giây–vài phút), dựng giống hệt nhau ở local và CI | Dùng Ephemeral để debug PR đỏ ngay trên máy QA |
| **Độ ổn định trước third-party API** | Dễ đỏ hàng loạt khi sandbox đối tác chậm/rate-limit | Ổn định — giả lập deterministic qua mock/virtual service | Dùng Service Virtualization trên PR; giữ smoke thật trên Staging/Pre-prod |
| **Phát hiện lỗi tích hợp thật (Real Integration / Infra)** | Cao — phản ánh cấu hình cloud, DNS, IAM, TLS thật | Giới hạn trong phạm vi các container được mô phỏng | Giữ Shared Staging/UAT cho contract/E2E trước release & exploratory |
| **Chi phí vận hành & dọn dẹp** | Tốn công trực môi trường, reset DB thủ công | Tự dựng và tự hủy (`down -v`), trả tiền theo phút runner | Kết hợp cả hai theo chiến lược phân tầng (Test Pyramid) |

> [!TIP]
> Quy tắc thực chiến cho team vừa và lớn: **PR Gate chạy trên Ephemeral Docker Compose + Service Virtualization** để đạt tín hiệu nhanh, sạch, không flaky; **Pre-release / Nightly Smoke** chạy thêm một tập bài kiểm tra gọn trên Staging thật để xác nhận cấu hình mạng, chứng chỉ TLS và hợp đồng thực tế với đối tác.

---

## 3. Container Security Hygiene dành cho QA

File `Dockerfile.test` và `docker-compose.test.yml` thường bị bỏ qua khi review bảo mật vì tâm lý "chỉ để chạy test". Thực tế, container test chạy ngay trong CI runner và máy cá nhân của toàn bộ kỹ sư — nếu cấu hình lỏng lẻo, đây là bề mặt tấn công rất dễ bị khai thác.

| Nguyên tắc bảo mật | Cấu hình bắt buộc trong Repo | Vì sao QA phải kiểm soát (Policy Test) |
| --- | --- | --- |
| **Pinned Base Image** | `FROM node:22-alpine` (cấm `:latest`) | Tránh trường hợp image âm thầm đổi major version giữa sprint gây gãy build không rõ nguyên nhân (`ENV-01`). |
| **Non-root Execution** | `USER node` + `COPY --chown=node:node` | Giảm thiểu blast radius nếu một dependency test bị khai thác lỗ hổng thực thi mã (`ENV-01`). |
| **Locked Dependency Install** | `RUN npm ci` | Cài chính xác cây phụ thuộc trong `package-lock.json`, không tự nâng bản minor/patch âm thầm (`ENV-01`). |
| **Read-only Root Filesystem** | `read_only: true` + `tmpfs: [/tmp]` + `no-new-privileges:true` | Ngăn service mock/app bị ghi đè file thực thi trong lúc chạy test (`ENV-02`). |
| **Isolated Bridge Network** | `networks: qa-isolated-net (driver: bridge)` | Cô lập lưu lượng nội bộ giữa `qa-runner` và `wallet-mock`, không gắn chung mạng default lẫn lộn (`ENV-02`). |
| **Zero Prod DB Dump / PII / Real Secrets** | Không hardcode URL staging/prod, API key, token hay dùng dump dữ liệu khách hàng thật | Tránh rò rỉ dữ liệu cá nhân (PII) vào CI logs, Docker layer cache hoặc repo công khai (`ENV-02`). |

> [!WARNING]
> Tuyệt đối không đưa file dump database production (dù "đã che bớt vài cột") vào Docker image test hay Git repository. Dữ liệu test cần là **synthetic data** sinh có chủ đích, đủ đại diện cho các phân vùng tương đương (Equivalence Partitioning) và giá trị biên (Boundary Value Analysis).

---

## 4. Chiến lược Deterministic Test Data Seed & `/qa/reset`

Ngay cả khi đã dùng container riêng, nếu nhiều test case dùng chung một instance service trong cùng một phiên chạy, test sau vẫn có thể bị ảnh hưởng bởi state của test trước (**Test Interdependence**).

Chiến lược 3 lớp để đạt **Deterministic State**:

1. **Fresh Container per Run:** Mỗi job CI khởi tạo bộ container mới và xóa sạch volume khi kết thúc (`docker compose -f docker-compose.test.yml down -v`).
2. **Explicit Reset Hook (`/qa/reset`):** Mock server (`src/wallet-mock-server.mjs`) cung cấp endpoint `POST /qa/reset` để xóa toàn bộ bản ghi `intentsByKey` và đặt bộ đếm `sequence = 0` về trạng thái ban đầu trước/sau mỗi test case độc lập.
3. **Deterministic Identifiers & Idempotency Keys:** Trong `ENV-03`, lần tạo đầu tiên với `Idempotency-Key: idem-minishop-1001` luôn trả `201` kèm `intentId: wabc_intent_0001` (`idempotentReplay: false`); gọi lại đúng key & payload trả `200` (`idempotentReplay: true`); tái sử dụng key với payload khác trả `409 Conflict`; sau `POST /qa/reset`, cùng key đó tạo mới lại sạch sẽ về `201` và `wabc_intent_0001`.

> [!IMPORTANT]
> Endpoint `/qa/reset` chỉ tồn tại trong **mock/test server cô lập** hoặc bị khóa chặt bằng feature flag ở môi trường test nội bộ — không bao giờ expose đường dẫn reset dữ liệu lên môi trường production.

---

## 5. Service Virtualization & Fault Mocking cho Third-Party API (`Wallet ABC`)

Khi kiểm thử luồng thanh toán MiniShop tích hợp ví điện tử `Wallet ABC`, việc gọi thẳng sandbox bên thứ ba trong mọi PR gây ra 4 vấn đề lớn:

- **Không kiểm soát được trạng thái lỗi:** Rất khó ép sandbox thật trả về đúng `409 Idempotency Conflict`, `429 Rate Limited` hay `504 Gateway Timeout` theo yêu cầu test case.
- **Tốc độ chậm & giới hạn quota:** Nhiều PR chạy song song nhanh chóng chạm rate limit của đối tác.
- **Phụ thuộc lịch bảo trì:** Sandbox đối tác down khiến toàn bộ pipeline merge bị chặn dù code MiniShop không hề sai.
- **Rò rỉ credentials:** Cần truyền API key sandbox vào job PR (rủi ro cao đặc biệt với fork PR).

Trong repo này, [src/wallet-mock-server.mjs](../src/wallet-mock-server.mjs) mô phỏng gọn nhẹ bằng Node.js built-in `node:http` (không cần thư viện ngoài):

| Endpoint | Phương thức | Hành vi Deterministic | Mục đích QA |
| --- | --- | --- | --- |
| `/health` | `GET` | `200 { status: "ok", service: "wallet-abc-mock" }` | Phục vụ Docker `healthcheck` và `condition: service_healthy` thay cho `sleep` mù |
| `/payments/intents` | `POST` | `201` (key mới), `200` (replay cùng payload), `409` (trùng key khác payload), `400` (thiếu header/payload sai) | Kiểm chứng idempotency và hợp đồng thanh toán `Wallet ABC` |
| `/qa/reset` | `POST` | `200 { status: "reset", clearedIntents }` | Đảm bảo dữ liệu giữa các test case hoàn toàn độc lập |

---

## 6. Tự động kiểm tra Chính sách Môi trường (CI-as-Code Policy Tests)

Giống như `WF-01..05` bảo vệ file YAML workflow, bộ test [tests/docker-env-policy.test.mjs](../tests/docker-env-policy.test.mjs) kiểm soát trực tiếp hạ tầng test dưới dạng code:

- **`ENV-01`:** Xác nhận `Dockerfile.test` pin `node:22-alpine` (không dùng `:latest`), có `USER node` và dùng `npm ci`.
- **`ENV-02`:** Xác nhận `docker-compose.test.yml` có `healthcheck` trỏ vào `http://127.0.0.1:4010/health`, `condition: service_healthy`, mạng riêng `qa-isolated-net`, `read_only: true`, `tmpfs: [/tmp]`, đồng thời chặn URL staging/production hoặc secret bị hardcode.
- **`ENV-03`:** Khởi chạy trực tiếp `createWalletMockServer()` trên ephemeral port `0` để kiểm chứng `/health`, idempotency `201 -> 200 -> 409` trên `/payments/intents` và cô lập dữ liệu qua `/qa/reset`. Khi chạy bên trong Docker Compose (`WALLET_MOCK_URL=http://wallet-mock:4010`), test tiếp tục kiểm chứng kết nối thực tế xuyên container qua `qa-isolated-net`.
- **`WF-05`:** Xác nhận job `docker-env-check` trong `.github/workflows/qa-ci.yml` phụ thuộc `needs: smoke`, chạy `config --quiet`, chạy stack bằng `--abort-on-container-exit --exit-code-from qa-runner` và luôn dọn sạch bằng `down -v` dưới `if: ${{ always() }}`.

---

## 7. Lệnh chạy thực tế trên Local và CI

```bash
# 1. Kiểm tra cú pháp & cấu hình Docker Compose trước khi dựng container
docker compose -f docker-compose.test.yml config --quiet

# 2. Dựng stack cô lập, đợi wallet-mock healthy, chạy regression và lấy đúng exit code của qa-runner
docker compose -f docker-compose.test.yml up --build --abort-on-container-exit --exit-code-from qa-runner

# 3. Luôn dọn sạch container, network và volume sau khi chạy (kể cả khi test đỏ)
docker compose -f docker-compose.test.yml down -v
```

> [!TIP]
> Cờ `--abort-on-container-exit --exit-code-from qa-runner` cực kỳ quan trọng trong CI: nếu thiếu cờ này, `wallet-mock` vẫn sống mãi khiến job treo tới khi chạm `timeout-minutes`; còn nếu không truyền `--exit-code-from qa-runner`, lỗi test trong `qa-runner` có thể bị che bởi exit code khi dừng container khác.

---

[← 08 · Review Checklist](08-review-checklist.md) · [🏠 Trang chủ](../README.md) · [Xem Verification Log →](verification.md)
