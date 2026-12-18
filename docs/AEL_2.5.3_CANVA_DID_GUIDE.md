# AEL Research 2.5.3 – Canva + D-ID (không cần API)

## Mục tiêu

Dành cho trường/lớp thử nghiệm không có chuyên gia kỹ thuật và muốn giảm chi phí tích hợp. AEL xử lý Word, kịch bản và gắn video vào bài học; giáo viên thao tác tạo avatar trên giao diện Canva bằng ứng dụng D-ID.

**Đây là luồng bán tự động, không phải API tự động hoàn toàn.** Canva/D-ID là dịch vụ bên ngoài; AEL không thể điều khiển thao tác tạo video bên trong Canva hoặc cam kết số lượt tạo miễn phí.

## Luồng giáo viên

1. Mở Dashboard giáo viên → tab Học liệu.
2. Chọn loại tệp **Bài học**, tải file Word `.docx` theo mẫu AEL, bấm **Đọc và xem trước**.
3. Kiểm tra phần hội thoại được trích xuất trong mục **Word → Canva + D-ID Avatar**. Sửa câu chữ nếu cần.
4. Bấm **Nhập bài học & chuẩn bị video Canva**. AEL nhập bài học và tự điền mã bộ bài.
5. Bấm **Sao chép kịch bản** hoặc **Tải kịch bản .txt**.
6. Trên máy tính, mở ứng dụng [D-ID AI Avatars trong Canva](https://www.canva.com/apps/AAFapKzFFus/d-id-ai-avatars). Đăng nhập Canva và tài khoản D-ID theo yêu cầu của ứng dụng.
7. Chọn avatar, ngôn ngữ, giọng đọc; dán lời thoại và tạo video. Nếu hội thoại có nhiều nhân vật nhưng app chỉ tạo một người dẫn mỗi lần, tạo các lượt/nhân vật thành cảnh hoặc video riêng, rồi ghép trong Canva.
8. Trong Canva, tải thiết kế dạng **MP4 Video**. Với Canva Free, giữ chất lượng mặc định nếu tùy chọn độ phân giải cao hơn dẫn tới yêu cầu nâng cấp.
9. Tải MP4 lên Google Drive. Sao chép liên kết dạng `https://drive.google.com/file/d/FILE_ID/view`.
10. Quay lại AEL, dán liên kết, kiểm tra mã bộ bài, bấm **Gắn video vào bài học**.
11. Kiểm tra video ở trang học sinh bằng tài khoản thử nghiệm trước khi mở bài cho cả lớp.

## Điều kiện và chi phí cần hiểu rõ

- Trang ứng dụng Canva ghi D-ID AI Avatars có thể dùng với mọi gói Canva; tuy nhiên Canva Help Center nói người dùng phải đăng nhập tài khoản D-ID. Vì vậy **không được hiểu “ứng dụng miễn phí” là mọi lượt tạo Avatar miễn phí hoặc không giới hạn**.
- Canva xác nhận app hiện không khả dụng trên thiết bị di động; hãy dùng máy tính.
- Các ứng dụng bên thứ ba trong Canva Marketplace có thể có hạn mức/gói riêng, không nằm trong AI allowance của Canva.
- Canva Free có thể tải MP4 ở chất lượng mặc định; thay đổi chất lượng/độ phân giải có thể hiện yêu cầu nâng cấp.
- Nếu D-ID hiển thị paywall, hết credit hoặc yêu cầu gói trả phí, dừng ở đó; không cần thêm API key vào AEL. Có thể dùng video mẫu được cấp phép để tiếp tục thử luồng học tập.

## Quyền truy cập Google Drive

AEL xác minh:
- Liên kết thuộc `drive.google.com` và có ID tệp hợp lệ.
- Tệp có MIME type `video/mp4`.
- Kích thước tối đa 45 MB trong MVP.
- Mã bộ phải là một bài học đã nhập và giáo viên phải có mã quản trị.

Mặc định AEL **không tự thay đổi quyền chia sẻ** của tệp Drive. Điều này nhằm tránh vô tình công khai video. Người quản trị có thể đặt Script Property `AEL_VIDEO_SHARE`:

- `DOMAIN_WITH_LINK`: chỉ người trong Google Workspace của trường có liên kết mới xem được (nếu tổ chức cho phép).
- `ANYONE_WITH_LINK`: bất kỳ ai có liên kết đều xem được; chỉ dùng nếu nhà trường phê duyệt.
- Để trống: giữ nguyên quyền hiện tại của tệp.

Nếu tệp đang ở chế độ riêng tư, AEL sẽ cảnh báo. Giáo viên cần kiểm tra bằng tài khoản học sinh thật; quyền truy cập từ máy giáo viên không chứng minh rằng học sinh cũng xem được.

## Bảo vệ dữ liệu học sinh

- Chỉ đưa lời thoại học tập đã được giáo viên duyệt sang Canva/D-ID.
- Không đưa mã học sinh, tên thật, email, lớp hoặc dữ liệu cá nhân vào lời thoại.
- Ưu tiên avatar có sẵn; không dùng ảnh/giọng thật của học sinh.
- Chỉ chia sẻ video theo chính sách tài khoản trường; tránh `ANYONE_WITH_LINK` nếu không cần.

## Thay đổi kỹ thuật trong 2.5.3

- Frontend: bỏ luồng tự gọi `video_create` trong thao tác nhập bài; thêm sao chép/tải TXT, link mở Canva, ô dán Drive URL và xem trước video.
- Backend: thêm action `video_attach`; xác thực giáo viên, batch bài học, Drive URL, MIME type MP4 và dung lượng; ghi `VideoAssets` và chỉ kích hoạt video mới nhất của batch.
- Student lesson: dùng luồng `VideoAssets` hiện có nên không cần thay đổi trang học sinh.
- D-ID API adapter cũ vẫn được giữ trong backend cho nhánh tích hợp API sau này, nhưng giao diện Canva workflow không gọi adapter và không cần `DID_API_KEY`.

## Kiểm thử

Chạy tại thư mục dự án:

```bash
node tests/t1.cjs backend/Code.gs
node tests/ael25.cjs backend/Code.gs
```

Bộ kiểm thử xác nhận các luồng cũ, parser/bài tập 2.5, và kiểm tra gắn MP4 vào đúng bài học, từ chối URL ngoài Google Drive và từ chối tệp không phải MP4. Đây là kiểm thử máy chủ với mock; chưa thay thế kiểm thử thực tế trên Canva, Google Drive và tài khoản học sinh.

## Tài liệu chính thức

- Canva Help – D-ID AI Avatars app: https://www.canva.com/help/d-id-ai-avatars-app/
- Canva Apps Marketplace – D-ID AI Avatars: https://www.canva.com/apps/AAFapKzFFus/d-id-ai-avatars
- Canva Help – Download designs as video/GIF: https://www.canva.com/help/download-as-video/
- Canva Help – Third-party apps and AI usage: https://www.canva.com/help/ai-access/
