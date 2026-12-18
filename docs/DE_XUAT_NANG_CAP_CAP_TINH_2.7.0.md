# Đề xuất nâng cấp AEL Research cho Cuộc thi KHKT cấp tỉnh (bản 2.7.0)

Cơ sở: Công văn Sở GDĐT Điện Biên (HD Cuộc thi KHKT 2026–2027), Công văn 7292/BGDĐT-GDPT (15/10/2026), Thông tư 84/2026/TT-BGDĐT (Điều 4, 14, 15, 16, 27), Phụ lục V, VI, VII. Ngày lập: 18/12/2026.

## 1. Mốc thời gian bắt buộc
| Mốc | Nội dung |
|---|---|
| 20/12/2026 | Báo cáo tổng kết NCKH cấp cơ sở và đăng ký dự thi gửi Sở (mục V.2 công văn). Mục III ghi hạn gửi hồ sơ qua email là 22/12/2026. Hai ngày khác nhau trong cùng văn bản: nên nộp trước 20/12. |
| 25/12/2026 | Hoàn thành tuyển chọn cấp cơ sở. |
| 30/12/2026 | Hết thời gian nghiên cứu (tối đa 01 năm tính đến ngày này). Dữ liệu thu sau ngày này không đưa vào kết quả dự thi (Điều 4.2 TT84). |
| 06–08/01/2027 | Cuộc thi cấp tỉnh. Ngày 1: trưng bày poster 7h30–11h00, nộp 08 bản báo cáo 7h30–9h00; ngày 3 chọn dự án đi quốc gia. |
| 15/01/2027, 24–26/02/2027 | Hạn đăng ký và thời gian Cuộc thi quốc gia (tối đa 03 dự án của tỉnh). |

Chấm điểm cấp tỉnh: Hồ sơ 45 điểm (Câu hỏi nghiên cứu 10, Thiết kế và phương pháp 15, Thu thập, phân tích, giải thích dữ liệu 20) + Dự án 55 điểm (Sáng tạo và tác động 20, Trình bày và phỏng vấn 35, bằng tiếng Việt). Chỉ xếp giải khi từ 50 điểm.

## 2. Đánh giá thẳng thắn hiện trạng
1. **Cửa sổ dữ liệu thật chỉ còn khoảng 12 ngày** (từ khi bật dữ liệu thật đến 30/12). Kiểm tra trước, sau và trễ (sau 6 tuần) không thể hoàn tất. Vì vậy hồ sơ không nên tuyên bố "chứng minh hiệu quả". Cách định vị đúng và vẫn đạt điểm: **nghiên cứu phát triển và thử nghiệm khả dụng** một hệ thống học thích ứng giám sát được, kèm thử nghiệm nhỏ có đồng thuận.
2. **Tiêu chí 20 điểm "thu thập, phân tích dữ liệu"** cần số liệu thật, dù ít. Gợi ý chỉ số làm được trong 12 ngày: tỉ lệ hoàn thành bài xếp Level, số buổi luyện và độ chính xác theo Level, độ ổn định xếp Level (so với đánh giá của giáo viên), thang SUS về khả dụng, số cảnh báo giám sát và tỉ lệ giáo viên thấy hữu ích, độ tin cậy nội bộ của bài kiểm tra 10 câu (nếu đủ mẫu). Báo cáo rõ cỡ mẫu và giới hạn.
3. **Thủ tục đạo đức bắt buộc trước khi thu dữ liệu thật** (Điều 4.4b, Phụ lục IV, V.2): ý kiến bằng văn bản của chuyên gia không phải người hướng dẫn, phê duyệt và đánh giá rủi ro của nhà trường, phiếu đồng ý của phụ huynh và học sinh (mẫu có trong `CONSENT_TEMPLATES_2.6.md`). Thiếu một trong các giấy này, không bật dữ liệu thật.
4. **Phụ lục V (nhật ký) và VI (khai báo AI)**: nhật ký điện tử có chuỗi băm SHA-256 và nhắc xác nhận hằng tháng; không được ghi ngược cho các tháng chưa làm (hệ thống đánh dấu mục ghi muộn). Phụ lục VI phải khai trung thực mọi công cụ AI dùng để viết mã, soạn học liệu, tạo hình ảnh hoặc dịch (Điều 15.2); Điều 15.3d cấm dùng AI làm thay phần nghiên cứu cốt lõi. Nhóm tác giả phải tự giải thích được thuật toán, mã nguồn và số liệu khi phỏng vấn.
5. **Poster và báo cáo** (Phụ lục VII, công văn Sở): không ghi tên trường hay học sinh, không mã QR hoặc đường link, không logo, ảnh không có mặt người; mọi hình, biểu đồ, ảnh chụp màn hình đều có chú thích nguồn (ví dụ "Ảnh chụp màn hình do học sinh tự thực hiện"). Poster điện tử PDF 04 trang ≤ 20 MB. Báo cáo ≤ 15 trang A4, Times New Roman 13, lề 3/2/2/2 cm, không ghi thông tin đơn vị và thí sinh.
6. **Ngôn ngữ trình bày**: cấp tỉnh trình bày bằng tiếng Việt. Bản song ngữ chỉ cần nếu vào vòng quốc gia hoặc quốc tế; ưu tiên một bản tiếng Việt chuẩn.
7. **Ảnh chụp trong hồ sơ cũ** (dashboard có "dữ liệu DEMO") phải thay bằng ảnh từ hệ thống thật, đã che mã học sinh nếu cần.

## 3. Tính mới cần nhấn mạnh trước hội đồng (đã đối chiếu sản phẩm hiện có)
Hồ sơ bốn kỹ năng kèm độ tin cậy dữ liệu; công thức đề xuất mở, giáo viên điều chỉnh được; thiết kế đối chứng ba nhóm tích hợp sẵn và xuất dữ liệu ẩn danh; giám sát tự học có trách nhiệm (Giáo viên AI chỉ đọc tín hiệu số, chặn dán, nhật ký băm). **Bản 2.7.0 thêm điểm mới về tổ chức triển khai ở trường: quản trị cấp mã giáo viên, giáo viên tự tạo lớp và mã học sinh, theo dõi theo lớp, dữ liệu phân quyền theo giáo viên.** Phần chưa bằng sản phẩm thương mại: chấm phát âm chuyên sâu, quy đổi CEFR, quy mô người dùng. Nên nói rõ khi bị hỏi.

## 4. Nâng cấp đã làm trong 2.7.0
Xem `CHANGELOG_2.7.0.md`. Tóm tắt: tài khoản quản trị và giáo viên (mật khẩu băm, khóa tạm khi sai), lớp tự sinh mã và tự cân bằng nhóm TN1/TN2/ĐC theo lớp, mã học sinh dạng `<mã lớp>-NN` kèm nhãn riêng (không họ tên), đồng thuận và cấp PIN theo lớp, bảng theo dõi lớp, dòng thời gian từng học sinh, xuất CSV lớp, phân quyền dữ liệu theo giáo viên, bỏ toàn bộ cơ chế dữ liệu demo.

## 5. Việc nên làm tiếp (theo thứ tự ưu tiên)
1. (Trước 20/12) Hoàn thiện hồ sơ giấy: Phụ lục I, II, IV (kèm ý kiến chuyên gia), V, VI, báo cáo ≤ 15 trang, kế hoạch nghiên cứu được hiệu trưởng phê duyệt.
2. Triển khai bản 2.7.0 lên Apps Script và Cloudflare thật theo `GO_LIVE_2.7.md`, tự chạy một vòng thử với 2 tài khoản giáo viên.
3. Sau khi có đủ giấy đồng ý: tạo lớp, mã học sinh, cấp PIN, chạy thử nghiệm khả dụng đến 30/12. Ghi nhật ký nghiên cứu mỗi ngày làm việc.
4. Làm poster 4 trang và poster in theo Phụ lục VII; thay ảnh demo bằng ảnh thật.
5. Luyện phỏng vấn: mỗi thành viên giải thích được công thức đề xuất, quy tắc thích ứng, thiết kế ba nhóm, các giới hạn và vì sao chưa kết luận hiệu quả.
6. Sau cấp tỉnh (nếu được chọn): kéo dài thu thập kiểm tra trước, sau, trễ để đủ cỡ mẫu cho vòng quốc gia (tính đến thời hạn kết thúc nghiên cứu mà Bộ quy định).
