# AEL Research 2.5.8 – Adaptive First Impression & Individual Growth

## 1. Nguyên tắc phát triển
AEL 2.5.8 là bản nâng cấp tăng dần từ AEL 2.5.7. Giữ nguyên backend Apps Script, frontend tĩnh, Google Sheets, 6 dạng hoạt động tương tác, cơ chế A/B hiện có và các quy trình AI/giáo viên. Không tái cấu trúc toàn bộ hệ thống.

## 2. Phần bổ sung
- Welcome Experience: giới thiệu chung sau đăng nhập.
- Discover AEL: giải thích vai trò và giới hạn của hệ thống.
- Explore Learning Journey: giới thiệu hành trình học.
- Mini Challenge: minh họa giao diện chung; không chấm năng lực, không cập nhật SkillEvidence và không dùng trong phân tích kết quả học tập.
- Individual Learning Growth Report: hiển thị Pre/Post theo từng miền đánh giá.
- Research Analytics: tổng hợp mức thay đổi mô tả của TN1, TN2 và ĐC.
- AdaptationHistory: ghi lại nguồn, nhóm, kỹ năng ưu tiên, hoạt động và lý do lựa chọn.

## 3. Thiết kế đánh giá
- Chỉ số thay đổi cá nhân: `Growth(i,k) = Post(i,k) - Pre(i,k)`.
- Miền khách quan: Vocabulary, Grammar, Listening, Reading từ bài quiz theo đợt.
- Speaking và Writing: điểm rubric của giáo viên theo đợt, thang 0–100.
- Báo cáo hiển thị cả 6 miền; bốn kỹ năng Listening, Speaking, Reading, Writing là nhóm kỹ năng trọng tâm; Vocabulary và Grammar là miền hỗ trợ từ bài quiz.
- Tổng hợp nhóm dùng các trường hợp có đủ Pre và Post ở từng miền; `n` được hiển thị riêng cho từng kỹ năng.
- Bảng nhóm là thống kê mô tả. Không phải kiểm định ý nghĩa thống kê, không điều chỉnh năng lực đầu vào và không tự chứng minh quan hệ nhân quả. Phân tích chính thức cần thực hiện bằng phương pháp phù hợp với thiết kế, cỡ mẫu, dữ liệu thiếu và cấu trúc lớp học.

## 4. Hai sheet mới
### Orientation
`ts, student_id, grp, step, status, version`
Lưu trạng thái xem/hoàn thành phần giới thiệu. Không lưu câu trả lời Mini Challenge.

### AdaptationHistory
`ts, student_id, grp, source, mode, level, focus_skill, item_ids, reason, algorithm_version`
Lưu lý do lựa chọn hoạt động tương tác của TN1/TN2 và các lần chọn bài luyện cốt lõi thích ứng TN1. TN2 có thể ghi bản ghi với focus_skill trống và lý do trình tự cố định; đây là nhật ký lựa chọn, không khẳng định TN2 có thuật toán thích ứng.

## 5. Nâng cấp từ 2.5.7
1. Sao lưu Google Sheet đang vận hành và Apps Script hiện tại.
2. Trong Apps Script gắn với Google Sheet hiện tại, thay mã bằng `Code.gs_2.5.8` (hoặc `backend/Code.gs`).
3. Giữ nguyên mọi Script Properties đang dùng; không gửi khóa bí mật vào frontend hoặc repository.
4. Deploy Apps Script thành phiên bản mới. Giữ đúng quyền truy cập đang được nhà trường phê duyệt.
5. Đưa toàn bộ nội dung thư mục `frontend/` lên Cloudflare Pages hiện tại. Giữ URL `/exec` trong `frontend/js/config.js`; nếu URL hiện tại đúng thì không đổi.
6. Không tải workbook XLSX mẫu đè lên Google Sheet thật. Backend tự tạo hai sheet mới khi tính năng được gọi.
7. Kiểm tra bằng tài khoản thử thuộc từng nhóm TN1/TN2/ĐC trước khi dùng tài khoản học sinh thật.

## 6. Giới hạn
- Không có kiểm thử live trên Apps Script, Google Sheets hoặc Cloudflare Pages trong lần build này.
- Không có kiểm thử trình duyệt E2E thực tế trong lần build này.
- Mini Challenge chỉ là minh họa, không phải công cụ đo lường.
- Báo cáo cá nhân chỉ có kết quả ở miền đã được chấm/ghi nhận; dữ liệu thiếu hiển thị là “–”, không tự suy diễn.
- Speaking/Writing cần đảm bảo đúng mã học sinh, đợt đo và quy trình chấm đã phê duyệt.
- Các bài Pre/Post hiện có chưa được chứng minh tương đương tâm trắc; cần rà soát trước thực nghiệm chính thức.
- 2.5.8 ở trạng thái staging-ready, chưa production-approved.
