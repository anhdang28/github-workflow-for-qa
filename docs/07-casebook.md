# 07 · Casebook GitHub workflow cho QA

## Case A · PR check xanh nhưng regression bị skip

**Bối cảnh:** `smoke` pass, `regression` skip vì `needs`/condition sai. UI hiển thị một dấu check xanh ở summary cấp workflow. QA không kết luận full gate pass. Kiểm job graph, required check và report từng job; sửa condition hoặc required-check policy.

**Evidence:** SHA, job conclusion, skip reason, PR branch protection check. Kết quả local `npm test` không chứng minh workflow graph đúng.

## Case B · Secret staging không có trong PR từ fork

**Bối cảnh:** login test fail vì credential rỗng. Đây có thể là permission policy có chủ đích chứ không phải bug sản phẩm. Không cấp secret cho untrusted PR để “làm xanh”. Chạy mock/secretless tests, ghi integration gate blocked/skip, chạy test staging ở workflow tin cậy sau review.

## Case C · Test đỏ nhưng retry xanh

**Bối cảnh:** CI có retry, lần đầu fail, lần hai pass. Báo flaky; giữ trace của lần đầu; so environment/data/locator. Với release P0, cần quyết định theo policy đội và risk, không dựa vào final green badge đơn lẻ.

## Case D · Cache làm test pass trên runner cũ, fail runner mới

Kiểm cache key có lockfile, Node, OS/browser revision chưa. Chạy clean install, xóa cache có kiểm soát, so lockfile và binary. Cache là tối ưu hiệu suất, không phải đầu vào không thể tái tạo.

## Case E · Nightly xanh nhưng production regression vẫn xảy ra

Kiểm scope: suite có test payment callback? chạy trên environment nào? Test dùng mock? Contract có thay đổi? Tần suất schedule và deploy có lệch? Dùng case production đã ẩn danh để bổ sung regression; không coi nightly xanh là bảo đảm không lỗi.

## Case thực thi sample repo

`tests/smoke.test.mjs` kiểm tổng giỏ hợp lệ; `tests/order-total.test.mjs` kiểm boundary và SKU. PR workflow tách smoke và regression có dependency. Nightly có lịch/dispatch. Đây là minh họa lệnh/gate, không phải toàn bộ production quality system.
