# AEL Research 2.5.6 – Research Validation

## Mục tiêu
Giữ nguyên nền tảng 2.5.5, bổ sung chế độ đối chiếu song song thuật toán đề xuất A/B để phục vụ nghiên cứu.

## Điểm mới
- Thuật toán A (Baseline) giữ nguyên công thức 2.5.5: Score = 0.5G + 0.2R + 0.1P + 0.2E. Đây vẫn là thuật toán vận hành TN1.
- Thuật toán B (Research Candidate) điều chỉnh thành phần nhu cầu G theo độ tin cậy dữ liệu: confidence = n/(n+6); adjustedNeed = G×confidence + 0.25×(1−confidence). Các thành phần R/P/E và trọng số tổng hợp giữ nguyên.
- Bổ sung sheet `RecCompare`, ghi điểm, thứ hạng, độ tin cậy và kỹ năng đứng đầu của cả hai thuật toán tại mỗi phiên bắt đầu luyện tập thích ứng TN1.
- Bổ sung bảng xuất nghiên cứu `AEL_RecommendationComparison`.
- Thuật toán B chạy ở chế độ shadow, không thay đổi bài học học sinh nhận được. Giáo viên và nhóm nghiên cứu có thể xem xét trước khi quyết định có triển khai B trong một nghiên cứu tiếp theo hay không.

## Lưu ý khoa học
- Hệ số 6 và giá trị 0.25 là tham số thiết kế ứng viên, chưa được hiệu chuẩn hay kiểm định. Không mô tả thuật toán B là tốt hơn A trước khi có dữ liệu.
- So sánh A/B trong bản này là so sánh đầu ra trên cùng một hồ sơ dữ liệu (shadow comparison), không phải thử nghiệm tác động học tập giữa hai nhóm.
- Không thay đổi thiết kế TN1/TN2/ĐC, rubric, điểm chính thức hoặc cách xếp Level.
- Dữ liệu `RecCompare` chỉ ghi mã nghiên cứu, không ghi prompt AI hay nội dung tự do.

## Tương thích
- Không xóa hoặc đổi tên sheet cũ. `RecCompare` được tạo tự động khi phiên luyện thích ứng TN1 đầu tiên chạy sau khi cập nhật.
- `Recs` và toàn bộ luồng đề xuất đang hoạt động giữ nguyên.
