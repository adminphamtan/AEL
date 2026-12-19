# Quy trình học liệu giáo viên – AEL 2.7.3

1. Giáo viên đăng nhập `/staff.html`.
2. Chọn tab **Học liệu**, chọn lớp mình phụ trách.
3. Tải tệp TXT/MD (tối đa 200 KB) hoặc dán nội dung theo định dạng AEL; chọn Bài học/Bài tập và nhập tiêu đề.
4. Lưu bản nháp. Backend kiểm tra nội dung bằng parser hiện có và chỉ nhận lớp thuộc giáo viên.
5. Giáo viên tự duyệt hoặc yêu cầu chỉnh sửa. Chỉ người gửi mới được thẩm định bản ghi của mình.
6. Hệ thống lưu dấu vết người gửi, lớp/nhóm, trạng thái, thời điểm và ghi chú.

**Giới hạn staging:** trạng thái “Đã tự duyệt” hiện là ghi nhận thẩm định chuyên môn trong sổ đăng ký; chưa đồng nghĩa học liệu đã được đưa vào giao diện học sinh. Chưa tích hợp phát hành lớp-cụ-thể để tránh ảnh hưởng thiết kế TN1/TN2/ĐC. Không sử dụng cho dữ liệu học sinh thật cho đến khi hoàn tất kiểm thử và rà soát bảo mật.
