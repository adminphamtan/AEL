# AEL 2.8.0 (staging) – Trang quản trị của giáo viên

## Thay đổi
- Trang chủ 4 thẻ: Tổng quan · Lớp học · Studio học liệu · Nghiên cứu (giáo viên); quản trị: Giáo viên · Lớp học · Nghiên cứu · Công cụ nghiên cứu.
- Tổng quan (`staff_overview`): số lớp, học sinh, hoạt động 7 ngày, bài viết chưa chấm, học liệu nháp/đang phát hành; danh sách học sinh cần chú ý (đèn đỏ/vàng hoặc chưa vào học ≥ 7 ngày); hoạt động gần đây. Chỉ trong phạm vi lớp của giáo viên.
- Studio học liệu: tải Word (.docx)/PDF/TXT/MD ≤ 5 MB, tự đọc và xem trước (đếm theo dạng câu hỏi, lỗi, cảnh báo); liên kết tải tệp mẫu. Quy trình nháp → duyệt → phát hành giữ nguyên.
- Theo dõi học sinh: kỹ năng, hoạt động theo ngày, câu luyện gần đây, gợi ý hệ thống, chấm viết/nói theo rubric.
- Nhận xét & ghim: ghi chú nội bộ hoặc "Hiển thị cho học sinh" (`note` + `visible`, loại `feedback`); ghim kỹ năng, đặt Level (chỉ TN1). Học sinh TN1/TN2 thấy nhận xét ở trang chủ (`my_feedback`, không lộ mã giáo viên).
- Nhóm ĐC: chỉ ghi chú nội bộ, máy chủ từ chối nhận xét hiển thị (giữ toàn vẹn thiết kế nghiên cứu).

## Kiểm thử (môi trường giả lập Apps Script + Playwright, dữ liệu tổng hợp)
- ael27 39/39 · content_workflow_273 8/8 · ael28 13/13 · e6 (giao diện) 13/13, không lỗi console.
- `e5.cjs`, `t1.cjs`, `ael26.cjs` là kiểm thử cũ, không còn phù hợp mô hình 2.7.
## Chưa kiểm thử / hạn chế
- Chưa chạy trên Apps Script, Google Sheets và Cloudflare thật.
- Đọc DOCX/PDF cần tải JSZip/pdf.js từ CDN (cần Internet); chưa thử với tệp thật trên trình duyệt; PDF dạng ảnh quét không đọc được.
- Chưa có trình soạn từng câu bằng giao diện; soạn theo tệp mẫu.
- Chỉ dùng dữ liệu tổng hợp ở staging; học sinh thật cần nhà trường duyệt và phiếu đồng ý.
