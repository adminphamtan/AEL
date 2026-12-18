# AEL Research 2.5.1 — thay đổi

## Video Avatar tự động từ Word
- Giáo viên tải DOCX bài học; frontend trích xuất nội dung và gửi phần văn bản tới backend để phân tích.
- Giáo viên xem trước, chỉnh sửa kịch bản rồi bấm **Nhập bài học & tự tạo video Avatar**.
- Backend tạo job qua D-ID V2 Talks API, giữ API key trong Apps Script Script Properties và tự poll trạng thái từ frontend.
- Nhãn người nói `A:`/`B:` được loại khỏi lời đọc. Bản MVP hiện dùng một avatar và một giọng cho toàn bộ hội thoại.
- Hỗ trợ sao lưu MP4 vào thư mục Google Drive cấu hình trước; quyền chia sẻ theo `AVATAR_DRIVE_SHARE`.

## Bài tập
- Giữ nguyên bốn dạng bài tương tác 2.5.0: video comprehension, categorize, error correction, dialogue gap.

## Bảo mật và giới hạn
- API key không xuất hiện trong frontend.
- Chỉ nhận HTTPS cho endpoint/video URL.
- Ưu tiên ảnh avatar tổng hợp/được cấp phép; không dùng ảnh hoặc giọng học sinh.
- Tạo video thực tế cần tài khoản có quyền D-ID API; gói thử API không được đảm bảo cho mọi tài khoản.
- Kết quả D-ID có URL tạm thời; cần cấu hình Drive nếu muốn lưu lâu dài.
