# AEL Research 2.5.6 – Checklist triển khai staging và vận hành

## A. Trước khi nâng cấp
- [ ] Sao lưu Google Sheets hiện tại và mã nguồn Apps Script.
- [ ] Xác nhận backend có `VER = ael-2.5.6`.
- [ ] Xác nhận `RESEARCH_ALGO = confidence-shadow-1.0`.
- [ ] Rà soát Code.gs để không có API key, mật khẩu hoặc token ghi cứng.
- [ ] Xác nhận quyền truy cập Sheet, Apps Script, Drive và Cloudflare.

## B. Nâng cấp
- [ ] Giữ nguyên Google Sheets hiện tại; không xóa dữ liệu 2.5.5.
- [ ] Cập nhật toàn bộ Code.gs 2.5.6 trong Apps Script đang gắn với bảng tính.
- [ ] Kiểm tra Script Properties: `TEACHER_KEY`, `DIARY_KEY` nếu dùng Diary, `GEMINI_KEY` nếu dùng Gemini.
- [ ] Tạo phiên bản triển khai Web App mới; cập nhật frontend URL nếu cần.
- [ ] Không thay đổi tùy tiện tên sheet hoặc thứ tự cột vận hành.

## C. Kiểm tra chức năng
- [ ] Đăng nhập giáo viên và tài khoản học sinh thử.
- [ ] Kiểm tra phân nhóm TN1/TN2/ĐC bằng mã thử, không dùng hồ sơ học sinh thật để debug.
- [ ] Kiểm tra bài đánh giá, bài luyện, Speaking, Writing và `essay_id`.
- [ ] Kiểm tra Diary và quyền ghi/xem nhật ký.
- [ ] Kiểm tra xuất các bảng AEL_* và xác nhận nhóm DEMO được xử lý theo cấu hình.
- [ ] Thực hiện một phiên luyện thích ứng TN1 bằng mã thử.
- [ ] Xác nhận `RecCompare` được tạo/ghi đúng 14 cột.
- [ ] Kiểm tra các hàng `RecCompare` có `algorithm_version = confidence-shadow-1.0`.
- [ ] Xác nhận học sinh vẫn nhận đề xuất từ A; B chỉ được ghi để đối chiếu.
- [ ] Kiểm tra export tạo `AEL_RecommendationComparison` với đúng các trường dự kiến.

## D. Điều kiện trước nghiên cứu chính thức
- [ ] Hoàn tất pilot và xử lý lỗi nội dung/kỹ thuật.
- [ ] Có phê duyệt/ý kiến chuyên môn cần thiết và đồng thuận phù hợp.
- [ ] Có quy trình mã hóa, phân quyền, sao lưu và xử lý yêu cầu rút lui.
- [ ] Có quy trình chấm Speaking/Writing và hướng dẫn giám khảo.
- [ ] Ghi phiên bản phần mềm, ngày triển khai và minh chứng kiểm thử.
- [ ] Không gộp dữ liệu DEMO/pilot vào phân tích chính thức nếu thiết kế nghiên cứu không quy định.

**Không đánh dấu hoàn thành nếu chưa có minh chứng. Checklist này không thay thế kiểm thử live trên tài khoản nhà trường.**
