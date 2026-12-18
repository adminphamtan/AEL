# Báo cáo kiểm thử AEL Research 2.5.6

Ngày kiểm tra: 08/12/2026.

## Kết quả kiểm thử mock đã chạy
- `node tests/t1.cjs backend/Code.gs`: 78 đạt.
- `node tests/ael25.cjs backend/Code.gs`: 17 đạt.
- `node tests/dialogue.cjs backend/Code.gs`: 7 đạt.
- Tổng: 102 kiểm thử mock đạt.
- `node --check` trên bản sao `.js` của `Code.gs`: đạt.

## Phần chưa xác minh
- Browser E2E (`e2e2.cjs`, `e3.cjs`) không chạy được trong môi trường này vì thiếu package Playwright.
- Chưa triển khai trực tiếp Apps Script/Google Sheets production; chưa xác minh quyền và dữ liệu thực tế.
- Chưa live-test luồng tạo sheet `RecCompare` và bảng xuất `AEL_RecommendationComparison` trên Google Sheets thật.
- Thuật toán B là candidate ở shadow mode; các hệ số 6 và 0.25 chưa được hiệu chuẩn.
- Chưa có dữ liệu học sinh thật để kết luận A hay B tốt hơn.

## Kết luận
Bản mã vượt qua 102 kiểm thử mock và kiểm tra cú pháp. Đây chưa phải xác nhận production-ready. Cần sao lưu Google Sheet, triển khai staging và kiểm tra live các luồng TN1, TN2, ĐC, đối chiếu A/B và xuất dữ liệu trước khi dùng trong nghiên cứu chính thức.
