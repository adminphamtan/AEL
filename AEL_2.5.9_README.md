# AEL Research 2.5.9 – Unified Learning Experience

## Mục tiêu
Làm mới giao diện các trang học và bài luyện tập trên nền mã nguồn AEL 2.5.8, tập trung vào trải nghiệm trong bài học thay vì chỉ thay đổi trang chủ.

## Các màn hình đã cập nhật
- `lesson.html`: trang nội dung bài học, mục tiêu, từ vựng, hội thoại, ngữ pháp, luyện nói.
- `learn.html`: luồng luyện tập dùng cho practice / read / listen / speak / place; giữ nguyên bộ render câu hỏi `Items`.
- `quiz.html`: trang đánh giá trước/sau học; giữ nguyên cách tải câu hỏi, giới hạn lượt nghe, nộp bài và tính điểm từ backend.
- `write.html`: không gian luyện viết; giữ nguyên quy tắc nhập bài, lưu bài và phản hồi AI.
- `interactive.html`: không gian sáu dạng bài tương tác; giữ nguyên các action `interactiveNext`, `interactiveAnswer`, `interactiveFinish`.
- `css/style.css`: hệ thống giao diện dùng chung, responsive, trạng thái focus và reduced-motion.

## Nguyên tắc bảo toàn
- `Code.gs` được giữ nguyên từ 2.5.8 (`VER=ael-2.5.8`); không thay đổi API/backend, dữ liệu, thuật toán A/B, logic nhóm TN1/TN2/ĐC.
- Workbook 39 sheet 2.5.8 được giữ nguyên; không cần nhập lại hoặc ghi đè Google Sheet đang vận hành.
- Không thay đổi cách chấm, đáp án, thứ tự câu hỏi, lựa chọn bài thích ứng, hay logic ghi nhận bằng chứng.
- Giao diện mới chỉ là lớp trình bày; không tự tạo thêm dữ liệu học tập hoặc can thiệp vào điều kiện thực nghiệm.

## Kiểm tra đã thực hiện
- 5 tệp JavaScript ngoài đã qua `node --check`.
- 5 script nội tuyến trong các trang học đã qua `node --check`.
- Các ID DOM được JavaScript hiện tại sử dụng đều được giữ lại; so sánh ID giữa bản gốc và bản mới không phát hiện ID bị mất.
- Đã kiểm tra ZIP frontend có thể mở và đọc.
- Chưa thực hiện browser end-to-end, triển khai Cloudflare Pages, kiểm tra Apps Script live, hoặc kiểm thử trên thiết bị thực tế.

## Triển khai an toàn
1. Sao lưu thư mục frontend 2.5.8 hiện tại.
2. Giải nén `AEL_2.5.9_Frontend.zip` và cập nhật nội dung thư mục `frontend` lên Cloudflare Pages.
3. Giữ nguyên URL Apps Script đang dùng trong `frontend/js/config.js`; không thay bằng URL mẫu.
4. Không thay `Code.gs` và không import workbook mới vào Google Sheets.
5. Kiểm tra staging bằng tài khoản thử nghiệm thuộc TN1, TN2 và ĐC trước khi phát hành.

## Trạng thái
Bản giao diện 2.5.9 đã qua kiểm tra cú pháp và cấu trúc cơ bản; đây là bản staging để thầy và nhóm nghiên cứu kiểm tra trải nghiệm. Chưa xác nhận production-ready.
