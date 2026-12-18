# AEL Research 2.5.4

## Bổ sung Word-to-Dialogue
- Thêm API giáo viên `dialogue_generate` và `dialogue_save`.
- Đọc văn bản Word/PDF/TXT ở trình duyệt, gửi phần văn bản đã lọc email/số điện thoại/URL đến Gemini.
- Tạo 8–14 lượt lời A/B theo Level 0–3; kiểm tra định dạng ở máy chủ.
- Thêm bước giáo viên biên tập và xác nhận duyệt bắt buộc trước khi lưu thành bài học.
- Gắn metadata `aiGenerated`, `teacherApproved`, `sourceType`; không lưu toàn văn nguồn hoặc prompt.
- Không thay đổi schema workbook; tái sử dụng `Lessons` và `Batches`.

## Kiểm thử
- 78 kiểm thử nền tảng + 17 kiểm thử AEL 2.5 + 7 kiểm thử Word-to-Dialogue = 102 kiểm thử mock đạt.
- Chưa kiểm thử production với Gemini, Apps Script, Google Sheets hoặc trình duyệt thực.
