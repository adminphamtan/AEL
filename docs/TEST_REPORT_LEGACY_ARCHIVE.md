<!-- Báo cáo lịch sử; không dùng làm kết quả kiểm thử 2.5.6. -->
# Báo cáo kiểm thử AEL Research 2.5.5

## Kiểm thử tự động (Apps Script mock)
- `node tests/t1.cjs backend/Code.gs`: **79 đạt**.
- `node tests/ael25.cjs backend/Code.gs`: **17 đạt**.
- `node tests/dialogue.cjs backend/Code.gs`: **7 đạt**.
- Tổng: **103 kiểm thử mock đạt**.

Phạm vi gồm đăng nhập/PIN/token, gán nhóm, xếp Level, bài kiểm tra, Reading, chấm ở server, thích ứng TN1, lộ trình cố định TN2, giới hạn ĐC, hồ sơ kỹ năng, Speaking/Writing rubric, xuất L/S/R/W và V/G, gộp điểm nhiều giám khảo, ẩn nội dung AI trong dữ liệu xuất, nhật ký, import học liệu, Word-to-Dialogue, adapter video và Canva/Drive attach. Bổ sung 2.5.5 kiểm tra tab Chấm bài viết, cấp và giữ ổn định `essay_id`, từ chối mã học sinh không khớp, lưu liên kết bài viết vào phiếu chấm.

## Kiểm tra cú pháp và workbook
- Backend `Code.gs` đã được kiểm tra cú pháp JavaScript.
- Script inline trong `teacher.html` đã được kiểm tra cú pháp.
- Workbook mở được; tiêu đề `essay_id` có trong hai sheet `Writing` và `WritingScores`.

## Chưa kiểm thử / giới hạn
- Chưa chạy browser E2E.
- Chưa triển khai và xác minh trực tiếp Apps Script/Google Sheets production.
- Chưa kiểm tra Cloudflare Pages, Gemini API, quyền chia sẻ Google Drive và tài khoản Canva/D-ID của nhà trường.
- Kiểm thử video xác nhận logic handoff/MP4/Drive bằng mock; không chứng minh Canva/D-ID tạo video thật.
- Chưa có dữ liệu học sinh thật; không kết luận hiệu quả học tập hoặc ưu thế thống kê.

## Kết luận
Bản 2.5.5 đã qua kiểm thử mock và kiểm tra cú pháp. Chỉ triển khai staging có kiểm soát; cần kiểm thử live toàn bộ luồng trước khi sử dụng với học sinh hoặc đưa dữ liệu vào nghiên cứu.
