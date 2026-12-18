# Từ điển dữ liệu AEL Research 2.5.6

Tài liệu được đối chiếu với `Code.gs` 2.5.6 do nhóm cung cấp. Các header dưới đây là schema backend khai báo; workbook mẫu có thể có thêm các sheet quản trị/nghiên cứu riêng.

## Sheet vận hành chính
- `Students(id, cls, grp, created, pinhash, salt)`: mã nghiên cứu, lớp, nhóm, thời điểm tạo, PIN hash và salt.
- `Events(ts, id, cls, grp, type, item, value, extra, ver)`: sự kiện học tập và phiên bản backend.
- `Items(ts, id, grp, item, skill, level, ok, mode, score, ans)`: kết quả từng câu.
- `Bank(id, batch, level, skill, type, data, ts)`: ngân hàng học liệu.
- `Batches(batch, name, kind, count, active, ts, code)`: nhóm học liệu.
- `Lessons(id, batch, level, title, data, ts)`: bài học/hội thoại được lưu.
- `Recs(ts, id, grp, level, skill, score, why, ver, src)`: lịch sử đề xuất đang vận hành.
- `RecCompare(ts, comparison_id, id, grp, level, skill, baseline_score, candidate_score, baseline_rank, candidate_rank, confidence, baseline_top, candidate_top, algorithm_version)`: nhật ký đối chiếu A/B shadow, 14 cột.
- `Speaking(ts, rater, id, round, pron, flu, vocab, task, total, note)`: rubric Nói.
- `Writing(ts, id, grp, level, prompt, text, words, ai, essay_id)`: bài viết.
- `WritingScores(ts, rater, id, round, task, vocab, gram, coh, total, note, essay_id)`: phiếu chấm Viết liên kết bằng `essay_id`.
- `AI_Log(ts, id, grp, role, model, prompt, response, flag)`: log vận hành AI; cần hạn chế quyền truy cập và tránh dữ liệu định danh.
- `AITeacher(ts, id, days, risk, level, stats, summary, src)`: dữ liệu phân tích/hỗ trợ giáo viên.
- `Diary`: nhật ký nghiên cứu theo schema backend.

Các sheet khác có trong workbook mẫu (ví dụ `ResearchGroups`, `Skills`, `SkillLevels`, `SystemConfig`, `ConsentTracker`, các bảng `AEL_*`, `VideoJobs`, `VideoAssets`) cần được giữ nguyên nếu đang được quy trình của nhóm sử dụng. Không xóa sheet chỉ vì không nằm trong danh sách header vận hành ở trên.

## Đối chiếu thuật toán
- A (baseline) giữ vai trò tạo đề xuất đang vận hành.
- B (candidate) tính điểm shadow và ghi vào `RecCompare`.
- `algorithm_version` ghi phiên bản thuật toán candidate.
- Bảng xuất `AEL_RecommendationComparison` được tạo qua chức năng xuất; không phải sheet bắt buộc phải tạo thủ công trước.

## Bài đánh giá và giới hạn diễn giải
Các form pre/post/late, rubric Speaking/Writing và cách quy đổi điểm cần tuân theo cấu hình thực tế của nghiên cứu. Không coi form tương đương về psychometric nếu chưa có kiểm định. `MAX_LEVEL = 3`; không mô tả Level 4–5 là tính năng đã hoàn thiện nếu chưa được xác minh.

## Bảo vệ dữ liệu
Không đưa tên thật, email, số điện thoại, mã định danh trực tiếp, PIN hash/salt hoặc bí mật xác thực vào bảng xuất nghiên cứu hay repository công khai. Tách bảng ghép mã khỏi dữ liệu phân tích và giới hạn quyền truy cập.


## AEL 2.5.7 Interactive sheets
See `INTERACTIVE_LEARNING_SPEC_2.5.7.md` for exact headers and semantics of `InteractiveItems`, `InteractiveAttempts`, `SkillEvidence`, `InteractiveSessions`, and `AdaptiveQueue`.


## AEL 2.5.8 additions
- `Orientation(ts, student_id, grp, step, status, version)`: shared onboarding state; does not contain Mini Challenge answers.
- `AdaptationHistory(ts, student_id, grp, source, mode, level, focus_skill, item_ids, reason, algorithm_version)`: explainable record of activity selection; not a validated efficacy measure.
- Individual Growth uses `Events` quiz records by round, `Speaking` and `WritingScores` by round. It does not replace these source records with a new score table.


## 2.6.0 – Students (9 cột)
`id, cls, grp, created, pinhash, salt, consent (Y hoặc trống), consent_at (yyyy-MM-dd + số phiếu), status (trống hoặc withdrawn)`. Export `Students` có thêm 3 cột cuối, không có pinhash/salt. Mã bắt đầu bằng DEMO hoặc TEST không bao giờ được tính vào số liệu nghiên cứu.
