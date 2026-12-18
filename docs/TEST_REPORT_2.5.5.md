# Báo cáo kiểm thử AEL Research 2.5.5

Ngày rà soát: 08/12/2026.

## Kiểm thử máy chủ tự động (Apps Script mock)
- `node tests/t1.cjs backend/Code.gs`: **79 đạt**.
- `node tests/ael25.cjs backend/Code.gs`: **17 đạt**.
- Tổng nền tảng: **96 kiểm thử máy chủ đạt** (79 kiểm thử nền tảng + 17 kiểm thử AEL 2.5).
- `node tests/dialogue.cjs backend/Code.gs`: **7 kiểm thử Word-to-Dialogue đạt**.
- Tổng sau bổ sung: **103 kiểm thử mock đạt** (96 kiểm thử nền tảng/AEL + 7 Word-to-Dialogue).

Phạm vi gồm đăng nhập/PIN/token, gán nhóm, xếp Level, bài kiểm tra 12 câu, Reading, chấm ở server, thích ứng TN1, lộ trình cố định TN2, giới hạn ĐC, hồ sơ kỹ năng, Speaking/Writing rubric, xuất L/S/R/W và V/G, gộp điểm nhiều giám khảo, ẩn nội dung AI trong dữ liệu xuất, nhật ký chuỗi băm, import học liệu, các dạng bài tương tác, adapter video và Canva/Drive attach, Word-to-Dialogue (xác thực giáo viên, lọc PII cơ bản, kiểm tra đầu ra AI, yêu cầu giáo viên duyệt và lưu bài học).

## Kiểm tra cú pháp
- Backend `Code.gs` đã được kiểm tra cú pháp JavaScript sau khi sao chép sang tệp `.js`.
- Các tệp JavaScript frontend và các script inline trong HTML đã được kiểm tra cú pháp.

## Chưa kiểm thử / giới hạn
- Chưa chạy browser E2E trong môi trường hiện tại (thiếu Playwright và dependency của test harness).
- Chưa triển khai và xác minh trực tiếp Apps Script/Google Sheets production.
- Chưa kiểm tra Cloudflare Pages, Gemini API, quyền chia sẻ Google Drive và tài khoản Canva/D-ID của nhà trường.
- Kiểm thử video xác nhận logic handoff/MP4/Drive bằng mock; không chứng minh Canva/D-ID tạo video thật.
- Ba đề 12 câu có cấu trúc giống nhau nhưng chưa được chuyên gia thẩm định độ tương đương, độ khó hoặc độ tin cậy.
- Rubric Speaking/Writing cần hướng dẫn giám khảo và kiểm tra độ nhất quán liên giám khảo.
- Chưa có dữ liệu học sinh thật; không kết luận hiệu quả học tập hoặc ưu thế thống kê.

## Kết luận
Bản 2.5.5 đủ điều kiện chuyển sang **staging có kiểm soát** sau khi người quản trị cấu hình Script Properties. Chỉ chuyển sang nghiên cứu thật sau khi hoàn tất kiểm thử live, phê duyệt/đồng thuận và quy trình bảo vệ dữ liệu của nhà trường.


## Bổ sung 2.5.5
- Kiểm tra UI tách tab Chấm bài viết; kiểm tra cấp/giữ ổn định `essay_id`, từ chối mã học sinh không khớp và lưu `essay_id` vào phiếu chấm.
- Các bài và điểm cũ được giữ nguyên; điểm cũ chưa có `essay_id` được hiển thị là dữ liệu lịch sử chưa liên kết với bài cụ thể.
