# AEL 2.7.4 – Unified Teacher Workspace (Staging Candidate)

## Mục tiêu phiên bản
Kế thừa AEL 2.7.3, chuẩn hóa nền tảng cho một không gian làm việc giáo viên thống nhất, giữ nguyên phân quyền chuyên môn và kỹ thuật đã thống nhất.

## Kế thừa đã có trong gói
- Giáo viên quản lý lớp được phân công, theo dõi lớp và tài khoản cá nhân.
- Khu vực Học liệu cho phép chọn lớp, loại học liệu, nhập TXT/MD hoặc dán nội dung, kiểm tra cú pháp và lưu bản nháp.
- Giáo viên gửi học liệu được tự thẩm định; quản trị viên không thay thế vai trò duyệt chuyên môn.
- Giữ nguyên `confidence-shadow-1.0`, nhóm TN1/TN2/ĐC và luồng học tập hiện hữu.

## Giới hạn bắt buộc phải hiểu
**Gói 2.7.4 này là nền tảng staging kế thừa, chưa phải bản hoàn tất toàn bộ Unified Teacher Workspace.** Học liệu đã tự duyệt chưa được phát hành vào giao diện học sinh. Không dùng `doParse(..., true)` hoặc kho Batches toàn cục để phát hành học liệu giáo viên vì có nguy cơ làm lẫn nội dung giữa lớp/nhóm nghiên cứu.

- Tải TXT/MD ở mục Học liệu; DOCX/PDF chưa được tích hợp vào luồng này. Trang công cụ cũ có bộ đọc riêng nhưng không được coi là quy trình phát hành theo lớp.
- Chưa có lịch sử phiên bản/khôi phục đầy đủ cho học liệu.
- Chưa có kiểm thử Apps Script/Sheets/Cloudflare thực tế, kiểm thử tải đồng thời hoặc E2E trình duyệt.

## Phần tiếp theo trước khi gọi là hoàn thiện
1. Thiết kế kho học liệu phát hành theo lớp và API chỉ đọc theo lớp của học sinh.
2. Ràng buộc nghiên cứu: nội dung can thiệp phải theo phiên bản/đề cương được duyệt; không tự ý thay đổi TN1/TN2/ĐC.
3. Tích hợp DOCX/PDF có văn bản; PDF ảnh quét cần OCR riêng và thông báo giới hạn.
4. Bổ sung version history, thu hồi, nhật ký và kiểm thử truy cập chéo lớp/nhóm.
5. Kiểm thử trên staging tách biệt trước mọi quyết định triển khai.

## Cài đặt
- Chỉ triển khai trên Google Sheet/Apps Script staging riêng và Cloudflare Pages staging riêng.
- Không ghi đè AEL 2.6.0 đang vận hành.
- `ADMIN_KEY` chỉ lưu trong Apps Script Script Properties; không gửi qua chat hoặc commit.
- Không đưa dữ liệu nhận dạng học sinh vào gói kiểm thử.

## An toàn dữ liệu
Các cổng chặn bảo mật còn tồn tại từ 2.7.3: mật khẩu giáo viên dùng SHA-256 + salt (chưa phải password-specific KDF), token staff ở sessionStorage cần đánh giá XSS, và chưa có kiểm thử triển khai thật. Chưa kết nối dịch vụ AI ngoài với dữ liệu học sinh nếu chưa hoàn tất đánh giá điều khoản, bảo vệ trẻ vị thành niên, phê duyệt và đồng thuận phù hợp.
