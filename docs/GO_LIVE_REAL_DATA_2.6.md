> **Lưu ý (2.7.0):** tài liệu này là của bản 2.6.0. Bản 2.7.0 đã bỏ seedDemo/clearDemo; dùng docs/GO_LIVE_2.7.md.

# AEL 2.6.0 – Chuyển sang dữ liệu thật (hướng dẫn thao tác)

## 0. Trước khi làm
1. Sao lưu Google Sheet (File → Tạo bản sao) và chép mã Apps Script cũ ra file.
2. Dán `backend/Code.gs` mới vào Apps Script, **Lưu**, Triển khai → **Quản lý bản triển khai → Chỉnh sửa → Phiên bản mới**. Giữ nguyên URL `/exec` trong `frontend/js/config.js`.
3. Chạy hàm `installBackupTrigger()` một lần trong trình soạn thảo (cấp quyền Drive) để sao lưu bảng tính hằng ngày lúc 2 giờ sáng. Chạy `backupNow()` ngay trước đợt Pre-test.
4. Cập nhật thư mục `frontend` lên GitHub/Cloudflare Pages.

## 1. Làm sạch dữ liệu thử
- Chạy `clearDemo()` trong Apps Script: xóa mọi dòng của mã bắt đầu bằng `DEMO` hoặc `TEST`.
- Các tài khoản thử của giai đoạn 2.5.x (mã khác) vẫn nằm trong bảng `Students`: xóa tay các dòng đó và các dòng cùng mã ở `Events`, `Items`, `Recs`… hoặc đổi tên mã thành `TEST-…` rồi chạy `clearDemo()`.
- Bảng `Students` sẽ tự thêm 3 cột `consent`, `consent_at`, `status` ở lần mở đầu tiên.
- Thẻ **Dữ liệu thật → Chất lượng dữ liệu** phải không còn dòng "Còn … tài khoản DEMO/TEST".

## 2. Chế độ nghiên cứu thật (mặc định)
Property `REQUIRE_ROSTER` không đặt hoặc khác `0` nghĩa là:
- Mã lạ không tự đăng ký được.
- Học sinh phải có trong danh sách, có đồng thuận (Y), có PIN do giáo viên cấp.
- Đồng thuận bị thu hồi hoặc học sinh rút lui thì mọi phiên đang mở bị chặn ngay.
Đặt `REQUIRE_ROSTER=0` **chỉ** để thử trên bản staging.

## 3. Quy trình mỗi lớp (thẻ Dữ liệu thật trên trang giáo viên)
1. **Thu phiếu đồng ý trên giấy** (phụ huynh và học sinh), lưu ở nhà trường. Chỉ khi có phiếu mới nhập "Y".
2. Gán mã nghiên cứu (ví dụ `RC-2026-001`), không dùng họ tên. Bảng đối chiếu mã ↔ họ tên giữ ngoài hệ thống, trong tủ khóa hoặc tệp riêng của giáo viên.
3. Nhập danh sách: `mã,lớp,nhóm,Y` mỗi dòng. Nhóm gán **theo lớp** (cả lớp cùng nhóm) và nên chốt trước khi thu dữ liệu.
4. **Cấp PIN**, in thẻ, phát riêng từng em. PIN chỉ hiện một lần; mất PIN thì cấp lại (tích "đặt lại cả khi đã có PIN").
5. Cho học sinh đăng nhập, làm Pre-test (nhóm nào cũng làm trong cùng một khung thời gian).

## 4. Trong quá trình thu dữ liệu
- **Chất lượng dữ liệu**: xem hằng tuần số học sinh đã làm Pre, số cặp Trước–Sau, bài viết chưa chấm, lượt chấm nói chỉ có 1 giám khảo.
- Chấm Nói/Viết bằng rubric; mỗi lượt nên có 2 giám khảo độc lập.
- Học sinh rút lui: thẻ 3. Chọn **không xóa** (giữ dữ liệu, loại khỏi phân tích) hoặc **xóa** (gỡ toàn bộ dòng; hãy `backupNow()` trước).

## 5. Phân tích
- Thẻ 5 chạy: t cặp theo nhóm (KTC 95%, dz), so sánh điểm thay đổi giữa các nhóm (Welch, g Hedges) và ANCOVA hiệu chỉnh điểm Trước. Có thể tải CSV.
- **Lưu ý khoa học**: nhóm gán theo lớp nên học sinh trong cùng lớp không độc lập. Xem ICC và hệ số thiết kế; nếu mỗi nhóm chỉ có 1–2 lớp thì chỉ trình bày như kết quả thăm dò, không kết luận "hiệu quả hơn".
- Các p chưa hiệu chỉnh nhiều so sánh (7 miền × 3 cặp).

## 6. Đưa vào hồ sơ cấp tỉnh
- Phụ lục V: ghi nhật ký những việc thực hiện sau 30/9/2026; người hướng dẫn xác nhận mỗi tháng.
- Phụ lục VI: cập nhật công cụ AI đã dùng và nhật ký câu lệnh.
- Kèm: phiếu đồng ý, ý kiến chuyên gia (nếu có), báo cáo kiểm thử, bảng `AEL_*` xuất từ dữ liệu thật.
- Mô tả trung thực giai đoạn: nếu chỉ có Pre-test và vài tuần học thì gọi là **thí điểm/khả thi**, không công bố hiệu quả.
