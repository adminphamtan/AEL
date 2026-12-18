# AEL Research 2.7.1 – Security & Stability Patch

Bản vá gia tăng trên nền AEL 2.7.0. Không thay đổi thiết kế nghiên cứu, thuật toán thích ứng, nội dung học liệu hoặc cấu trúc dữ liệu Students/Events.

## Thay đổi trong 2.7.1
- Bổ sung cột `session_epoch` vào sheet `Teachers` (tự mở rộng header khi chạy).
- Token giáo viên/quản trị gắn epoch; backend kiểm tra epoch ở mỗi yêu cầu.
- Đăng xuất qua action `t_logout` để thu hồi phiên ở máy chủ.
- Đổi mật khẩu, đặt lại mật khẩu và khóa/mở tài khoản làm tăng epoch, vô hiệu hóa token cũ.
- Mật khẩu đặt lại tự động được tạo dài 12 ký tự; chỉ trả về một lần.
- Trang `staff.html` kiểm tra phiên với `t_whoami` khi tải và gọi `t_logout` khi đăng xuất.

## Giới hạn còn tồn tại – KHÔNG triển khai production chỉ dựa trên bản này
1. Hash mật khẩu hiện tại vẫn là SHA-256 + salt, chưa phải password KDF chuyên dụng (Argon2id/scrypt/PBKDF2 được cấu hình đúng). Đây là blocker bảo mật; cần chọn nhà cung cấp xác thực hoặc thiết kế KDF đã được thẩm định và đo hiệu năng Apps Script trước khi dùng tài khoản thật.
2. Admin key dự phòng vẫn cho phép `TEACHER_KEY` nếu `ADMIN_KEY` chưa cấu hình. Cần đặt `ADMIN_KEY` riêng và lập kế hoạch tắt khóa cũ.
3. Bằng chứng đồng thuận phụ huynh và sự đồng thuận của học sinh chưa được tách thành hai trường dữ liệu độc lập trong bản vá này.
4. Token vẫn được lưu trong `localStorage`; cần rà soát XSS và phương án phiên an toàn hơn.
5. Chưa chạy kiểm thử giao diện Playwright trong môi trường đóng gói này; chưa kiểm thử trực tiếp Google Apps Script/Sheets/Cloudflare hoặc tải đồng thời.

## Cài đặt an toàn trên staging
1. Sao chép Google Sheet và Apps Script staging; không dùng workbook production.
2. Sao lưu sheet `Teachers`; thêm cột `session_epoch` (cột K) nếu chưa có, đặt giá trị `1` cho các tài khoản hiện hữu.
3. Cập nhật backend `Code.gs` và frontend `staff.html` cùng phiên bản.
4. Đặt `ADMIN_KEY` riêng trong Script Properties; không gửi khóa qua chat hoặc ghi vào mã nguồn.
5. Đăng nhập thử, tạo tài khoản thử, xác minh đổi mật khẩu/đặt lại mật khẩu/khóa tài khoản/đăng xuất đều làm token cũ mất hiệu lực.
6. Nếu có lỗi, quay lại bản 2.7.0 staging và khôi phục sheet `Teachers` từ bản sao. Không áp dụng ngược sheet production.

**Trạng thái:** bản vá thử nghiệm (candidate), không phải bản production-ready.
