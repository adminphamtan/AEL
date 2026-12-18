# AEL Research 2.5.1 — Hướng dẫn triển khai

## 1. Phạm vi đã tích hợp trong mã nguồn

AEL 2.5.0 phát triển từ AEL 2.4.1, giữ mô hình frontend HTML/JS tĩnh + Google Apps Script + Google Sheets.

### Video hội thoại Avatar

- Tab Giáo viên → Học liệu có khu vực **Tạo video hội thoại Avatar**.
- Chọn loại tệp **Bài học**, tải Word `.docx`, bấm **Đọc và xem trước**. Các lượt lời trong `[HỘI THOẠI]` được trích thành kịch bản để giáo viên sửa.
- Bấm **Nhập vào hệ thống** để tạo bộ bài học, sau đó bấm **Tạo video Avatar**. Hệ thống gắn job với batch bài học.
- Bấm **Kiểm tra trạng thái** để lấy kết quả. Khi provider báo hoàn tất và trả video HTTPS, video được lưu ở `VideoAssets`.
- Học sinh thuộc nhóm được dùng bài học sẽ thấy video ở đầu trang bài học. Nếu chưa có video hoàn tất, nội dung bài học cũ vẫn hoạt động bình thường.

### Bài tập tương tác MVP

Bốn type được parser/chấm/render trong bản này:

| Type | Header trong file | Dữ liệu chính |
|---|---|---|
| Video comprehension | `#1 [VIDEO TRẮC NGHIỆM]` | `Video: https://...`, câu hỏi, A–F, đáp án |
| Categorize | `#1 [PHÂN LOẠI]` | `Phân loại: Food, Animals`; `Mục: apple | Food` |
| Error correction | `#1 [SỬA LỖI]` | `Câu sai:` và `Câu đúng:` |
| Dialogue gap | `#1 [HOÀN THÀNH HỘI THOẠI]` | `Hội thoại:` có `[[đáp án]]`; có thể thêm `Cho trống:` |

Mỗi tệp bài tập vẫn cần `Level: 0..5`. Đáp án chuẩn lưu trong sheet `Bank`, không nằm trong payload gửi học sinh. Chấm điểm được thực hiện ở Apps Script.

## 2. Cấu hình D-ID API cho thử nghiệm tự động

Bản 2.5.1 có adapter trực tiếp cho **D-ID V2 Talks API**. Đây là tích hợp kỹ thuật theo tài liệu chính thức, không có nghĩa tài khoản D-ID nào cũng được cấp quyền API miễn phí. Tài khoản thử nghiệm có thể cần liên hệ D-ID để được cấp quyền API.

Trong Google Apps Script → Project Settings → Script properties, cấu hình:

| Property | Bắt buộc | Ý nghĩa |
|---|---:|---|
| `TEACHER_KEY` | Có | Mã giáo viên hiện tại |
| `AVATAR_PROVIDER` | Có | Đặt `did` để chọn D-ID |
| `DID_API_KEY` | Có | API key D-ID; backend dùng header `Authorization: Basic ...` |
| `DID_SOURCE_URL` | Không | URL HTTPS tới ảnh avatar có quyền sử dụng; mặc định dùng ảnh demo công khai trong quickstart D-ID |
| `DID_VOICE_ID` | Không | Giọng mặc định; mặc định `en-US-JennyNeural` |
| `AVATAR_DRIVE_FOLDER_ID` | Khuyến nghị | ID thư mục Drive của trường để sao lưu MP4 trước khi URL D-ID hết hạn |
| `AVATAR_DRIVE_SHARE` | Khi dùng Drive | `DOMAIN_WITH_LINK` (khuyến nghị nếu học sinh dùng tài khoản Workspace cùng miền) hoặc `ANYONE_WITH_LINK` chỉ khi nhà trường cho phép |

**Không** đặt API key trong `frontend/`, `config.js`, file Word hoặc mã HTML. Người quản trị/người lớn được nhà trường ủy quyền nên quản lý tài khoản nhà cung cấp và Script Properties.

### Cách chạy

1. Mở Apps Script của bản staging → Project Settings → Script properties.
2. Thêm `AVATAR_PROVIDER=did`, `DID_API_KEY=...`; giữ khóa này bí mật.
3. Nếu dùng avatar riêng, thêm `DID_SOURCE_URL` là ảnh HTTPS mà trường có quyền sử dụng. Không dùng ảnh học sinh.
4. Nên tạo thư mục Drive riêng cho video bài học, thêm `AVATAR_DRIVE_FOLDER_ID` và `AVATAR_DRIVE_SHARE=DOMAIN_WITH_LINK` nếu tài khoản trường hỗ trợ chia sẻ trong miền.
5. Giáo viên mở tab Học liệu → chọn **Bài học** → tải `.docx` → **Đọc và xem trước** → duyệt kịch bản → **Nhập bài học & tự tạo video Avatar**.
6. AEL tự gửi `POST https://api.d-id.com/talks`, lưu job ID, rồi tự gọi `GET /talks/{id}` đến khi hoàn tất.

### Giới hạn bản tích hợp

- Adapter hiện dùng D-ID V2 Photo Avatar: **một avatar và một giọng đọc cho toàn bộ kịch bản**. Các nhãn người nói như `A:`/`B:` là dấu phân vai trong tài liệu; bản MVP chưa tự chuyển avatar/giọng giữa các nhân vật.
- D-ID trả URL kết quả video có thời hạn (quickstart ghi 24 giờ). Vì vậy nên cấu hình thư mục Drive để AEL tải MP4 về lưu trữ. Nếu không cấu hình Drive, link gốc có thể hết hạn và video cần tạo lại.
- Nếu cấu hình Drive, video được lưu tối đa 45 MB qua Apps Script; `DOMAIN_WITH_LINK` chỉ phù hợp nếu học sinh có quyền truy cập cùng Google Workspace. Không nên bật `ANYONE_WITH_LINK` nếu chưa được nhà trường phê duyệt.
- Gói thử API không được bảo đảm miễn phí cho mọi tài khoản; nếu API trả HTTP 401/403 cần kiểm tra quyền, HTTP 402 là thiếu credit.
- Khi nhà cung cấp đổi API, chỉ cần cập nhật adapter trong `backend/Code.gs`; không đưa khóa API xuống frontend.

## 3. Google Sheets

Các sheet được tạo tự động khi dùng tính năng:

- `VideoJobs`: trạng thái, provider job ID, URL trạng thái, URL video, lỗi và thời điểm cập nhật.
- `VideoAssets`: video đã hoàn tất, gắn với batch bài học.

Không xóa các cột hoặc đổi thứ tự các cột này nếu chưa cập nhật code.

## 4. Cài đặt / cập nhật

1. Sao lưu Google Sheet hiện tại và repository đang chạy.
2. Tạo bản thử nghiệm riêng; không ghi đè bản nghiên cứu đang thu thập dữ liệu.
3. Thay `backend/Code.gs` bằng bản AEL 2.5.0, lưu và triển khai **New deployment** của Apps Script.
4. Giữ `TEACHER_KEY`, `GEMINI_KEY` (nếu dùng), cấu hình thêm Avatar Script Properties như mục 2.
5. Cập nhật `frontend/` lên Cloudflare Pages, kiểm tra `frontend/js/config.js` trỏ tới URL `/exec` mới.
6. Kiểm thử bằng tài khoản giáo viên và học sinh thử nghiệm trước khi mở cho lớp.

## 5. Kiểm thử tự động

Từ thư mục `ael23`:

```bash
node tests/t1.cjs backend/Code.gs
node tests/ael25.cjs backend/Code.gs
```

`tests/ael25.cjs` kiểm tra parser bốn dạng bài mới, chấm điểm, chặn URL video không an toàn, tạo job và cập nhật trạng thái provider giả lập.

## 6. Bảo vệ học sinh và dữ liệu

- Ưu tiên avatar tổng hợp/stock; không yêu cầu học sinh cung cấp khuôn mặt hoặc giọng nói để tạo video.
- Không clone giọng của học sinh/giáo viên khi chưa có quy trình đồng ý và quyền sử dụng rõ ràng.
- Không lưu bản ghi âm luyện nói mặc định; giữ luồng luyện nói hiện tại.
- Giáo viên cần duyệt kịch bản và video trước khi bật batch cho học sinh.
- Chỉ dùng video có quyền sử dụng phù hợp; tránh đưa tên, số điện thoại, email hoặc dữ liệu cá nhân vào script.

## 7. Giới hạn còn lại

- D-ID V2 đã có adapter trực tiếp; cần tài khoản được cấp quyền API để chạy video thực tế.
- Polling frontend tự động trong tối đa 40 lượt; chưa có webhook nền nếu giáo viên đóng trình duyệt.
- Chưa có trình biên tập nhiều cảnh/đổi avatar theo vai, đồng bộ phụ đề theo từng câu, hoặc lồng tiếng đa ngôn ngữ.
- Bộ bài tập MVP có bốn dạng mới; shadowing, branching role-play, word formation và video ordering là các hạng mục tiếp theo.
- Cần chạy thêm E2E trình duyệt và kiểm thử tải/chi phí với provider thực trước khi phát hành rộng.


## Ghi chú cập nhật 2.5.2
Luồng D-ID API trực tiếp trong tài liệu này là adapter legacy/tùy chọn. Với triển khai thử nghiệm ít kỹ thuật, dùng luồng Canva + D-ID không cần API tại `AEL_2.5.2_CANVA_DID_GUIDE.md`. Không cần cài `DID_API_KEY` cho luồng mới.
