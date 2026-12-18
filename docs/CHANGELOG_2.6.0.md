# AEL 2.6.0 – Dữ liệu thật (17/12/2026)

## Backend (Code.gs, VER ael-2.6.0)
- **Danh sách nghiên cứu**: mặc định mã lạ không tự đăng ký; chặn tranh PIN lần đầu. `REQUIRE_ROSTER=0` chỉ để thử.
- **Đồng thuận**: cột `consent`, `consent_at`, `status` trong `Students`; handler `consent` (ghi/thu hồi, ghi vào `Notes`); kiểm tra ở cả đăng nhập và mọi lệnh của học sinh.
- **Cấp PIN**: `issuepin` tạo PIN 6 số ngẫu nhiên, lưu băm, hiện một lần.
- **Rút lui**: `withdraw` (bắt buộc lý do) giữ hoặc xóa dữ liệu mọi bảng của học sinh.
- **Chất lượng dữ liệu**: `dataquality` (số liệu theo nhóm, số cặp Trước–Sau, cảnh báo).
- **Phân tích**: `analysis` (t cặp, Welch, g Hedges, ANCOVA, ICC theo lớp); kiểm chứng với scipy.
- Mã `TEST-…` được xử lý như `DEMO-…`; xuất `AEL_*` và dashboard loại DEMO/TEST, rút lui, chưa đồng thuận.
- `backupNow()` và `installBackupTrigger()` sao lưu bảng tính hằng ngày.
- `addstu` nhận cột thứ 4 (Y = đã có đồng thuận).

## Frontend
- `teacher.html`: thẻ **Dữ liệu thật** (danh sách, đồng thuận, cấp PIN và in thẻ, rút lui, chất lượng dữ liệu, phân tích, tải CSV); nhãn "dữ liệu DEMO" ẩn mặc định (hiện khi thêm `?demo=1`).
- `login.html`: PIN do giáo viên cấp, bỏ cơ chế tự đặt PIN.

## Không đổi
Thuật toán thích ứng, chấm điểm, giao diện học sinh, hội thoại video, bài tương tác, Giáo viên AI, nhật ký nghiên cứu.

## Cách nâng cấp
Xem `docs/GO_LIVE_REAL_DATA_2.6.md`. Học sinh thử của 2.5.x sẽ bị chặn đăng nhập cho đến khi được đưa vào danh sách và có đồng thuận.
