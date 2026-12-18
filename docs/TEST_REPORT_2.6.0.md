# Báo cáo kiểm thử AEL 2.6.0 (17/12/2026)

Môi trường: mô phỏng Apps Script bằng Node (tests/gas-mock.cjs) và trình duyệt Chromium tự động. **Chưa kiểm thử trên Apps Script, Google Sheets và Cloudflare thật.**

- tests/t1.cjs: ✓ dòng đạt = 79, ✗ = 0. Kết quả cuối: 79 đạt tổng cộng
- tests/ael25.cjs: ✓ dòng đạt = 17, ✗ = 0. Kết quả cuối: 17 AEL 2.5 tests passed
- tests/ael258.cjs: ✓ dòng đạt = 0, ✗ = 0. Kết quả cuối: AEL 2.5.8 tests passed: onboarding, individual growth, group summaries, export.
- tests/dialogue.cjs: ✓ dòng đạt = 7, ✗ = 0. Kết quả cuối: 7 Word-to-Dialogue tests passed
- tests/interactive.cjs: ✓ dòng đạt = 0, ✗ = 0. Kết quả cuối: AEL 2.5.8 Interactive mock tests passed: diagnostic, server-side key protection, retry, evidence, TN1 adaptive, TN2 fixe
- tests/ael26.cjs: ✓ dòng đạt = 22, ✗ = 0. Kết quả cuối: 22 đạt (AEL 2.6.0 dữ liệu thật)
- tests/e4.cjs (Chromium, giao diện dữ liệu thật): 11 kiểm tra đạt, không lỗi console.

## Nội dung kiểm thử mới (ael26.cjs, e4.cjs)
Roster bật mặc định; mã lạ không tự đăng ký; không tranh PIN; cấp PIN một lần; đồng thuận và thu hồi có hiệu lực ngay với token đang dùng; rút lui (giữ hoặc xóa dữ liệu); xuất AEL_* loại DEMO/TEST, rút lui, chưa đồng thuận; báo cáo chất lượng dữ liệu; phân tích Trước→Sau.

## Đối chiếu thống kê
Kiểm định t cặp, Welch, hệ số g Hedges, t tới hạn của khoảng tin cậy và hiệu chỉnh ANCOVA (điểm Sau ~ điểm Trước + nhóm) được so với scipy 1.18 và bình phương tối thiểu bằng numpy trên bộ 36 học sinh mô phỏng (tests/data/ref26*.json), sai khác < 0,2%.

## Giới hạn
- Bộ e2e2.cjs và e3.cjs của 2.5.x cần thư mục tests/site (không có trong gói), chưa chạy lại.
- Chưa kiểm thử tải 135 học sinh đồng thời; Apps Script giới hạn khoảng 30 yêu cầu song song và dùng khóa 10 giây cho đăng nhập.
- Phân tích thống kê là công cụ mô tả/kiểm định ban đầu, chưa có mô hình đa tầng; dữ liệu mô phỏng chỉ để kiểm thử mã, không phải dữ liệu nghiên cứu.
