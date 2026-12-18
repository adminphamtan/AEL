# Triển khai AEL 2.7.0 (dữ liệu thật, không demo)

1. **Sao lưu** Google Sheet hiện tại (Tệp → Tạo bản sao). Chạy `backupNow()` và `installBackupTrigger()`.
2. Dán `backend/Code.gs` mới vào Apps Script. **Script properties**: đặt `ADMIN_KEY` (chuỗi dài, chỉ quản trị biết); giữ `GEMINI_KEY`, `DIARY_KEY`; để `REQUIRE_ROSTER` trống hoặc 1. Không đặt `REQUIRE_ROSTER=0` khi thu dữ liệu thật.
3. Deploy phiên bản mới của Web app (Anyone). Cập nhật `frontend/js/config.js` nếu URL đổi; đẩy `frontend/` lên Cloudflare Pages.
4. Mở `staff.html`, đăng nhập `ADMIN` + `ADMIN_KEY`. Tạo giáo viên (GV001…), gửi mật khẩu riêng; yêu cầu mỗi giáo viên đổi mật khẩu.
5. **Dữ liệu cũ**: các lớp tạo từ bản trước hiện ở thẻ Lớp với nhãn "lớp cũ"; bấm "Gán giáo viên". Xóa các dòng `DEMO-*` và `TEST-*` trong Students và các bảng liên quan nếu còn (bản 2.7 không còn tạo dữ liệu demo).
6. Giáo viên: tạo lớp, tạo mã học sinh, nhận phiếu đồng ý, đánh dấu đồng thuận, cấp PIN, in thẻ phát riêng từng em.
7. Học sinh vào `login.html` bằng mã + PIN. Quản trị mở các đợt kiểm tra ở `teacher.html` theo lịch nghiên cứu.
8. Trước khi thu dữ liệu thật: đủ ý kiến chuyên gia, phê duyệt rủi ro, phiếu đồng ý (xem DE_XUAT_NANG_CAP_CAP_TINH_2.7.0.md).

**Chưa kiểm thử trên Apps Script, Google Sheets và Cloudflare thật.** Hãy chạy thử bằng 2 giáo viên và 2 học sinh trước khi phát cho lớp. Apps Script giới hạn khoảng 30 yêu cầu song song; chia ca đăng nhập nếu cả khối vào cùng lúc.
