# AEL 2.8.1-rc1 — Research Candidate

**Trạng thái:** bản ứng viên nội bộ, kế thừa chức năng AEL 2.8.0 staging. Đây chưa phải bản production và chưa được xác nhận triển khai trên Apps Script/Google Sheets/Cloudflare thật.

## Phạm vi thay đổi trong gói này
- Đồng bộ định danh phiên bản backend thành `ael-2.8.1-rc1`.
- Bổ sung tài liệu kiểm thử, hướng dẫn phân biệt dữ liệu kiểm thử và dữ liệu nghiên cứu, checklist đối chiếu hồ sơ.
- Không thay đổi thuật toán thích ứng, cấu trúc nghiệp vụ, quyền truy cập hoặc luồng dữ liệu học sinh.
- Không tự tạo dữ liệu học sinh, nhóm nghiên cứu, điểm trước/sau hay kết quả khảo sát.

## Kết quả kiểm thử lại trong môi trường hiện tại
- `tests/ael27.cjs backend/Code.gs`: 39/39 đạt.
- `tests/content_workflow_273.cjs backend/Code.gs`: 8/8 đạt.
- `tests/ael28.cjs backend/Code.gs`: 13/13 đạt.
- `tests/e6.cjs`: chưa chạy được do môi trường không có thư viện `playwright`.
- Chưa kiểm thử trên dịch vụ Google Apps Script, Google Sheets và Cloudflare thật.

## Cảnh báo triển khai
1. Chỉ triển khai trên bản sao staging độc lập và Google Sheet thử nghiệm đã sao lưu.
2. Kiểm tra `frontend/js/config.js` và thay `API_URL` bằng URL của deployment staging riêng trước khi chạy. Không mặc định URL hiện tại là staging an toàn.
3. Không nhập dữ liệu học sinh thật khi chưa hoàn tất phê duyệt, thông báo/đồng ý cần thiết và rà soát điều khoản dịch vụ bên thứ ba.
4. Không sử dụng dữ liệu mock/demo làm dữ liệu nghiên cứu.
5. `2.8.1-rc1` chỉ là nhãn ứng viên kỹ thuật; trước khi phát hành chính thức phải chạy kiểm thử tích hợp và rà soát bảo mật.

## Giới hạn còn tồn tại
- Cơ chế băm mật khẩu giáo viên hiện tại cần được nâng cấp bằng KDF chuyên dụng trước khi mở rộng triển khai.
- Token phía trình duyệt và các điểm sử dụng `innerHTML` cần được rà soát XSS; CSP chưa được cấu hình đầy đủ.
- Chưa có kiểm thử trình duyệt tự động trong môi trường hiện tại.
- Chưa có dữ liệu thực nghiệm học sinh; không được kết luận hiệu quả học tập.

### Hotfix 21/12/2026 – nhập bài tập Word
Bộ phân tích trắc nghiệm hiện nhận cả hai kiểu: (1) có nhãn `Câu hỏi:`; (2) văn bản câu hỏi đặt trực tiếp dưới `#n [TRẮC NGHIỆM]`. Các đoạn văn liên tiếp trước phương án A–F được ghép thành nội dung câu hỏi. Xem `tests/content_word_parser_281.cjs`.
