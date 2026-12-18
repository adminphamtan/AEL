# Hướng dẫn quản lý nội dung InteractiveItems

## Cấu trúc một bản ghi
Mỗi dòng là một hoạt động. Các trường JSON phải là JSON hợp lệ, không dùng dấu nháy đơn.

- `item_id`: mã duy nhất.
- `interaction_type`: một trong `drag_drop`, `sentence_builder`, `reading_mission`, `listening_challenge`, `dialogue_choice`, `picture_context`.
- `skill`: `l`, `r`, `s`, `w`.
- `level`: 0–3.
- `difficulty`: `easy`, `medium`, `hard`.
- `stimulus_json`: dữ liệu hiển thị theo dạng bài.
- `options_json`: mảng lựa chọn, hoặc để `null` nếu câu kéo thả/sắp xếp có ngân hàng từ trong stimulus.
- `answer_key`: chỉ lưu trong Google Sheets; tuyệt đối không đưa vào frontend.
- `feedback_json`: chuỗi giải thích ngắn hoặc JSON.
- `active`: 1 để mở, 0 để tạm ẩn.
- `content_version`: mã phiên bản học liệu.

## Ví dụ stimulus
Drag & Drop:
```json
{"sentence":"I ___ to school every day.","bank":["go","goes","going"],"slots":1}
```
Sentence Builder:
```json
{"meaning":"Tôi thường đọc sách.","tokens":["usually","I","books","read"]}
```
Reading Mission:
```json
{"passage":"A short passage...","question":"What... ?","options":["A","B","C","D"]}
```
Listening Challenge:
```json
{"audio_text":"The meeting starts at nine.","question":"When does it start?","options":["8:00","9:00","10:00"]}
```
Dialogue Choice:
```json
{"dialogue":"A: Thank you.","question":"Choose a suitable reply.","options":["You're welcome.","Good night."]}
```
Picture & Context:
```json
{"visual":"📚 🧑‍🎓","alt":"A student reading a book","question":"What is the student doing?","options":["Reading","Cooking"]}
```

## Lưu ý
- Mã item phải duy nhất; không sửa ID của item đã có lịch sử làm bài.
- Khi thay đổi câu hỏi/đáp án, tăng `content_version`.
- Rà soát ngữ pháp, đáp án, độ khó, tính phù hợp lứa tuổi và bản quyền trước khi bật `active=1`.
- Nội dung mẫu tự sinh của 2.5.7 chỉ là dữ liệu minh họa kỹ thuật, không phải ngân hàng đã được thẩm định.
