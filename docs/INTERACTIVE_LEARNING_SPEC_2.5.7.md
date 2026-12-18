# Đặc tả kỹ thuật – AEL Interactive Learning Experience 2.5.7

## 1. Mục tiêu
Thu thập bằng chứng quá trình học theo từng kỹ năng thông qua hoạt động tương tác; sử dụng bằng chứng này để ưu tiên hoạt động luyện tập trong mô-đun tương tác của TN1.

## 2. Sáu dạng hoạt động
| interaction_type | Mô tả | Kỹ năng mặc định |
|---|---|---|
| drag_drop | Kéo/chọn từ vào vị trí trống | Writing |
| sentence_builder | Sắp xếp từ/cụm từ thành câu | Writing |
| reading_mission | Đọc văn bản và trả lời nhiệm vụ | Reading |
| listening_challenge | Nghe văn bản được đọc bằng SpeechSynthesis và trả lời | Listening |
| dialogue_choice | Chọn lượt lời phù hợp ngữ cảnh | Speaking |
| picture_context | Quan sát biểu tượng và mô tả ngữ cảnh | Speaking |

## 3. Ba chế độ
- `diagnostic`: biểu mẫu cố định D01–D06, giống nhau giữa TN1 và TN2.
- `practice`: TN1 ưu tiên kỹ năng theo bằng chứng; TN2 dùng trình tự luân phiên cố định.
- `progress`: biểu mẫu cố định P01–P06, giống nhau giữa TN1 và TN2.

Diagnostic và progress chỉ là hoạt động bổ trợ. Không thay thế pre/post/late chính thức. Hai biểu mẫu D và P chưa được chứng minh tương đương về độ khó hoặc độ tin cậy.

## 4. Quy tắc thích ứng
- Bằng chứng được tổng hợp riêng cho Listening (l), Reading (r), Speaking (s), Writing (w).
- Khi một kỹ năng có ít nhất 2 bằng chứng hoàn tất, kỹ năng có độ chính xác thấp nhất được ưu tiên.
- Nếu chưa có đủ dữ liệu, hệ thống ưu tiên kỹ năng có ít bằng chứng nhất và ghi rõ đây là giai đoạn thăm dò.
- TN2 không dùng SkillEvidence để chọn kỹ năng; thứ tự được luân phiên cố định.
- Cơ chế này tách biệt với thuật toán A/B của AEL 2.5.6; A giữ vận hành, B giữ shadow.

## 5. API
| Action | Input chính | Output |
|---|---|---|
| interactiveNext | mode | sessionId, focus, reason, items |
| interactiveAnswer | session_id, item_id, answer, hint_used, response_time_sec | correct, done, feedback, solution (chỉ khi kết thúc item) |
| interactiveFinish | session_id | accuracy, correct, total, reason |

Tất cả action yêu cầu token học sinh hợp lệ. Đáp án không được gửi trong `interactiveNext`; việc chấm diễn ra phía Apps Script. Mỗi hoạt động có tối đa 2 lượt thử.

## 6. Sheets
- `InteractiveItems`: ngân hàng nội dung và answer_key phía máy chủ.
- `InteractiveAttempts`: từng lượt trả lời, loại lỗi, thời gian và việc sử dụng gợi ý.
- `SkillEvidence`: tổng hợp bằng chứng cuối cùng theo học sinh/kỹ năng.
- `InteractiveSessions`: tổng kết phiên.
- `AdaptiveQueue`: nhật ký lựa chọn hoạt động của TN1.

## 7. Bảo vệ dữ liệu
- Chỉ dùng mã học sinh hiện có; không thêm trường thông tin định danh.
- Không gửi answer_key trong payload lấy hoạt động.
- Backend kiểm tra token và quyền sở hữu phiên trước khi chấm.
- Lưu đáp án học tập ở dạng JSON, không lưu dữ liệu nhạy cảm ngoài mục tiêu nghiên cứu.
