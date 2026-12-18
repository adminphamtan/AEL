# AEL Research 2.5.2

## Canva + D-ID handoff
- Chuyển luồng mặc định từ gọi D-ID API tự động sang Canva + D-ID trên giao diện web để giảm yêu cầu kỹ thuật và không cần API key.
- Giáo viên có thể sao chép kịch bản đã duyệt hoặc tải TXT.
- Thêm liên kết mở D-ID AI Avatars trong Canva và hướng dẫn tạo video.
- Thêm action backend `video_attach`: xác thực giáo viên, batch bài học, URL Google Drive, MIME type MP4 và dung lượng tối đa 45 MB.
- Gắn video vào `VideoAssets`; bài học hiện có sẽ tự hiển thị video trong trang học sinh.
- Không tự đổi quyền chia sẻ Drive mặc định; hỗ trợ tùy chọn `AEL_VIDEO_SHARE` và cảnh báo tệp riêng tư.
- D-ID API adapter 2.5.1 được giữ lại cho khả năng tích hợp tương lai, nhưng Canva workflow không sử dụng.

## Kiểm thử
- Nền tảng: 44 kiểm thử.
- AEL 2.5: 15 kiểm thử, gồm 2 kiểm thử mới cho Canva handoff.
- Kiểm tra cú pháp Apps Script và JavaScript inline trong teacher dashboard.
- Chưa kiểm thử end-to-end trên tài khoản Canva/D-ID thật.
