# Triển khai AEL Research 2.5.5

## 0. Nguyên tắc
- Dùng **bản mới hoàn toàn** cho staging; không thử nghiệm trên Google Sheet đang chứa dữ liệu nghiên cứu thật.
- Đồng bộ đúng ba thành phần: `backend/Code.gs`, `frontend/`, `docs/AEL2026_Sheet.xlsx`.
- Không đưa `TEACHER_KEY`, `DIARY_KEY`, `GEMINI_KEY` hoặc API token vào frontend, GitHub public hay workbook.

## 1. Tạo Google Sheet
1. Tải `docs/AEL2026_Sheet.xlsx` lên Google Drive.
2. Mở bằng Google Sheets và chuyển đổi thành Google Sheets.
3. Đặt tên `AEL2026_Staging_255` (hoặc tên staging riêng).
4. Giữ nguyên tên sheet và tiêu đề cột. Không đổi schema.

## 2. Gắn Apps Script
1. Trong Sheet: Extensions → Apps Script.
2. Xóa mã mặc định, dán toàn bộ `backend/Code.gs` phiên bản `ael-2.5.5`.
3. Save. Không trộn các đoạn code từ 2.3/2.4/2.5.2.

## 3. Script Properties
Tạo trong Project Settings → Script properties:
- `TEACHER_KEY`: bắt buộc; mã giáo viên tự đặt, đủ dài và không chia sẻ cho học sinh.
- `DIARY_KEY`: bắt buộc nếu dùng trang nhật ký điện tử; khác `TEACHER_KEY`.
- `GEMINI_KEY`: tùy chọn; cần nếu bật AI Coach, nhận xét AI hoặc Word-to-Dialogue tạo hội thoại từ Word/PDF/TXT.
- `MODEL`: tùy chọn; mặc định `gemini-2.0-flash`.
- `MIN_SECS_PER_ITEM`: tùy chọn; ngưỡng thời gian tối thiểu/câu.
- `QZ_OPEN`: tùy chọn; cấu hình mở/đóng pre/post/late qua giao diện giáo viên.
- `WEIGHTS`: tùy chọn; trọng số đề xuất, tổng phải bằng 1.
- `AEL_VIDEO_SHARE`: tùy chọn; chỉ đặt `DOMAIN_WITH_LINK` hoặc `ANYONE_WITH_LINK` khi nhà trường phê duyệt. Mặc định không tự đổi quyền chia sẻ video.
- `SECRET`: tự sinh nếu chưa có; không tự đặt lại khi đang có token/session.

Luồng Canva + D-ID mặc định là thủ công/bán tự động, không cần `DID_API_KEY`. Adapter D-ID API cũ chỉ dùng khi người quản trị chủ động cấu hình nhánh API riêng; chưa xác minh tài khoản API thật.

## 4. Deploy Web App
1. Deploy → New deployment → Web app.
2. Execute as: Me.
3. Who has access: Anyone (theo yêu cầu endpoint công khai của frontend; bảo vệ bằng token/mã giáo viên ở backend).
4. Authorize và sao chép URL kết thúc `/exec`.
5. Mỗi lần sửa Code.gs: Manage deployments → Edit → New version.

## 5. Frontend và Cloudflare Pages
1. Mở `frontend/js/config.js`.
2. Thay `PASTE_APPS_SCRIPT_WEB_APP_URL` bằng URL `/exec`.
3. Đưa thư mục `frontend/` lên GitHub.
4. Cloudflare Pages: Build command để trống; Output directory = `frontend`.
5. Mở `/login.html`, `/teacher.html`, `/nhatky.html` để kiểm tra.

## 6. Nhập học sinh và học liệu
1. Chỉ nhập mã nghiên cứu của học sinh đã hoàn tất phê duyệt/đồng thuận theo quy định áp dụng.
2. Dashboard giáo viên → Cấu hình & dữ liệu → nhập mỗi dòng `mã,lớp,nhóm`; nhóm nội bộ là `TN1`, `TN2`, `DC`.
3. Dùng mẫu trong `frontend/mau/` để soạn học liệu. Xem trước, sửa lỗi rồi mới nhập.
4. Học sinh đăng nhập bằng mã và tự đặt PIN lần đầu.

## 7. Vận hành đánh giá
- Mở bài kiểm tra theo đợt `pre`, `post`, `late`.
- Mỗi bài kiểm tra có 12 câu: 3 V, 4 G, 3 L, 2 R.
- Speaking và Writing không tự động được suy ra từ quiz; giáo viên phải chấm riêng theo rubric trong dashboard.
- Nếu có hai giám khảo, nhập mỗi phiếu chấm riêng; bảng xuất sẽ gộp điểm trung bình theo học sinh/đợt.
- Kiểm tra `AEL_AssessmentResults` phải có L/S/R/W; V/G là tiểu kỹ năng.

## 8. Word-to-Dialogue
1. Tải Word/PDF có chữ/TXT trong tab Học liệu và nhấn Đọc và xem trước.
2. Chọn Tạo hội thoại AI từ tài liệu, đặt tiêu đề và Level 0–3.
3. Giáo viên đọc, sửa và đánh dấu duyệt trước khi lưu thành bài học.
4. Chỉ dùng tài liệu đã ẩn danh; bộ lọc email/số điện thoại không thay thế việc kiểm tra dữ liệu cá nhân thủ công.
5. Xem `docs/WORD_TO_DIALOGUE.md` để biết giới hạn và quy trình.

## 9. Canva + D-ID
1. Giáo viên tải bài học Word và duyệt kịch bản.
2. Sao chép/tải TXT, mở D-ID AI Avatars trong Canva trên máy tính.
3. Tạo video theo tài khoản và hạn mức dịch vụ bên thứ ba; tải MP4 lên Drive.
4. Gắn link Drive MP4 vào bài học từ dashboard AEL.
5. Kiểm tra quyền xem bằng tài khoản học sinh. Không bật chia sẻ công khai nếu không có phê duyệt.

## 10. Xuất dữ liệu nghiên cứu
- Dùng nút xuất dữ liệu nghiên cứu.
- Mặc định loại dữ liệu DEMO.
- AEL_AIInteractions không chứa nội dung chat tự do; AI_Log vận hành vẫn cần quyền truy cập hạn chế.
- Sao lưu dữ liệu gốc ở vị trí được nhà trường phê duyệt; không sửa tay dữ liệu gốc.

## 11. Trước khi dùng với học sinh thật
Hoàn tất `docs/GO_LIVE_CHECKLIST.md`. 102 kiểm thử máy chủ tự động đã đạt trong môi trường mock; chưa thay thế kiểm thử live với Apps Script, Google Sheets, Cloudflare, Gemini, Canva, D-ID và Drive.
