# AEL 2.5.7 – Interactive Learning Experience

## Phạm vi
AEL 2.5.7 mở rộng nền tảng 2.5.6 bằng mô-đun hoạt động tương tác bổ trợ cho TN1 và TN2:
- Khảo sát tương tác (diagnostic)
- Luyện tập tương tác (practice)
- Đánh giá tiến trình tương tác (progress)

Sáu dạng hoạt động: Drag & Drop, Sentence Builder, Reading Mission, Listening Challenge, Dialogue Choice, Picture & Context.

## Thiết kế nghiên cứu
- TN1: hoạt động luyện tập được ưu tiên theo bằng chứng kỹ năng; khi dữ liệu còn ít, thuật toán ưu tiên thăm dò kỹ năng thiếu bằng chứng, không kết luận năng lực yếu.
- TN2: dùng cùng ngân hàng và dạng hoạt động, theo trình tự cố định luân phiên.
- ĐC: không sử dụng mô-đun tương tác AEL trong cấu hình thực nghiệm này.
- Khảo sát và đánh giá tiến trình là đo lường bổ trợ, không thay thế bài pre/post chính thức.
- Biểu mẫu diagnostic và progress có cùng cấu trúc sáu dạng nhưng nội dung khác nhau; chưa có bằng chứng xác nhận hai biểu mẫu tương đương.
- Thuật toán A và B của 2.5.6 không bị thay đổi. B tiếp tục ở shadow mode. Bộ Interactive Adaptive Engine là cơ chế riêng cho hoạt động tương tác, không thay thế thuật toán A/B.

## Triển khai
1. Sao lưu Google Sheet đang dùng và Apps Script hiện tại.
2. Cập nhật nội dung `Code.gs_2.5.7` vào Apps Script gắn với Google Sheet hiện tại.
3. Giữ nguyên Script Properties hiện có (`TEACHER_KEY`, `SECRET`, Gemini keys và cấu hình khác).
4. Deploy Apps Script thành phiên bản mới, kiểm tra quyền truy cập như cấu hình hiện tại.
5. Đưa toàn bộ nội dung trong `frontend/` lên thư mục website Cloudflare Pages hiện tại; giữ URL API trong `frontend/js/config.js`.
6. Mở website, đăng nhập tài khoản TN1/TN2 đã hoàn thành bài xếp Level, kiểm tra ba chế độ tương tác.
7. Kiểm tra năm sheet mới được tự tạo trong Google Sheets.

**Không thay thế Google Sheet đang vận hành bằng workbook mẫu.** Workbook `AEL2026_Sheet_2.5.7.xlsx` là mẫu cấu trúc và tài liệu đối chiếu, không chứa dữ liệu học sinh thực tế.

## Nội dung mẫu
Nếu `InteractiveItems` chưa có bản ghi, backend tự thêm 24 hoạt động mẫu. Đây là dữ liệu minh họa kỹ thuật, cần giáo viên rà soát, biên tập và phê duyệt trước khi dùng với học sinh hoặc trong thực nghiệm chính thức.

## Giới hạn và trạng thái kiểm thử
- Listening Challenge dùng SpeechSynthesis của trình duyệt để đọc nội dung nghe; chưa phải file audio chuẩn phòng thu.
- Picture & Context hiện dùng biểu tượng/emoji và mô tả ngữ cảnh; chưa phải kho ảnh học liệu.
- Bài tập tương tác hiện chấm tự động theo đáp án cấu trúc. Không dùng kết quả này làm điểm chính thức Speaking/Writing.
- Chưa kiểm thử live trên Apps Script, Google Sheets, Cloudflare Pages hoặc nhiều trình duyệt. Cần hoàn thành kiểm thử staging trước khi triển khai chính thức.
