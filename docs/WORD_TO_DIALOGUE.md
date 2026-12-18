# Word-to-Dialogue – Tạo hội thoại từ tài liệu (AEL Research 2.5.4)

## Chức năng
Giáo viên tải tệp `.docx`, `.pdf` có lớp văn bản hoặc `.txt` trong mục **Học liệu**. Trình duyệt trích xuất văn bản; giáo viên chọn nút **Tạo hội thoại AI từ tài liệu này**. Gemini tạo bản nháp hội thoại hai vai A/B theo Level 0–3. Giáo viên có thể sửa trực tiếp, xác nhận đã rà soát rồi lưu thành một bài học trong kho AEL.

## Quy trình sử dụng
1. Cấu hình `GEMINI_KEY` trong Apps Script → Project Settings → Script properties. `MODEL` tùy chọn, mặc định `gemini-2.0-flash`.
2. Đăng nhập khu vực giáo viên, mở tab **Học liệu**. Chọn loại tệp và tải Word/PDF/TXT, nhấn **Đọc và xem trước**.
3. Khi văn bản được trích xuất thành công (tối thiểu 80 ký tự), nhấn **Tạo hội thoại AI từ tài liệu này**.
4. Chọn tiêu đề và Level 0–3, tạo hội thoại. AI trả về 8–14 lượt lời A/B.
5. Đọc lại từng lượt, chỉnh sửa nội dung, độ chính xác, từ vựng và độ phù hợp với học sinh. Đánh dấu ô xác nhận duyệt rồi nhấn **Duyệt và lưu thành bài học**.
6. Hệ thống tạo mã bộ bài và lưu nội dung hội thoại vào `Lessons`; bộ bài được bật để học sinh đủ Level có thể truy cập. Giáo viên có thể dùng cùng kịch bản cho quy trình Canva + D-ID.

## Điều kiện và giới hạn
- Hỗ trợ `.docx`, `.pdf` có văn bản và `.txt`; PDF ảnh quét không OCR, cần chuyển thành PDF có chữ hoặc Word trước.
- Tệp tối đa 5 MB; phần văn bản gửi đến mô hình được giới hạn 12.000 ký tự.
- Cần kết nối Internet và `GEMINI_KEY`. Nếu chưa cấu hình khóa, chức năng tạo AI sẽ báo lỗi; các tính năng nhập học liệu định dạng cũ vẫn hoạt động.
- AI chỉ tạo bản nháp. Chỉ lưu vào kho sau khi giáo viên chủ động xác nhận đã rà soát. Không dùng nội dung AI làm đáp án/đánh giá nghiên cứu nếu chưa thẩm định.
- Bộ lọc tự động loại email, số điện thoại và URL phổ biến; không thể bảo đảm phát hiện mọi thông tin định danh. **Không tải tài liệu có họ tên đầy đủ, địa chỉ, mã định danh, dữ liệu nhạy cảm hoặc tài liệu nội bộ chưa được phép chia sẻ lên AI.** Dùng tài liệu đã ẩn danh.
- Nội dung lưu trong `Lessons` có cờ `aiGenerated: true`, `teacherApproved: true` và `sourceType: teacher_uploaded_document`. Không lưu toàn văn tài liệu nguồn hoặc prompt vào nhật ký AI.
- Giáo viên chịu trách nhiệm kiểm tra tính chính xác, bản quyền, mức độ phù hợp và quyền sử dụng học liệu.

## Kiểm thử
Chạy `node tests/dialogue.cjs backend/Code.gs`. Bộ kiểm thử xác nhận mã giáo viên, độ dài tài liệu, Level, lọc email/số điện thoại trước khi gửi Gemini, kiểm tra định dạng đầu ra, yêu cầu duyệt và lưu bài học. Đây là kiểm thử mô phỏng; vẫn cần kiểm thử live với Gemini và Google Sheets trước khi triển khai cho học sinh.
