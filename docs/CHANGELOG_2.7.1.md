# AEL 2.7.1 – Security & Stability Patch

## Đã thay đổi
- Token giáo viên/quản trị chứa session epoch có chữ ký HMAC.
- Backend kiểm tra epoch và trạng thái tài khoản ở mỗi yêu cầu xác thực.
- `t_logout` tăng epoch phía máy chủ, thu hồi phiên.
- `t_passwd`, `t_reset`, `t_status` tăng epoch, thu hồi toàn bộ phiên hiện hành của tài khoản bị tác động.
- `Teachers` mở rộng thêm cột `session_epoch`; tài khoản cũ mặc định epoch 1.
- Giao diện staff xác thực phiên khi khởi tạo và đăng xuất qua backend.
- Mật khẩu đặt lại tăng lên 12 ký tự ngẫu nhiên.

## Không thay đổi
- Thuật toán `confidence-shadow-1.0`; các nhóm TN1/TN2/DC.
- Luồng đăng nhập học sinh, mã học sinh, PIN, dữ liệu Students/Events.
- API và các chức năng học tập khác.

## Kiểm thử
- Backend syntax check: đạt.
- Frontend JavaScript syntax check: đạt.
- Bộ kiểm thử đa giáo viên `ael27.cjs`: 38 đạt sau cập nhật kỳ vọng thu hồi phiên.
- E2E Playwright: chưa chạy do môi trường không có package `playwright`.
- Kiểm thử runtime Google Apps Script/Sheets: chưa thực hiện.

## Rủi ro còn mở
SHA-256 + salt vẫn chưa phải password KDF chuyên dụng; token vẫn ở localStorage; admin fallback key vẫn còn; consent parent/student chưa tách độc lập. Vì vậy đây là candidate staging, chưa được phép triển khai production.
