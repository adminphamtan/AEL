# AEL Research 2.5.6 – Documentation

Bộ tài liệu này được chuẩn hóa theo `Code.gs` 2.5.6 do nhóm cung cấp.

## Tài liệu vận hành chính
- `DEPLOYMENT.md`: nâng cấp từ 2.5.5 và triển khai staging 2.5.6.
- `GO_LIVE_CHECKLIST.md`: checklist trước khi vận hành.
- `DATA_DICTIONARY.md`: schema và ý nghĩa dữ liệu, gồm `RecCompare`.
- `ALGORITHM_COMPARISON_2.5.6.md`: đặc tả so sánh thuật toán A/B.
- `CHANGELOG_2.5.6.md`: lịch sử thay đổi phiên bản.
- `TEST_REPORT_2.5.6.md`: kết quả mock test và các giới hạn chưa live-test.
- `RESEARCH_DATA_PROTOCOL.md`: nguyên tắc dữ liệu nghiên cứu.

## Tài liệu lịch sử
Tài liệu gắn phiên bản 2.5.2–2.5.5 được giữ để bảo toàn lịch sử. Các hướng dẫn cài đặt cũ được đổi tên có hậu tố `ARCHIVE`; không dùng chúng để triển khai 2.5.6.

## Trạng thái kiểm thử
Báo cáo 2.5.6 ghi nhận 102 mock tests và kiểm tra cú pháp đạt; chưa xác minh live trên Apps Script/Google Sheets/Cloudflare/Gemini. Không diễn giải trạng thái này là production-ready.

## Ghi chú thuật toán
A tiếp tục là thuật toán vận hành. B là candidate chạy shadow; không thay đổi đề xuất học sinh nhận. Tham số B chưa được hiệu chuẩn và không có kết luận B tốt hơn A.
