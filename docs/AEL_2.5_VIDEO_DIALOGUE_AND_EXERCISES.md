# AEL Research 2.5 – Đề xuất mở rộng: Video Dialogue và Interactive Practice

**Trạng thái tài liệu:** Thiết kế kỹ thuật/đặc tả mở rộng, chưa phải bản triển khai production.  
**Nền tảng gốc đã kiểm tra:** ael-2.4.1 (HTML/JS tĩnh trên Cloudflare + Google Apps Script + Google Sheets + Gemini tùy chọn).

## 1. Kết quả rà soát mã nguồn 2.4.1

Các điểm đã có trong mã:
- Giáo viên tải `.docx`, PDF có chữ hoặc `.txt`; trình duyệt trích xuất nội dung rồi gửi Apps Script để xem trước.
- `parseLesson()` đã nhận các phần `[TỪ VỰNG]`, `[HỘI THOẠI]`, `[NỘI DUNG]`, `[NGỮ PHÁP]`, `[LƯU Ý]`, `[LUYỆN NÓI]`.
- `parseExercises()` hiện hỗ trợ 7 loại: `mcq`, `lmcq`, `cloze`, `order`, `match`, `dict`, `speak`.
- Chấm điểm, xếp Level và chọn câu ở Apps Script; đáp án không được gửi xuống trình duyệt trước khi nộp.
- Google Sheets có các sheet `Bank`, `Batches`, `Lessons`, `Items`, `Events`, `Speaking`, `Writing`, `Recs`...; Gemini đang dùng cho AI Coach/nhận xét viết/Giáo viên AI.

**Khoảng trống quan trọng:** bài học có thể lưu hội thoại dưới dạng văn bản, nhưng chưa có pipeline biến hội thoại thành video; bộ phân tích bài tập và renderer chưa có các loại tương tác mới như video comprehension, phân loại, sửa lỗi, hội thoại phân nhánh.

## 2. Tính năng A – AEL Video Dialogue

### 2.1. Luồng giáo viên
1. Tải Word `.docx` như luồng học liệu hiện có.
2. Chọn “Tạo hội thoại video” và chỉ định Level, mục tiêu giao tiếp, thời lượng (ví dụ 30–90 giây), giọng/biến thể tiếng Anh, số nhân vật và phong cách hình ảnh.
3. AI trích xuất các ý/chủ đề/từ vựng từ tài liệu; tạo bản nháp hội thoại. Nội dung mới do AI thêm phải được đánh dấu là gợi ý, không được trình bày như dữ kiện có trong tài liệu.
4. Giáo viên sửa lời thoại, xác nhận từ vựng, cách phát âm, phụ đề và câu hỏi đi kèm.
5. Chọn mẫu nhân vật/giọng có sẵn (ưu tiên avatar tổng hợp); xem trước audio và storyboard.
6. Gửi tác vụ dựng video; hệ thống hiển thị trạng thái `draft → queued → generating → ready / failed`.
7. Giáo viên duyệt video trước khi phát hành cho học sinh.

### 2.2. Trải nghiệm học sinh
- Xem video có phụ đề bật/tắt, tốc độ 0.75x/1x/1.25x và transcript sau khi hoàn thành lượt xem.
- Chọn “nghe từng câu”, lặp lại câu, shadowing (nói nhại theo mẫu).
- Làm câu hỏi theo mốc video; sau đó thực hành role-play theo vai.
- Hệ thống lưu kết quả học tập (không mặc định lưu bản ghi âm); chỉ lưu văn bản nhận dạng nếu cần và đã thông báo/đồng thuận.

### 2.3. Pipeline kỹ thuật đề xuất
`DOCX → text extraction → lesson parser → AI script draft (Gemini) → teacher review → scene/turn JSON → TTS → avatar/video provider → poll job → store MP4 + captions → lesson publication`

Tách thành các adapter để không khóa AEL vào một hãng:
- `DialogueScriptProvider`: tạo/cấu trúc kịch bản từ nguồn.
- `TTSProvider`: tạo âm thanh theo từng lượt thoại.
- `AvatarVideoProvider`: nhận script/audio và trả job ID/video.
- `StorageProvider`: lưu video, phụ đề, thumbnail; cấp URL có quyền truy cập phù hợp.

**API/provider research (tham khảo, cần xác minh gói/giá trước khi triển khai):**
- Runway có endpoint Avatar Videos nhận script text hoặc audio, tạo tác vụ bất đồng bộ và truy vấn task để lấy video; tài liệu API nêu `speech.type=text` và preset voice.
- Adobe Firefly hướng dẫn tính năng Text to avatar (beta): nhập script, chọn avatar/giọng/ accent, preview audio rồi tạo và tải MP4.
- VisionStory công bố API talking-avatar từ text/audio, xử lý bất đồng bộ; tài liệu yêu cầu API key phía máy chủ.
Không nên gọi API video trực tiếp từ trình duyệt. API key chỉ lưu trong Script Properties/secret manager phía máy chủ; không ghi vào Git, HTML, JS hay Sheet.

### 2.4. JSON trung gian đề xuất
```json
{
  "schemaVersion": "1.0",
  "lessonCode": "UNIT-01",
  "level": 1,
  "title": "At the school library",
  "learningGoals": ["Ask for and give information"],
  "scenes": [
    {
      "sceneNo": 1,
      "setting": "School library",
      "turns": [
        {"speaker": "Lan", "text": "Hello. Can I borrow this book?", "voice": "en-US-female-1"},
        {"speaker": "Tom", "text": "Of course. Do you have your library card?", "voice": "en-US-male-1"}
      ],
      "captionMode": "sentence",
      "checks": [
        {"type": "video_mcq", "atSecond": 12, "question": "Where are they?", "options": ["At a library", "At a station"], "answerIndex": 0}
      ]
    }
  ]
}
```

### 2.5. Dữ liệu mới đề xuất
Sheet `VideoJobs`:
`JobID, BatchID, LessonCode, Provider, ProviderJobID, Status, ScriptJSON, VideoURL, CaptionURL, ThumbnailURL, CreatedAt, UpdatedAt, ApprovedBy, ApprovedAt, ErrorCode`

Sheet `VideoAssets` (nếu cần tách):
`AssetID, JobID, AssetType, StoragePath, MimeType, DurationSec, AccessLevel, CreatedAt`

Không đưa API key, tên thật học sinh, email, số điện thoại hay dữ liệu nhạy cảm vào JSON/script. Với học sinh THCS/THPT: không yêu cầu ảnh/giọng của học sinh; không tạo bản sao giọng/diện mạo của người thật nếu chưa có quyền và quy trình đồng thuận rõ ràng.

## 3. Tính năng B – mở rộng dạng bài tập

### 3.1. Các loại nên ưu tiên
| Mã đề xuất | Dạng bài | Kỹ năng chính | Cách tương tác | Chấm/đánh giá |
|---|---|---|---|---|
| `video_mcq` | Xem video – chọn đáp án | Nghe/Đọc | Câu hỏi xuất hiện theo mốc video | Đáp án chuẩn ở server |
| `video_order` | Sắp xếp diễn biến/lời thoại | Nghe/Đọc | Kéo thả các câu theo thứ tự | So khớp thứ tự |
| `categorize` | Phân loại từ/cụm từ | Đọc/Từ vựng | Kéo thẻ vào nhóm (formal/informal, noun/verb...) | So khớp nhóm |
| `error_fix` | Tìm và sửa lỗi | Viết/Ngữ pháp | Chọn vị trí sai và nhập bản sửa | Danh sách đáp án chấp nhận |
| `dialogue_gap` | Hoàn thành lượt hội thoại | Nghe/Nói/Đọc | Chọn hoặc ghi câu đáp phù hợp theo ngữ cảnh | Đáp án + rubric ngữ dụng |
| `branch_roleplay` | Hội thoại phân nhánh | Nói/Đọc | Chọn phản hồi; nhánh tiếp theo thay đổi theo lựa chọn | Rubric theo ý định giao tiếp |
| `shadowing` | Nghe và nói nhại | Nói/Phát âm | Nghe mẫu, ghi âm/nhận dạng trên thiết bị, so sánh | Rubric/độ tương đồng tham khảo; không coi ASR là điểm phát âm chuẩn |
| `word_formation` | Tạo từ/collocation | Từ vựng/Ngữ pháp | Ghép tiền tố-hậu tố, chọn collocation | Đáp án chuẩn + biến thể chấp nhận |

Không nên triển khai tất cả cùng lúc. Ưu tiên MVP: `video_mcq`, `categorize`, `error_fix`, `dialogue_gap`; sau khi ổn định mới thêm `branch_roleplay`, `shadowing`, `word_formation`, `video_order`.

### 3.2. Nguyên tắc học tập
- Mỗi dạng bài phải gắn `skill`, `level`, `learningGoal`, độ khó, thời gian dự kiến và giải thích đáp án.
- Phản hồi ngắn, cụ thể, hướng dẫn thử lại; không chỉ báo đúng/sai.
- Kết hợp câu mới với ôn tập ngắt quãng đang có (1–3–7–14–30 ngày).
- Dùng điểm làm bài làm tín hiệu cập nhật hồ sơ kỹ năng, không dùng một lượt chơi để kết luận năng lực.
- Gamification (điểm, nhiệm vụ, chuỗi ngày học, huy hiệu) chỉ là lớp khuyến khích; không thay thế mục tiêu ngôn ngữ và không tạo áp lực xếp hạng công khai.

## 4. Thay đổi kỹ thuật dự kiến trong AEL

### 4.1. Frontend
- Thêm tab “Video hội thoại” trong `teacher.html`: tải Word, cấu hình, xem kịch bản, duyệt storyboard, theo dõi trạng thái job, preview video.
- Thêm trang học `video.html` hoặc module video trong `learn.html`.
- Mở rộng `frontend/js/items.js` với renderer cho các type mới; mọi renderer phải trả `get()` và `ready()` theo hợp đồng hiện có.
- Giữ thiết kế responsive, hỗ trợ bàn phím và không phụ thuộc riêng kéo-thả (cần nút chọn/thay thế cho thiết bị cảm ứng và người dùng cần hỗ trợ tiếp cận).

### 4.2. Backend Apps Script
- Bổ sung action có xác thực giáo viên: `videoPreview`, `videoCreate`, `videoStatus`, `videoApprove`, `videoDelete`.
- Bổ sung provider adapter; xác thực status callback/polling và giới hạn số job.
- Bổ sung parser/validator và `grade()` cho các dạng bài mới. Đáp án chỉ tồn tại ở server.
- Không gửi bài làm đầy đủ của học sinh cho AI nếu không cần; chỉ gửi dữ liệu tối thiểu đã lọc.
- Thêm rate limit, timeout, retry có backoff, idempotency key, quota/cost logging và xử lý job thất bại.

### 4.3. Tương thích nghiên cứu
- Gắn `itemType`, `mediaMode`, `skill`, `level`, `batchID`, `algorithmVersion` vào sự kiện.
- Bổ sung trường xuất dữ liệu để phân tích theo dạng bài và phương thức (video/không video), nhưng giữ ẩn danh.
- Không gộp nhóm thử nghiệm mới vào thiết kế TN1/TN2/ĐC khi chưa có đề cương điều chỉnh. Nếu video chỉ cấp cho một nhóm, cần ghi rõ đó là một biến can thiệp bổ sung và thiết kế so sánh riêng.

## 5. Kiểm thử và tiêu chí nghiệm thu
1. Word có bảng, dấu tiếng Việt, dấu câu và nhiều người nói được trích xuất đúng; nội dung bị thiếu phải cảnh báo.
2. AI không tự bịa thông tin ngoài tài liệu mà không đánh dấu; giáo viên có thể sửa/xóa từng câu.
3. Video chỉ phát hành sau duyệt; lỗi provider không làm mất kịch bản.
4. API key không xuất hiện trong frontend, network response của học sinh, log hoặc Sheet.
5. Mọi bài tập mới có test parser, test chấm server, test renderer, test bàn phím/cảm ứng và test thiết bị di động.
6. Bài tập đúng Level, đúng nhóm, không lộ đáp án trước khi nộp.
7. Không lưu audio/video cá nhân học sinh mặc định; có thông báo, đồng thuận và chính sách lưu/xóa rõ ràng.
8. Kiểm thử tải đồng thời, quota, chi phí và thời gian tạo video trước khi đưa vào lớp thật.

## 6. Lộ trình triển khai đề xuất
- **P0 – thiết kế/chuẩn hóa (1–2 ngày công):** chốt provider, JSON schema, mẫu Word, quyền lưu trữ, ngân sách.
- **P1 – Video Dialogue MVP (3–5 ngày công kỹ thuật, chưa tính phê duyệt dịch vụ):** kịch bản + TTS/video avatar một cảnh, hàng đợi job, preview/duyệt.
- **P2 – 4 dạng bài mới (4–6 ngày công):** video comprehension, categorization, error correction, dialogue gap.
- **P3 – tích hợp thích ứng (2–4 ngày công):** event logging, skill mapping, spaced repetition, teacher dashboard.
- **P4 – pilot và hiệu chỉnh:** chạy thử với dữ liệu giả lập trước; sau đó xin đồng thuận đầy đủ và thử nghiệm nhỏ có giám sát.

Ước lượng trên là kế hoạch sơ bộ, không phải cam kết thời gian; cần điều chỉnh sau khi chọn nhà cung cấp video và xác định môi trường triển khai.

## 7. Căn cứ nghiên cứu và công nghệ
- Javadinejad & Davari (2026), *From tools to pedagogical ecologies: a systematic review of artificial intelligence in EFL/ESL education*, Frontiers in Education. Tổng hợp 221 công trình; ghi nhận AI trong tạo học liệu, đánh giá/chẩn đoán, coaching và hội thoại; nhấn mạnh tương tác đa phương thức, phản hồi, luyện tập và bối cảnh triển khai.
- Liu, Hashim & Sulaiman (2026), *A systematic review of emerging technology applications for teaching English as a foreign language across different educational levels*, Educational Research Review 52, 100795. Tóm tắt nghiên cứu cho thấy mobile learning, AI, VR/AR và gamification là các hướng nổi bật; tác giả cũng lưu ý khác biệt lớn giữa nghiên cứu và vấn đề riêng tư/thiên lệch.
- Reinhardt & Bain IV (2026), *Digital games and gaming in language learning and teaching*, Language Teaching 59(3), 269–292. Tổng quan 76 công trình về game-based/game-enhanced language learning.
- Runway Developer API: Avatar Videos – tạo video avatar từ text hoặc audio, tác vụ bất đồng bộ.
- Adobe Firefly Help: Text to avatar (beta) – script, avatar, voice/accent, preview audio và MP4.
- VisionStory API docs: talking-avatar video từ text/audio; tác vụ bất đồng bộ; API key phải giữ phía máy chủ.

**Lưu ý về bằng chứng:** các tổng quan cho thấy tiềm năng và xu hướng, không chứng minh rằng riêng AEL đã có hiệu quả. Cần đánh giá pilot và đo trước/sau/trễ như thiết kế nghiên cứu gốc.

## Trạng thái triển khai mã nguồn 2.5.0

Bản mã nguồn hiện đã triển khai MVP: adapter avatar theo contract chung, sheet job/asset, màn hình giáo viên gửi job và kiểm tra trạng thái, hiển thị video trong trang bài học, cùng bốn type bài tập (video_mcq, categorize, error_fix, dialogue_gap). Xem `AEL_2.5_IMPLEMENTATION_GUIDE.md` để cấu hình provider và giới hạn. Các tính năng nâng cao trong lộ trình vẫn là đề xuất, chưa được triển khai.
