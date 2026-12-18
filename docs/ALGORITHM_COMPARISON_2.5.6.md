# Đặc tả thuật toán đối chiếu A/B – AEL 2.5.6

## A. Baseline (A)
Giữ nguyên 2.5.5: `Score = 0.5G + 0.2R + 0.1P + 0.2E`. G là mức thiếu hụt ước lượng từ kết quả luyện; R là mức liên quan mục tiêu giao tiếp; P là khả năng có học liệu phù hợp; E là độ lâu chưa luyện. Sắp xếp ưu tiên học liệu khả thi trước, sau đó theo điểm.

## B. Research Candidate (B)
Với mỗi kỹ năng, lấy `n` là số quan sát luyện tập được thuật toán A dùng. Tính:
- `confidence = min(1, max(0, n/(n+6)))`
- `adjustedNeed = G × confidence + 0.25 × (1-confidence)`
- `CandidateScore = 0.5 × adjustedNeed + 0.2R + 0.1P + 0.2E`

Thứ tự vẫn ưu tiên học liệu khả thi trước, sau đó theo CandidateScore. Giá trị 6 và 0.25 được chọn làm tham số khởi đầu để kiểm tra ảnh hưởng của độ tin cậy; chưa có bằng chứng để coi là tối ưu.

## C. Chỉ số đối chiếu
- Tỷ lệ đồng thuận kỹ năng đứng đầu A/B.
- Chênh lệch thứ hạng của từng kỹ năng.
- Chênh lệch điểm A/B.
- Mức confidence theo số quan sát.
- Số trường hợp hai thuật toán khác kỹ năng ưu tiên.

## D. Phạm vi diễn giải
Bản 2.5.6 ghi kết quả B ở chế độ shadow; học sinh TN1 vẫn nhận đề xuất A. Vì vậy, dữ liệu này cho biết hai thuật toán có khác nhau về khuyến nghị hay không, không chứng minh thuật toán B giúp học tốt hơn. Nếu nhóm muốn kiểm tra hiệu quả học tập của B, cần thiết kế giai đoạn nghiên cứu tiếp theo, phân nhóm và phê duyệt quy trình trước khi can thiệp.
