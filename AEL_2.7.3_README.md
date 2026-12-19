# AEL 2.7.3 – Real Data Security & Consent Foundation

**Trạng thái: STAGING CANDIDATE – CHƯA ĐƯỢC PHÉP THU THẬP DỮ LIỆU NGHIÊN CỨU THẬT.**

AEL 2.7.3 kế thừa AEL 2.7.1, giữ nguyên `confidence-shadow-1.0`, cấu trúc nhóm TN1/TN2/ĐC và các luồng học tập hiện có. Bản này không thay thế hệ thống AEL 2.6.0 đang vận hành.

## Thay đổi chính

1. Tách đồng ý của phụ huynh và assent của học sinh thành hai trường độc lập trong `Students`.
2. Backend chỉ cho phép đăng nhập và cấp PIN khi cả hai trường đều đã được xác minh; không suy diễn từ trường đồng thuận cũ, dữ liệu trống hoặc tham số `REQUIRE_ROSTER=0`.
3. Giáo viên ghi nhận từng loại xác nhận riêng, kèm mã tham chiếu phiếu; không nhập tên hoặc thông tin định danh vào mã tham chiếu.
4. Loại bỏ `TEACHER_KEY` khỏi vai trò khóa quản trị dự phòng. Quản trị dùng `ADMIN_KEY` riêng trong Script Properties.
5. Token giáo viên/quản trị và học sinh ở frontend được chuyển từ `localStorage` sang `sessionStorage`; thời hạn token máy chủ giảm từ 12 giờ xuống 4 giờ. Đây là giảm bề mặt lưu trữ, không loại bỏ rủi ro XSS.
6. Giữ nguyên `confidence-shadow-1.0` và cơ chế thu hồi phiên theo epoch.

## Cấu trúc Students mới

`id, cls, grp, created, pinhash, salt, consent_legacy, consent_legacy_at, status, tid, label, parent_consent, parent_consent_at, parent_form_ref, student_assent, student_assent_at, student_form_ref`

Các trường legacy ở vị trí 7–8 chỉ được giữ để tương thích/đối chiếu; chúng **không** cấp quyền truy cập. Hai xác nhận mới nằm ở cột 12 và 15 (1-based).

## Cài đặt staging

- Dùng workbook sạch AEL 2.7.3 và một Apps Script staging riêng.
- Đặt `ADMIN_KEY` mạnh, duy nhất trong Script Properties; không đặt khóa trong mã nguồn, workbook, frontend hoặc chat.
- `REQUIRE_ROSTER=0` không còn vô hiệu hóa cổng đồng thuận trong 2.7.3.
- Đặt URL `/exec` staging riêng trong `frontend/js/config.js` trước khi triển khai frontend staging.
- Không kết nối Gemini hoặc dịch vụ AI ngoài với dữ liệu học sinh trước khi hoàn tất đánh giá điều khoản, xử lý dữ liệu, lưu giữ, bảo vệ trẻ vị thành niên và phê duyệt/đồng thuận cần thiết.

## Cổng chặn trước dữ liệu thật

- Mật khẩu giáo viên hiện vẫn dùng SHA-256 + salt; đây chưa phải password-specific KDF. Cần chọn identity provider phù hợp hoặc KDF đã được thẩm định, đo tải/thời gian trên Apps Script và kiểm thử trước khi mở dữ liệu thật.
- `sessionStorage` vẫn có thể bị đọc bởi JavaScript chạy cùng origin; cần kiểm tra XSS, dependency, CSP và luồng DOM trước khi triển khai.
- Chưa chạy trên Apps Script/Google Sheets/Cloudflare thật; chưa kiểm thử đồng thời, backup/restore hoặc Playwright E2E.
- Cần kiểm tra tách quyền GV-A/GV-B, thu hồi phiên, migration, và quy trình rút lui trên staging.

**Kết luận:** 2.7.3 là nền tảng staging với kiểm tra đồng thuận kép và một số gia cố xác thực; không phải bản go-live cho dữ liệu thật.


See docs/CHANGELOG_2.7.3.md and docs/TEACHER_CONTENT_WORKFLOW_2.7.3.md for teacher content workflow and limitations.


AEL 2.7.4 staging baseline: see `AEL_2.7.4_README.md` and `docs/CHANGELOG_2.7.4.md`.
