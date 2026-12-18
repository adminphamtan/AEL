# AEL Research 2.5.5

## Thay đổi
- Tách chức năng chấm bài viết thành tab riêng “Chấm bài viết”, không còn nằm trong tab “Chấm nói”.
- Mỗi bài viết có `essay_id` duy nhất. Bài cũ được cấp ID ổn định khi giáo viên tải danh sách.
- Phiếu `WritingScores` lưu `essay_id`; máy chủ kiểm tra mã học sinh phải khớp với bài được chọn trước khi lưu điểm.
- Bổ sung trạng thái số phiếu chấm, ô nhận xét giáo viên và tải lại danh sách sau khi lưu.
- Giữ nguyên thang rubric 4 tiêu chí, mỗi tiêu chí 0–5, tổng quy đổi 0–100; giáo viên vẫn là người quyết định điểm chính thức.

## Lưu ý tương thích
- Hai cột `essay_id` được bổ sung ở cuối sheet `Writing` và `WritingScores`; không xóa dữ liệu cũ.
- Lần đầu mở danh sách bài viết sau khi cập nhật, hệ thống sẽ cấp ID cho các bài cũ chưa có ID.
