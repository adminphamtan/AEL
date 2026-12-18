# AEL 2.7.0 – Đa giáo viên, lớp, mã học sinh; bỏ dữ liệu demo (18/12/2026)

## Backend (Code.gs, VER ael-2.7.0)
- **Tài khoản**: `ADMIN` (khóa `ADMIN_KEY`; nếu chưa đặt thì dùng `TEACHER_KEY` cũ) và giáo viên `GV001…`. Quản trị tạo giáo viên bằng `t_create` (mật khẩu 8 ký tự ngẫu nhiên, chỉ hiện một lần, lưu băm SHA-256 có muối), `t_reset`, `t_status` (khóa/mở, token đang dùng mất hiệu lực ngay). Giáo viên tự đổi mật khẩu `t_passwd`. Đăng nhập `tlogin` khóa 10 phút sau 5 lần sai; token phiên 12 giờ, ký HMAC, tách biệt với token học sinh.
- **Lớp**: `class_create` (mã lớp tự sinh `L????`; nhóm TN1/TN2/ĐC tự cân bằng theo số lớp, giáo viên không tự chọn), `class_list`, `class_close`; quản trị `class_assign` (gán lớp cũ hoặc chuyển giáo viên), `class_setgroup` (chỉ khi lớp chưa có hoạt động).
- **Mã học sinh**: `stu_gen` tạo `<mã lớp>-NN` (tối đa 60 mã mỗi lần, 80 mỗi lớp); nhãn riêng của giáo viên (không email/số điện thoại); `stu_label`.
- **Theo dõi**: `class_board` (một lượt đọc dữ liệu, tổng hợp trạng thái, buổi luyện, Level, độ chính xác, kiểm tra trước/sau/trễ, mức nhắc của Giáo viên AI), `student_timeline`, `class_export` (CSV).
- **Phân quyền dữ liệu**: giáo viên chỉ truy cập học sinh có `tid` của mình (students, student, note, pin, setlevel, consent, issuepin, resetpin, withdraw, writings, wrate, speak, aiteacher, stats). Nội dung học liệu, mở đợt kiểm tra, trọng số, phân tích, chất lượng dữ liệu, xuất AEL_*, nhật ký chỉ quản trị, để mọi lớp dùng cùng kho bài.
- Bảng mới: `Teachers`, `Classes`; `Students` thêm cột `tid`, `label`. Bảng cũ tự mở rộng tiêu đề.
- **Bỏ demo**: xóa `seedDemo`, `clearDemo`, tham số `demo`; `isTest` chỉ còn tiền tố `TEST` cho kiểm thử mã nguồn.
- Học sinh đăng nhập chỉ cần mã + PIN (không nhập lớp).

## Frontend
- Mới: `staff.html` (quản trị: giáo viên, lớp; giáo viên: lớp và mã học sinh, đồng thuận, PIN, in thẻ, theo dõi lớp, chi tiết học sinh, đổi mật khẩu).
- `login.html`: bỏ ô lớp, thêm liên kết dành cho giáo viên. `teacher.html`: bỏ ô dữ liệu minh họa; vẫn dùng cho công cụ nghiên cứu của quản trị.

## Kiểm thử (mô phỏng Apps Script bằng Node và Chromium)
t1 79, ael25 17, ael258, dialogue 7, interactive, ael26 22, **ael27 37 (mới)**, e4 11, **e5 12 (mới)**: 0 lỗi. Xem TEST_REPORT_2.7.0.md.
