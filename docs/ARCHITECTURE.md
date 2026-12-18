# Kiến trúc
Trình duyệt (HTML/JS) ⇄ POST text/plain ⇄ Apps Script Web App ⇄ Google Sheets (+ Gemini cho AI Coach, phản hồi bài viết).
- Chấm điểm, xếp Level, thích ứng và đề xuất đều ở máy chủ; trình duyệt không nhận đáp án trước khi nộp.
- Đăng nhập: mã + PIN (SHA-256 có muối), token HMAC 12 giờ, khoá sau 5 lần sai PIN.
- Giáo viên: TEACHER_KEY trong Script properties (không nằm trong mã nguồn).
- Thích ứng TN1: ≥80% ba buổi liên tiếp → lên; <50% một lần → củng cố; hai lần → xuống. TN2: Level = floor(buổi/2). ĐC: chỉ xếp Level và kiểm tra.
- Đề xuất (chỉ TN1): Score = wG·G + wR·R + wP·P + wE·E, mặc định 0,5/0,2/0,1/0,2; là mô hình ứng viên chưa hiệu chỉnh; giáo viên ghim được; mọi đề xuất ghi vào sheet Recs.
- Nói/Nghe dùng Web Speech API của trình duyệt (dịch vụ của hãng trình duyệt xử lý giọng nói, không lưu âm thanh). Cần nêu trong phiếu đồng thuận.


## Ghi chú phiên bản 2.5.6
Backend khai báo `VER = ael-2.5.6`; A vẫn là thuật toán vận hành, B chạy shadow và ghi đối chiếu vào `RecCompare`.
