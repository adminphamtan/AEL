# Báo cáo kiểm thử AEL 2.7.0 (18/12/2026)

Môi trường: mô phỏng Apps Script bằng Node (tests/gas-mock.cjs) và Chromium tự động. **Chưa kiểm thử trên Apps Script, Google Sheets và Cloudflare thật.**

- tests/t1.cjs: ✓ dòng đạt = 79, ✗ = 0. 79 đạt tổng cộng
- tests/ael25.cjs: ✓ dòng đạt = 17, ✗ = 0. 17 AEL 2.5 tests passed
- tests/ael258.cjs: ✓ dòng đạt = 0, ✗ = 0. AEL 2.5.8 tests passed: onboarding, individual growth, group summaries, export.
- tests/dialogue.cjs: ✓ dòng đạt = 7, ✗ = 0. 7 Word-to-Dialogue tests passed
- tests/interactive.cjs: ✓ dòng đạt = 0, ✗ = 0. AEL 2.5.8 Interactive mock tests passed: diagnostic, server-side key protection, retry, evidence, TN1 adaptive
- tests/ael26.cjs: ✓ dòng đạt = 22, ✗ = 0. 22 đạt (AEL 2.6.0 dữ liệu thật)
- tests/ael27.cjs: ✓ dòng đạt = 37, ✗ = 0. 37 đạt (AEL 2.7.0 đa giáo viên)
- tests/e4.cjs: ✓ dòng đạt = 11, ✗ = 0. 11 kiểm tra giao diện
- tests/e5.cjs: ✓ dòng đạt = 12, ✗ = 0. 12 kiểm tra giao diện đạt (AEL 2.7.0)

## Nội dung kiểm thử mới
ael27: tạo/khóa/đặt lại tài khoản giáo viên, khóa tạm khi sai mật khẩu, token học sinh và giáo viên tách biệt, tạo lớp và cân bằng nhóm, tạo mã học sinh, giới hạn 80 mỗi lớp, đồng thuận và PIN theo giáo viên, chặn truy cập chéo giữa giáo viên, bảng theo dõi lớp, dòng thời gian, xuất CSV, lớp cũ, đổi nhóm, rút lui, không còn dữ liệu demo. e5: quy trình trên giao diện từ quản trị đến học sinh vào học.

## Giới hạn
- Chưa thử tải 135 học sinh đồng thời; Apps Script giới hạn ~30 yêu cầu song song.
- Bộ e2e2.cjs và e3.cjs của 2.5.x cần thư mục tests/site, chưa chạy lại.
- Mật khẩu giáo viên sinh ngẫu nhiên từ UUID của Apps Script; chưa đánh giá bảo mật độc lập.
