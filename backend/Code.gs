/* =====================================================================
   HỆ THỐNG HỌC TIẾNG ANH THÍCH ỨNG BẰNG AI – MÁY CHỦ (Google Apps Script)
   Phiên bản ael-2.7.4 (staging: hợp nhất không gian làm việc giáo viên – nền tảng). Nền tảng kế thừa 2.7.2. (staging: danh sách nghiên cứu + đồng thuận + rút lui + phân tích). Script phải tạo từ Google Sheet (Extensions → Apps Script).
   Script properties: ADMIN_KEY (bắt buộc cho quản trị), REQUIRE_ROSTER ('0' chỉ để thử; mặc định bật), DIARY_KEY (nếu dùng nhật ký), GEMINI_KEY/MODEL (tùy chọn)
   Mọi việc chấm điểm, xếp Level, chọn bài đều chạy ở máy chủ.
   ===================================================================== */
const VER = 'ael-2.8.0-staging';
const RESEARCH_ALGO = 'confidence-shadow-1.0';
const P = PropertiesService.getScriptProperties();
const DAY = 86400000;
const KEYS = ['pre', 'post', 'late'];
const GROUPS = ['TN1', 'TN2', 'DC'];
const MAX_LEVEL = 3; // Level 4–5 đang nâng cấp

/* ---------- Sheets ---------- */
function ss() { const s = SpreadsheetApp.getActive(); if (!s) throw 'Script phải được tạo từ Google Sheet (Extensions → Apps Script)'; return s; }
function sh(n, h) {
  const S = ss(); let s = S.getSheetByName(n);
  if (!s) { s = S.insertSheet(n); s.appendRow(h); }
  else if (s.getLastColumn() < h.length) s.getRange(1, 1, 1, h.length).setValues([h]);
  return s;
}
const EV = () => sh('Events', ['ts', 'id', 'cls', 'grp', 'type', 'item', 'value', 'extra', 'ver']);
const ST = () => sh('Students', ['id', 'cls', 'grp', 'created', 'pinhash', 'salt', 'consent_legacy', 'consent_legacy_at', 'status', 'tid', 'label', 'parent_consent', 'parent_consent_at', 'parent_form_ref', 'student_assent', 'student_assent_at', 'student_form_ref']);
const TCH = () => sh('Teachers', ['tid', 'name', 'pwhash', 'salt', 'role', 'status', 'created', 'created_by', 'last_login', 'note', 'session_epoch']);
const CLS = () => sh('Classes', ['cid', 'name', 'tid', 'grp', 'status', 'created', 'year', 'grade']);
const IT = () => sh('Items', ['ts', 'id', 'grp', 'item', 'skill', 'level', 'ok', 'mode', 'score', 'ans']);
const BK = () => sh('Bank', ['id', 'batch', 'level', 'skill', 'type', 'data', 'ts']);
const BT = () => sh('Batches', ['batch', 'name', 'kind', 'count', 'active', 'ts', 'code']);
const CSUB = () => sh('ContentSubmissions', ['submission_id','teacher_id','teacher_name','class_id','group_code','kind','title','source_text','status','created_at','reviewed_at','version','note']);
const CVERS = () => sh('ContentVersions', ['submission_id','version','teacher_id','title','kind','source_text','status','saved_at','note']);
const CPUB = () => sh('ContentPublications', ['publication_id','submission_id','version','class_id','group_code','title','kind','published_at','published_by','active']);
const LES = () => sh('Lessons', ['id', 'batch', 'level', 'title', 'data', 'ts']);
const NT = () => sh('Notes', ['ts', 'id', 'type', 'value', 'by']);
const RC = () => sh('Recs', ['ts', 'id', 'grp', 'level', 'skill', 'score', 'why', 'ver', 'src']);
const RCOMP = () => sh('RecCompare', ['ts', 'comparison_id', 'id', 'grp', 'level', 'skill', 'baseline_score', 'candidate_score', 'baseline_rank', 'candidate_rank', 'confidence', 'baseline_top', 'candidate_top', 'algorithm_version']);
const WR = () => sh('Writing', ['ts', 'id', 'grp', 'level', 'prompt', 'text', 'words', 'ai', 'essay_id']);
const WRT = () => sh('WritingScores', ['ts', 'rater', 'id', 'round', 'task', 'vocab', 'gram', 'coh', 'total', 'note', 'essay_id']);
const AL = () => sh('AI_Log', ['ts', 'id', 'grp', 'role', 'model', 'prompt', 'response', 'flag']);
const AIT = () => sh('AITeacher', ['ts', 'id', 'days', 'risk', 'level', 'stats', 'summary', 'src']);
const DR = () => sh('Diary', ['ts', 'no', 'kind', 'date', 'phase', 'author', 'role', 'content', 'method', 'result', 'evidence', 'ref', 'prev', 'hash', 'place']);
const SPK = () => sh('Speaking', ['ts', 'rater', 'id', 'round', 'pron', 'flu', 'vocab', 'task', 'total', 'note']);
const VJ = () => sh('VideoJobs', ['job_id','batch','status','provider_id','status_url','video_url','captions_url','error','created','updated','title']);
const VA = () => sh('VideoAssets', ['asset_id','batch','title','video_url','captions_url','duration','created','active']);
// AEL 2.5.8 – onboarding chung và lịch sử giải thích điều chỉnh lộ trình.
const ORI = () => sh('Orientation', ['ts','student_id','grp','step','status','version']);
const ADH = () => sh('AdaptationHistory', ['ts','student_id','grp','source','mode','level','focus_skill','item_ids','reason','algorithm_version']);

function rows(s) { const n = s.getLastRow(); return n < 2 ? [] : s.getRange(2, 1, n - 1, s.getLastColumn()).getValues(); }
const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const T = v => new Date(v).getTime();
const evRow = (s, ty, item, value, extra) => [new Date(), s.id, s.cls, s.grp, ty, item == null ? '' : item, value == null ? '' : value, extra == null ? '' : extra, VER];

/* ---------- Bảo mật ---------- */
const hex = a => a.map(b => (b < 0 ? b + 256 : b).toString(16).padStart(2, '0')).join('');
const sha = t => hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8));
function secret() { let k = P.getProperty('SECRET'); if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); P.setProperty('SECRET', k); } return k; }
const sign = t => hex(Utilities.computeHmacSha256Signature(t, secret())).slice(0, 24);
function mkTok(id) { const b = id + '|' + (Date.now() + 12 * 3600 * 1000); return b + '|' + sign(b); }
function stu(d) {
  const id = String(d.id || '').trim().toUpperCase(), p = String(d.t || '').split('|');
  if (p.length != 3 || p[0] != id || sign(p[0] + '|' + p[1]) != p[2] || +p[1] < Date.now()) throw 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại';
  const r = rows(ST()).find(r => String(r[0]).toUpperCase() == id);
  if (!r) throw 'Không tìm thấy học sinh';
  gate(r);
  return { id: String(r[0]), cls: r[1], grp: r[2] };
}
/* ---------- AEL 2.7: quản trị, giáo viên, lớp và phạm vi dữ liệu ---------- */
const ADMIN_ID = 'ADMIN';
const adminKey = () => P.getProperty('ADMIN_KEY') || ''; // Không chấp nhận TEACHER_KEY làm khóa quản trị
const CH_PW = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // bỏ ký tự dễ nhầm: I, L, O, 0, 1
function rndStr(n, cs) { cs = cs || CH_PW; let o = ''; while (o.length < n) { const h = Utilities.getUuid().replace(/-/g, ''); for (let i = 0; i + 1 < h.length && o.length < n; i += 2) o += cs[parseInt(h.substr(i, 2), 16) % cs.length]; } return o; }
// Phiên có epoch phía máy chủ: đổi/đặt lại mật khẩu, khóa tài khoản hoặc đăng xuất
// sẽ tăng epoch và làm mất hiệu lực mọi token cũ của tài khoản đó.
const epochOf = r => Math.max(1, Number(r && r[10]) || 1);
const adminEpoch = () => Math.max(1, Number(P.getProperty('ADMIN_SESSION_EPOCH')) || 1);
const bumpTeacherEpoch = (sheet, rowIndex, currentRow) => sheet.getRange(rowIndex, 11, 1, 1).setValues([[epochOf(currentRow) + 1]]);
const mkStaffTok = (id, epoch) => { const b = 'T:' + id + '|' + (Date.now() + 4 * 3600 * 1000) + '|' + epoch; return b + '|' + sign(b); }; // phiên 4 giờ
function staffFromTok(t) { const p = String(t || '').split('|'); if (p.length != 4 || p[0].indexOf('T:') != 0 || sign(p.slice(0,3).join('|')) != p[3] || +p[1] < Date.now() || !/^\d+$/.test(p[2])) return null; return { id: p[0].slice(2), epoch: +p[2] }; }
function actor(d) { // trả về {role:'admin'|'teacher', tid}
  let ident;
  if (d.tt) { ident = staffFromTok(d.tt); if (!ident) throw 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại'; }
  else { const k = adminKey(); if (k && d.key === k) ident = { id: ADMIN_ID, epoch: adminEpoch() }; else throw 'Sai mã giáo viên'; }
  if (ident.id === ADMIN_ID) {
    if (ident.epoch !== adminEpoch()) throw 'Phiên đăng nhập đã bị thu hồi, hãy đăng nhập lại';
    return { role: 'admin', tid: ADMIN_ID, name: 'Quản trị' };
  }
  const r = rows(TCH()).find(x => String(x[0]) == ident.id);
  if (!r || String(r[5]) !== 'active') throw 'Tài khoản giáo viên không còn hoạt động';
  if (ident.epoch !== epochOf(r)) throw 'Phiên đăng nhập đã bị thu hồi, hãy đăng nhập lại';
  return { role: 'teacher', tid: ident.id, name: String(r[1] || '') };
}
const tch = d => actor(d);                                                        // giáo viên hoặc quản trị
const chk = d => { const a = actor(d); if (a.role !== 'admin') throw 'Chỉ tài khoản quản trị mới thực hiện được thao tác này'; return a; };
const classRow = cid => rows(CLS()).find(r => String(r[0]).toUpperCase() == String(cid || '').trim().toUpperCase());
function ownClass(A, cid) { const r = classRow(cid); if (!r) throw 'Không tìm thấy lớp'; if (A.role !== 'admin' && String(r[2]) !== A.tid) throw 'Lớp này không thuộc về tài khoản của thầy/cô'; return r; }
function ownRow(A, sid) { const id = String(sid || '').trim().toUpperCase(), r = rows(ST()).find(x => String(x[0]).toUpperCase() == id); if (!r) throw 'Không có mã học sinh này'; if (A.role !== 'admin' && String(r[9] || '') !== A.tid) throw 'Học sinh này không thuộc lớp của thầy/cô'; return r; }
function scopeIds(A) { const o = {}; rows(ST()).forEach(r => { if (A.role === 'admin' || String(r[9] || '') === A.tid) o[String(r[0])] = 1; }); return o; }
function pickGroup() { // cân bằng số LỚP giữa ba nhóm (gán theo lớp nguyên vẹn)
  const c = { TN1: 0, TN2: 0, DC: 0 }, seen = {};
  rows(CLS()).forEach(r => { seen[String(r[0]).toUpperCase()] = 1; if (c[r[3]] != null) c[r[3]]++; });
  rows(ST()).forEach(r => { const k = String(r[1]).toUpperCase(); if (!seen[k]) { seen[k] = 1; if (c[r[2]] != null) c[r[2]]++; } });
  const m = Math.min(c.TN1, c.TN2, c.DC), a = GROUPS.filter(g => c[g] == m); return a[Math.floor(Math.random() * a.length)];
}

/* ---------- Học liệu (đáp án chỉ nằm ở máy chủ) ---------- */
// [kỹ năng, câu hỏi, các lựa chọn, đáp án đúng (chỉ số), văn bản đọc to (nếu là câu nghe)]
const BANK = [
  [ // Level 0 – Khởi động
    ['v', 'Từ nào bắt đầu bằng chữ B?', ['book', 'cat', 'dog', 'egg'], 0],
    ['v', '"Hello" nghĩa là gì?', ['xin chào', 'tạm biệt', 'cảm ơn', 'xin lỗi'], 0],
    ['v', '"five" là số mấy?', ['4', '5', '6', '7'], 1],
    ['v', '"red" là màu gì?', ['xanh', 'đỏ', 'vàng', 'đen'], 1],
    ['g', 'Chọn câu chào đúng:', ['Good morning', 'Good eat', 'Good book', 'Good red'], 0],
    ['g', 'My ___ is Lan. (tên)', ['name', 'nine', 'nice', 'none'], 0],
    ['g', 'Chữ cái đứng sau "C" là:', ['B', 'D', 'E', 'A'], 1],
    ['g', 'Chọn số "ten":', ['8', '9', '10', '11'], 2],
    ['l', 'Listen and choose the word.', ['cat', 'hat', 'cut', 'cap'], 0, 'cat'],
    ['l', 'Listen and choose.', ['three', 'tree', 'free', 'she'], 0, 'three'],
    ['l', 'Listen: which number?', ['seven', 'eleven', 'seventeen', 'seventy'], 0, 'seven'],
    ['l', 'Listen: choose the greeting.', ['Hello', 'Hollow', 'Yellow', 'Follow'], 0, 'Hello']
  ],
  [ // Level 1 – Nhận biết (A1)
    ['v', '"Book" nghĩa là gì?', ['sách', 'bút', 'bàn', 'ghế'], 0],
    ['v', 'Choose the animal.', ['dog', 'desk', 'door', 'dish'], 0],
    ['v', 'The opposite of "big" is ___.', ['small', 'tall', 'long', 'new'], 0],
    ['v', '"Mẹ" trong tiếng Anh là ___.', ['mother', 'brother', 'teacher', 'friend'], 0],
    ['g', 'I ___ a student.', ['am', 'is', 'are', 'be'], 0],
    ['g', 'This is ___ pen.', ['a', 'an', 'two', 'many'], 0],
    ['g', 'She ___ my sister.', ['is', 'am', 'are', 'be'], 0],
    ['g', '___ is your name?', ['What', 'Where', 'When', 'Who'], 0],
    ['l', 'Listen: what color?', ['red', 'blue', 'green', 'black'], 1, 'The sky is blue.'],
    ['l', 'Listen: how old is Nam?', ['ten', 'twelve', 'fifteen', 'seventeen'], 1, 'Nam is twelve years old.'],
    ['l', 'Listen: what is it?', ['a pen', 'a book', 'a bag', 'a desk'], 2, 'It is a bag.'],
    ['l', 'Listen: where is she from?', ['Vietnam', 'China', 'Japan', 'Korea'], 0, 'She is from Vietnam.']
  ],
  [ // Level 2 – Nghe hiểu (A1+–A2)
    ['v', 'Where do you buy food?', ['market', 'library', 'airport', 'stadium'], 0],
    ['v', 'A person who treats sick people is a ___.', ['doctor', 'farmer', 'driver', 'singer'], 0],
    ['v', 'Choose the weather word.', ['rainy', 'hungry', 'angry', 'happy'], 0],
    ['v', 'Which one is a fruit?', ['banana', 'bread', 'rice', 'milk'], 0],
    ['g', 'My father ___ coffee every morning.', ['drink', 'drinks', 'drinking', 'drank'], 1],
    ['g', '___ you like tea?', ['Do', 'Does', 'Are', 'Is'], 0],
    ['g', 'My brother ___ play chess.', ["don't", "doesn't", "isn't", 'not'], 1],
    ['g', 'There ___ two books on the table.', ['is', 'am', 'are', 'be'], 2],
    ['l', 'Listen: when does he get up?', ['at 6', 'at 7', 'at 8', 'at 9'], 1, 'He gets up at seven every morning.'],
    ['l', 'Listen: where is the cat?', ['on the table', 'under the bed', 'in the box', 'behind the door'], 2, 'The cat is in the box.'],
    ['l', 'Listen: which drink does she want?', ['tea', 'milk', 'orange juice', 'water'], 2, 'She likes orange juice.'],
    ['l', 'Listen: who is cooking?', ['mother', 'father', 'brother', 'sister'], 0, 'My mother is cooking dinner.']
  ],
  [ // Level 3 – Giao tiếp ngắn (A2)
    ['v', '"How much is it?" hỏi về điều gì?', ['giá tiền', 'thời gian', 'nơi chốn', 'tuổi'], 0],
    ['v', 'I want to ___ a ticket.', ['buy', 'bake', 'bite', 'beat'], 0],
    ['v', 'You go to the ___ to borrow books.', ['library', 'bakery', 'pharmacy', 'garage'], 0],
    ['v', 'The bank is ___ the post office. (bên cạnh)', ['next to', 'because of', 'instead', 'although'], 0],
    ['g', 'We ___ to the zoo last Sunday.', ['go', 'goes', 'went', 'going'], 2],
    ['g', 'What are you ___ now?', ['do', 'does', 'doing', 'done'], 2],
    ['g', 'Where ___ she work?', ['do', 'does', 'is', 'are'], 1],
    ['g', 'She is ___ than her brother.', ['taller', 'tallest', 'more tall', 'tall'], 0],
    ['l', 'Listen: what does she want?', ['a cake', 'a coffee', 'a ticket', 'a book'], 1, 'I would like a cup of coffee, please.'],
    ['l', 'Listen: when is the party?', ['Friday', 'Saturday', 'Sunday', 'Monday'], 1, 'The party is on Saturday evening.'],
    ['l', 'Listen: how much is the shirt?', ['ten dollars', 'fifteen dollars', 'fifty dollars', 'sixty dollars'], 1, 'The shirt is fifteen dollars.'],
    ['l', 'Listen: why was he late?', ['the bus was late', 'he was sick', 'he forgot', 'he slept'], 0, 'Sorry I am late. My bus was late.']
  ]
];
// 3 đề kiểm tra cùng cấu trúc (3 từ vựng, 4 ngữ pháp, 3 nghe). Đề đang chờ thẩm định độ tương đương.
const QZ = {
  pre: [
    ['v', '"Library" nghĩa là gì?', ['thư viện', 'nhà hàng', 'bệnh viện', 'sân bay'], 0],
    ['v', 'A person who teaches students is a ___.', ['teacher', 'doctor', 'farmer', 'driver'], 0],
    ['v', 'The first meal of the day is ___.', ['breakfast', 'lunch', 'dinner', 'supper'], 0],
    ['g', 'She ___ to school by bike.', ['go', 'goes', 'going', 'gone'], 1],
    ['g', 'I ___ a film yesterday.', ['watch', 'watches', 'watched', 'watching'], 2],
    ['g', 'There is ___ umbrella.', ['a', 'an', 'the', 'some'], 1],
    ['g', '___ do you live?', ['Where', 'Who', 'Whose', 'Which'], 0],
    ['l', 'Listen: what time does the class start?', ['7:00', '7:30', '8:00', '8:30'], 1, 'The class starts at seven thirty.'],
    ['l', 'Listen: what does he like?', ['football', 'music', 'reading', 'swimming'], 0, 'He likes playing football.'],
    ['l', 'Listen: where are they going?', ['the park', 'the market', 'the cinema', 'the library'], 2, 'We are going to the cinema.'],
    ['r', 'Read the passage: The school library is open from 8 a.m. to 4 p.m. Students may borrow two books for one week. They must show their student card at the desk. The library is closed on Sundays.\nHow many books may a student borrow?', ['One', 'Two', 'Three', 'Four'], 1],
    ['r', 'Read the passage: The school library is open from 8 a.m. to 4 p.m. Students may borrow two books for one week. They must show their student card at the desk. The library is closed on Sundays.\nWhen is the library closed?', ['On Monday', 'On Friday', 'On Saturday', 'On Sunday'], 3]
  ],
  post: [
    ['v', '"Hospital" nghĩa là gì?', ['bệnh viện', 'trường học', 'chợ', 'nhà ga'], 0],
    ['v', 'A person who grows rice is a ___.', ['farmer', 'singer', 'pilot', 'waiter'], 0],
    ['v', 'The meal in the middle of the day is ___.', ['lunch', 'breakfast', 'dinner', 'snack'], 0],
    ['g', 'He ___ like fish.', ["don't", "doesn't", "isn't", 'not'], 1],
    ['g', 'We ___ in Hanoi last year.', ['are', 'was', 'were', 'is'], 2],
    ['g', 'The cat is ___ the box.', ['at', 'in', 'to', 'of'], 1],
    ['g', '___ is your birthday?', ['When', 'Who', 'Whose', 'Which'], 0],
    ['l', 'Listen: what time does the film start?', ['6:00', '6:30', '7:00', '7:30'], 2, 'The film starts at seven o\'clock.'],
    ['l', 'Listen: what does she like?', ['tennis', 'painting', 'cooking', 'dancing'], 2, 'She likes cooking with her mother.'],
    ['l', 'Listen: where are they going?', ['the zoo', 'the station', 'the school', 'the shop'], 0, 'We are going to the zoo.'],
    ['r', 'Read the passage: The science club meets every Wednesday at 3:30 p.m. in Room 12. Members bring a notebook and work in small teams. New students are welcome. Students who want to join should write their names on the list by Friday.\nWhen does the club meet?', ['On Monday', 'On Wednesday', 'On Friday', 'On Saturday'], 1],
    ['r', 'Read the passage: The science club meets every Wednesday at 3:30 p.m. in Room 12. Members bring a notebook and work in small teams. New students are welcome. Students who want to join should write their names on the list by Friday.\nWhat should members bring?', ['A notebook', 'A dictionary', 'A camera', 'A football'], 0]
  ],
  late: [
    ['v', '"Airport" nghĩa là gì?', ['sân bay', 'bến xe', 'bưu điện', 'siêu thị'], 0],
    ['v', 'A person who drives a bus is a ___.', ['driver', 'waiter', 'dentist', 'painter'], 0],
    ['v', 'The last meal of the day is ___.', ['dinner', 'breakfast', 'lunch', 'snack'], 0],
    ['g', 'She ___ her homework last night.', ['do', 'does', 'did', 'doing'], 2],
    ['g', 'My birthday is ___ May.', ['on', 'at', 'in', 'to'], 2],
    ['g', 'They ___ playing football now.', ['is', 'am', 'are', 'be'], 2],
    ['g', '___ do you get up?', ['What time', 'Who', 'Why', 'Whose'], 0],
    ['l', 'Listen: what time does the shop close?', ['8:00', '8:30', '9:00', '9:30'], 2, 'The shop closes at nine o\'clock.'],
    ['l', 'Listen: what does he like?', ['chess', 'badminton', 'swimming', 'running'], 1, 'He likes playing badminton.'],
    ['l', 'Listen: where are they going?', ['the bank', 'the museum', 'the beach', 'the hospital'], 2, 'We are going to the beach.'],
    ['r', 'Read the passage: Class 10 will visit the city museum on Saturday. The bus leaves from the school gate at 8:15 a.m. Students should bring lunch and a bottle of water. The group will return to school at about 4 p.m. Please tell the teacher if you cannot come.\nWhere will the bus leave from?', ['The museum', 'The school gate', 'The city park', 'The bus station'], 1],
    ['r', 'Read the passage: Class 10 will visit the city museum on Saturday. The bus leaves from the school gate at 8:15 a.m. Students should bring lunch and a bottle of water. The group will return to school at about 4 p.m. Please tell the teacher if you cannot come.\nWhat should students bring?', ['A notebook and a pen', 'A camera only', 'Lunch and water', 'A school uniform'], 2]
  ]
};
// Nghe chép và đọc theo mẫu (có sẵn trong hệ thống; bài tải lên từ Word/PDF được thêm vào cùng kho)
const DICT = [
  ['book', 'hello', 'five'],
  ['I am ten years old.', 'This is my brother.', 'He likes dogs.'],
  ['They play football on Sunday.', 'We have lunch at noon.', 'Her bag is under the chair.'],
  ['Can you tell me the way to the station?', 'I went to the market yesterday.', 'How much is this jacket?']
];
const SPEAK = [
  ['Hello.', 'My name is Lan.', 'I am fine, thank you.', 'Good morning.'],
  ['I am a student.', 'This is my family.', 'I like dogs and cats.', 'What is your name?'],
  ['I get up at six every day.', 'There are two books on the table.', 'My favorite fruit is banana.', 'Do you like tea?'],
  ['I would like a cup of coffee, please.', 'Excuse me, where is the library?', 'Last Sunday I went to the zoo with my family.', 'How much is this shirt?']
];
// Chỉ mục id → câu hỏi
const READ = [
  [['Mai has a cat. The cat is white. It likes milk.', 'What colour is the cat?', ['Black', 'White', 'Brown', 'Grey'], 1], ['Tom is at school. He has a red bag. His book is in the bag.', "Where is Tom's book?", ['In the bag', 'On the desk', 'At home', 'In the car'], 0]],
  [['Lan gets up at six. She has breakfast and walks to school. School starts at seven.', 'How does Lan go to school?', ['By bus', 'By bike', 'On foot', 'By car'], 2], ['On Sundays, my family visits my grandparents. We have lunch together and play cards in the afternoon.', 'What do they do in the afternoon?', ['Cook lunch', 'Play cards', 'Go shopping', 'Watch TV'], 1]],
  [['Last weekend, Nam went to Da Lat with his class. The weather was cold, so they wore jackets. They visited a flower garden and bought some strawberries.', 'Why did they wear jackets?', ['It rained', 'The weather was cold', 'They were tired', 'It was windy'], 1], ['The school library opens from 7 a.m. to 5 p.m. on weekdays. Students can borrow up to three books for two weeks. They must return books on time or pay a small fine.', 'How many books can students borrow?', ['One', 'Two', 'Three', 'Five'], 2]],
  [['Many students feel nervous when they speak English in class. Teachers say that practising a little every day is better than studying for many hours once a week. Short daily practice helps students remember new words and feel more confident.', 'What do teachers recommend?', ['Study many hours once a week', 'Practise a little every day', 'Avoid speaking in class', 'Learn only new words'], 1], ['Linh wanted to join the school English club, but she was afraid of making mistakes. Her friend told her that everyone makes mistakes when learning. Linh decided to try, and now she enjoys the club.', 'Why did Linh decide to join?', ['Her friend told her mistakes are normal', 'The teacher forced her', 'She wanted a prize', 'She had no other club'], 0]]
];
const WPROMPT = [['Write 2–3 sentences about your pet or an animal you like.', 'Write 2–3 sentences about your best friend.'], ['Write 3–4 sentences about your daily routine.', 'Write 3–4 sentences about your favourite food.'], ['Write 4–5 sentences about what you did last weekend.', 'Write 4–5 sentences about your school.'], ['Write a short paragraph (5–7 sentences) about a goal you want to achieve this year.', 'Write a short paragraph about how you learn English best.']];
const WMIN = [8, 15, 25, 40];
const IDX = {};
READ.forEach((arr, lv) => arr.forEach((x, i) => { const id = 'L' + lv + '-R' + (i + 1); IDX[id] = { id, lv, s: 'r', t: 'mcq', q: x[0] + '\n\n' + x[1], o: x[2], c: x[3] }; }));
BANK.forEach((arr, lv) => arr.forEach((x, i) => { IDX['L' + lv + '-' + (i + 1)] = { id: 'L' + lv + '-' + (i + 1), lv, s: x[0], t: x[4] ? 'lmcq' : 'mcq', q: x[1], o: x[2], c: x[3], a: x[4] }; }));
DICT.forEach((arr, lv) => arr.forEach((x, i) => { const id = 'L' + lv + '-D' + (i + 1); IDX[id] = { id, lv, s: 'l', t: 'dict', a: x }; }));
SPEAK.forEach((arr, lv) => arr.forEach((x, i) => { const id = 'L' + lv + '-S' + (i + 1); IDX[id] = { id, lv, s: 's', t: 'speak', ref: x }; }));
KEYS.forEach(k => QZ[k].forEach((x, i) => { IDX['Q' + k + '-' + (i + 1)] = { id: 'Q' + k + '-' + (i + 1), lv: -1, s: x[0], t: x[4] ? 'lmcq' : 'mcq', q: x[1], o: x[2], c: x[3], a: x[4] }; }));
// Bài tải lên (đọc từ bảng Bank, chỉ các bộ bài đang bật). Mỗi lần gọi máy chủ đọc lại một lần.
let _cm = null;
function custom() {
  if (_cm) return _cm; _cm = {}; const on = {};
  rows(BT()).forEach(r => { if (+r[4] == 1 && r[2] == 'exercise') on[r[0]] = String(r[6] || ''); });
  rows(BK()).forEach(r => { if (!(r[1] in on)) return; let o; try { o = JSON.parse(r[5]); } catch (e) { return; } o.id = r[0]; o.lv = +r[2]; o.s = r[3]; o.t = r[4]; o.code = on[r[1]]; _cm[o.id] = o; });
  return _cm;
}
const getItem = id => IDX[id] || custom()[id];
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const shufDiff = a => { let b = shuf(a), n = 0; while (a.length > 1 && b.join('\u0001') == a.join('\u0001') && n++ < 8) b = shuf(a); return b; };
function pub(x, rv) { // gửi cho học sinh: không có đáp án
  const b = { i: x.id, t: x.t, s: x.s, rv: rv ? 1 : 0 };
  if (x.t == 'mcq' || x.t == 'lmcq' || x.t == 'video_mcq') { b.q = x.q; b.o = x.o; b.u = x.a || ''; if(x.t=='video_mcq') b.video=x.video; }
  else if (x.t == 'categorize') { b.q=x.q; b.categories=x.categories; b.entries=shuf(x.entries.map(e=>e[0])); }
  else if (x.t == 'error_fix') { b.q=x.q; b.wrong=x.wrong; }
  else if (x.t == 'dialogue_gap') { b.dialogue=x.dialogue; b.q='Hoàn thành lượt lời còn thiếu.'; }
  else if (x.t == 'cloze') { b.parts = x.parts; b.n = x.slots.length; b.bank = shuf(x.slots.map(s => s[0]).concat(x.dis || [])); b.q = x.q || ''; }
  else if (x.t == 'order') { b.bank = shufDiff(x.tokens); b.q = x.tr || ''; }
  else if (x.t == 'match') { b.left = x.pairs.map(p => p[0]); b.bank = shuf(x.pairs.map(p => p[1])); }
  else if (x.t == 'dict') { b.u = x.a; b.q = 'Nghe và chép lại câu bạn nghe được.'; }
  else if (x.t == 'speak') { b.ref = x.ref; b.q = 'Đọc to câu sau.'; }
  return b;
}
const placeItems = () => [0, 1, 2, 3].flatMap(l => ['v', 'g', 'l'].map(s => IDX[Object.keys(IDX).find(k => IDX[k].lv === l && IDX[k].s === s && /mcq/.test(IDX[k].t))]));
const qzItems = k => QZ[k].map((x, i) => IDX['Q' + k + '-' + (i + 1)]);
const qzOpen = () => { try { return Object.assign({ pre: true, post: false, late: false }, JSON.parse(P.getProperty('QZ_OPEN') || '{}')); } catch (e) { return { pre: true, post: false, late: false }; } };

/* ---------- Chuẩn hóa văn bản, chấm điểm theo dạng bài ---------- */
const NUMW = { 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen', 16: 'sixteen', 17: 'seventeen', 18: 'eighteen', 19: 'nineteen', 20: 'twenty' };
const sd = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0111/g, 'd').replace(/\u0110/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
const toks = s => String(s == null ? '' : s).toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean).map(w => NUMW[w] || w);
const nrm = s => toks(s).join(' ');
function lcsFlags(a, b) {
  const n = a.length, m = b.length, t = []; for (let i = 0; i <= n; i++) t.push(new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] == b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const f = new Array(n).fill(false); let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] == b[j]) { f[i] = true; i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++; }
  return f;
}
function wscore(ref, hyp) { // điểm 0–100 theo số từ khớp đúng thứ tự; d = cờ đúng/sai cho từng từ mẫu
  const r = toks(ref), h = toks(hyp); if (!r.length) return { sc: 0, d: [] };
  const f = lcsFlags(r, h), k = f.filter(Boolean).length;
  return { sc: Math.round(k / Math.max(r.length, h.length) * 100), d: r.map((w, i) => ({ w, ok: f[i] })) };
}
function grade(x, a) { // trả về {ok, sc, cor, d, ans}
  const pct = (k, n) => Math.round(k / n * 100);
  if (x.t == 'categorize') { const A=Array.isArray(a)?a:[], hit=x.entries.map((e,i)=>sd(e[1])==sd(A[i])), sc=pct(hit.filter(Boolean).length,x.entries.length); return {ok:sc>=80,sc,cor:x.entries.map(e=>e[1]),ans:A.join(' | ')}; }
  if (x.t == 'error_fix') { const ok=nrm(a)==nrm(x.correct); return {ok,sc:ok?100:wscore(x.correct,a).sc,cor:x.correct,ans:String(a||'')}; }
  if (x.t == 'dialogue_gap') { const ok=x.answer.some(v=>nrm(v)==nrm(a)); return {ok,sc:ok?100:0,cor:x.answer[0],ans:String(a||'')}; }
  if (x.t == 'mcq' || x.t == 'lmcq' || x.t == 'video_mcq') { const c = (a === undefined || a === null || a === '') ? -1 : +a, ok = c === x.c; return { ok, sc: ok ? 100 : 0, cor: x.c, ans: String(c) }; }
  if (x.t == 'cloze') {
    const A = Array.isArray(a) ? a : [], hit = x.slots.map((sl, i) => sl.some(v => nrm(v) == nrm(A[i]))), sc = pct(hit.filter(Boolean).length, x.slots.length);
    return { ok: sc >= 80, sc, cor: x.slots.map(sl => sl[0]), ans: A.join(' | ') };
  }
  if (x.t == 'order') {
    const A = Array.isArray(a) ? a : [], got = nrm(A.join(' ')), ok = x.accept.some(v => nrm(v) == got);
    return { ok, sc: ok ? 100 : wscore(x.main, A.join(' ')).sc, cor: x.main, ans: A.join(' ') };
  }
  if (x.t == 'match') {
    const A = Array.isArray(a) ? a : [], hit = x.pairs.map((p, i) => sd(p[1]) == sd(A[i])), sc = pct(hit.filter(Boolean).length, x.pairs.length);
    return { ok: sc >= 80, sc, cor: x.pairs.map(p => p[1]), ans: A.join(' | ') };
  }
  const ref = x.t == 'speak' ? x.ref : x.a, w = wscore(ref, a); // dict, speak
  return { ok: w.sc >= (x.t == 'speak' ? 70 : 80), sc: w.sc, cor: ref, d: w.d, ans: String(a == null ? '' : a) };
}

/* ---------- Trạng thái học sinh ---------- */
const TZ = () => Session.getScriptTimeZone();
const dstr = t => Utilities.formatDate(new Date(t), TZ(), 'yyyy-MM-dd');
function itemHistory(id) { // item → {ts, ok, box}
  const h = {};
  rows(IT()).forEach(r => {
    if (String(r[1]) != id || String(r[7]).indexOf('quiz') == 0) return;
    const o = h[r[3]] = h[r[3]] || { box: 0, ok: false, ts: 0, first: 0 };
    o.ts = T(r[0]); o.ok = +r[6] == 1; o.box = o.ok ? o.box + 1 : 0; if (o.ok && !o.first) o.first = o.ts;
  });
  return h;
}
function state(id, grp) {
  const ev = rows(EV()).filter(r => String(r[1]) == id), it = rows(IT()).filter(r => String(r[1]) == id);
  let place = null, lv = null, sk = 0, low = 0, reason = '', ses = 0, co = 0, w7 = 0, talk = 0; const quiz = {}, accs = [], days = {}, now = Date.now();
  ev.forEach(r => {
    const ty = r[4], t = T(r[0]);
    if (ty == 'place') place = +r[6];
    if (ty == 'level') { lv = +r[6]; const p = String(r[7]).split(','); sk = +p[0] || 0; low = +p[1] || 0; reason = String(r[5]); }
    if (ty == 'session') { ses++; accs.push(+r[6]); days[dstr(t)] = 1; if (now - t < 7 * DAY) w7++; }
    if (ty == 'coach') { co++; days[dstr(t)] = 1; }
    if (ty == 'quiz') quiz[r[5]] = +r[6];
    if (ty == 'talk') talk += +r[6] || 0;
    if (ty == 'shadow') talk += +r[7] || 0;
  });
  let streakDays = 0; for (let t = now; ; t -= DAY) { if (days[dstr(t)]) streakDays++; else if (t < now - 0.5 * DAY) break; if (streakDays > 400) break; }
  const sk2 = { v: { n: 0, ok: 0 }, g: { n: 0, ok: 0 }, l: { n: 0, ok: 0 } }, vocab = {};
  it.forEach(r => { if (String(r[7]).indexOf('quiz') == 0) return; const s = sk2[r[4]] = sk2[r[4]] || { n: 0, ok: 0 }; s.n++; s.ok += +r[6] == 1 ? 1 : 0; if (r[4] == 'v' && +r[6] == 1) vocab[r[3]] = 1; });
  let weak = null, wv = 2; Object.keys(sk2).forEach(k => { if (sk2[k].n >= 4 && sk2[k].ok / sk2[k].n < wv) { wv = sk2[k].ok / sk2[k].n; weak = k; } });
  const level = grp == 'TN2' ? Math.min(MAX_LEVEL, Math.floor(ses / 2)) : (lv != null ? lv : (place || 0));
  return { place, level, streak: sk, low, reason: grp == 'TN2' ? 'Lộ trình cố định: mỗi 2 buổi luyện lên 1 Level' : reason, sessions: ses, coach: co, quiz, week7: w7, days: streakDays, skills: sk2, vocab: Object.keys(vocab).length, recent: accs.slice(-8), weak, talkMin: Math.round(talk / 6) / 10 };
}

/* ---------- Hồ sơ năng lực theo kỹ năng và đề xuất có giải thích ---------- */
const SKNAME = { l: 'Nghe', s: 'Nói', r: 'Đọc', w: 'Viết', v: 'Từ vựng', g: 'Ngữ pháp' };
const SKR = { l: 1, s: 1, r: 0.8, w: 0.6, g: 0.8, v: 0.8 };      // mức liên quan với mục tiêu giao tiếp (ứng viên, cần hiệu chuẩn)
const W4D = { G: 0.5, R: 0.2, P: 0.1, E: 0.2 };
function weights() { try { const o = JSON.parse(P.getProperty('WEIGHTS') || 'null'); if (o && ['G', 'R', 'P', 'E'].every(k => typeof o[k] == 'number')) return o; } catch (e) { } return W4D; }                   // trọng số khung Score = w1G + w2R + w3P + w4E (ứng viên, cần hiệu chuẩn)
const conf = n => n == 0 ? 'chưa có dữ liệu' : n < 6 ? 'thấp' : n < 12 ? 'trung bình' : 'khá';
function writeScore(id) { // điểm viết do giáo viên chấm (trung bình các lượt chấm gần nhất, thang 100)
  const a = rows(WRT()).filter(r => String(r[2]).toUpperCase() == String(id).toUpperCase()); if (!a.length) return { p: null, n: 0 };
  const last = a.slice(-4); return { p: Math.round(last.reduce((t, r) => t + (+r[8] || 0), 0) / last.length), n: a.length };
}
function profile(id, it) {
  it = it || rows(IT()).filter(r => String(r[1]) == id && String(r[7]).indexOf('quiz') != 0);
  const P2 = {}; ['l', 's', 'r', 'v', 'g'].forEach(k => { const a = it.filter(r => r[4] == k), ok = a.filter(r => +r[6] == 1).length; P2[k] = { p: a.length ? Math.round(ok / a.length * 100) : null, n: a.length, c: conf(a.length) }; });
  const w = writeScore(id); P2.w = { p: w.p, n: w.n, c: w.n ? 'điểm giáo viên chấm' : 'chờ giáo viên chấm' }; return P2;
}
function recommend(id, level, asr) {
  const it = rows(IT()).filter(r => String(r[1]) == id && String(r[7]).indexOf('quiz') != 0), cm = custom(), now = Date.now(), prof = profile(id, it);
  const all = Object.keys(IDX).filter(k => IDX[k].lv >= 0).map(k => IDX[k]).concat(Object.keys(cm).map(k => cm[k])), wr = rows(WR()).filter(r => String(r[1]) == id), list = [];
  Object.keys(SKR).forEach(k => {
    let n, ok, last;
    if (k == 'w') { n = wr.length; last = n ? T(wr[n - 1][0]) : 0; ok = prof.w.p == null ? null : prof.w.p / 100 * n; }
    else { const a = it.filter(r => r[4] == k); n = a.length; ok = a.filter(r => +r[6] == 1).length; last = n ? T(a[n - 1][0]) : 0; }
    const acc = k == 'w' ? (prof.w.p == null ? 0.5 : prof.w.p / 100) : (ok + 1) / (n + 2), G = 1 - acc, R = SKR[k], Pr = k == 'w' ? 1 : all.some(x => x.s == k && x.lv <= level && (k != 's' || (x.t == 'speak' && asr))) ? 1 : 0, E = last ? Math.min(1, (now - last) / (7 * DAY)) : 0.6; // chưa từng luyện: ưu tiên thăm dò nhưng thấp hơn kỹ năng đã đo là yếu
    const W4 = weights(), sc = Math.round((W4.G * G + W4.R * R + W4.P * Pr + W4.E * E) * 1000) / 1000, pct = prof[k].p, days = last ? Math.floor((now - last) / DAY) : null;
    list.push({ skill: k, name: SKNAME[k], score: sc, G: Math.round(G * 100) / 100, R, P: Pr, E: Math.round(E * 100) / 100, n, pct, days, feasible: Pr == 1,
      why: SKNAME[k] + ': ' + (pct == null ? (k == 'w' ? 'chưa có điểm giáo viên chấm' : 'chưa có dữ liệu, cần làm thử') : (k == 'w' ? 'điểm viết ' + pct + '/100' : 'đúng ' + pct + '% trên ' + n + ' câu')) + (days != null ? ', ' + days + ' ngày chưa luyện' : ', chưa luyện') + (Pr ? '' : ', chưa có bài ở Level này') + ' → điểm ưu tiên ' + sc });
  });
  list.sort((a, b) => (b.feasible - a.feasible) || (b.score - a.score));
  const pins = rows(NT()).filter(r => String(r[1]).toUpperCase() == String(id).toUpperCase() && r[2] == 'pin'), pin = pins.length ? String(pins[pins.length - 1][3]) : '';
  let top = list[0];
  if (pin && SKR[pin]) { const f = list.find(x => x.skill == pin); if (f && f.feasible) { top = Object.assign({}, f, { why: 'Giáo viên ghim kỹ năng ' + SKNAME[pin] + '. ' + f.why, pinned: true }); } }
  return { top, list, pin, profile: prof };
}

/* ---------- Thuật toán nghiên cứu B: điều chỉnh theo độ tin cậy dữ liệu (shadow mode) ---------- */
function confidenceCandidate(rc) {
  const list = rc.list.map(x => {
    // n là số quan sát đã dùng để ước lượng kỹ năng; 6 là ngưỡng ổn định ứng viên,
    // không phải ngưỡng đã được kiểm định. Dữ liệu ít làm giảm ảnh hưởng của G.
    const confidence = Math.max(0, Math.min(1, x.n / (x.n + 6)));
    const adjustedNeed = x.G * confidence + 0.25 * (1 - confidence);
    const candidateScore = Math.round((0.5 * adjustedNeed + 0.2 * x.R + 0.1 * x.P + 0.2 * x.E) * 1000) / 1000;
    return Object.assign({}, x, { confidence: Math.round(confidence * 1000) / 1000, candidateScore });
  });
  list.sort((a, b) => (b.feasible - a.feasible) || (b.candidateScore - a.candidateScore));
  return { top: list[0], list, version: RESEARCH_ALGO };
}
function logRecommendationComparison(id, grp, level, baseline, candidate) {
  const comparisonId = Utilities.getUuid(), ts = new Date();
  const baseRank = {}, candRank = {};
  baseline.list.forEach((x, i) => baseRank[x.skill] = i + 1);
  candidate.list.forEach((x, i) => candRank[x.skill] = i + 1);
  const baseTop = baseline.top.skill, candTop = candidate.top.skill;
  const data = candidate.list.map(x => [ts, comparisonId, id, grp, level, x.skill, baseline.list.find(b => b.skill == x.skill).score,
    x.candidateScore, baseRank[x.skill], candRank[x.skill], x.confidence, baseTop, candTop, RESEARCH_ALGO]);
  if (data.length) RCOMP().getRange(RCOMP().getLastRow() + 1, 1, data.length, data[0].length).setValues(data);
}

/* ---------- Chọn bài luyện: ôn lại câu cần ôn + bài mới theo Level ---------- */
const SR = [1, 3, 7, 14, 30]; // ngày
function pickPractice(id, level, o) {
  o = o || {}; const h = itemHistory(id), now = Date.now(), cm = custom(), all = Object.keys(IDX).filter(k => IDX[k].lv >= 0).map(k => IDX[k]).concat(Object.keys(cm).map(k => cm[k]));
  const okMode = x => { if (o.mode == 'listen') return x.s == 'l'; if (o.mode == 'read') return x.s == 'r'; if (o.mode == 'speak') return x.t == 'speak'; return x.t != 'speak' || !!o.asr; };
  const inScope = x => o.code ? x.code == o.code : x.lv <= level;
  const due = [];
  Object.keys(h).forEach(k => {
    const x = getItem(k); if (!x || !okMode(x) || !inScope(x)) return;
    const wait = (h[k].ok ? SR[Math.min(h[k].box - 1, 4)] : 1) * DAY;
    if (now - h[k].ts >= wait) due.push({ x, over: now - h[k].ts - wait });
  });
  due.sort((a, b) => b.over - a.over);
  const rev = due.slice(0, 2).map(d => d.x), used = {}; rev.forEach(x => used[x.id] = 1);
  const rank = x => ({ x, seen: h[x.id] ? h[x.id].ts : 0, r: Math.random() });
  const byOld = (a, b) => a.seen - b.seen || a.r - b.r;
  const want = o.code ? 8 : 5, need = want - rev.length, pool = all.filter(x => !used[x.id] && okMode(x) && (o.code ? x.code == o.code : x.lv == level)).map(rank).sort(byOld).map(p => p.x);
  let fresh;
  if (o.skill && !o.code) { const a = pool.filter(x => x.s == o.skill), b = pool.filter(x => x.s != o.skill), k = Math.min(a.length, Math.ceil(need * 0.6)); fresh = a.slice(0, k).concat(b.slice(0, need - k)); if (fresh.length < need) fresh = fresh.concat(a.slice(k, k + need - fresh.length)); }
  else fresh = pool.slice(0, need);
  if (!o.code && fresh.length < want - rev.length) { // Level hiện tại chưa đủ bài: bổ sung từ các Level thấp hơn
    const have = {}; fresh.forEach(x => have[x.id] = 1);
    all.filter(x => !used[x.id] && !have[x.id] && okMode(x) && x.lv < level).map(rank).sort(byOld).slice(0, want - rev.length - fresh.length).forEach(p => fresh.push(p.x));
  }
  return rev.map(x => pub(x, 1)).concat(fresh.map(x => pub(x, 0)));
}

/* ---------- AI ---------- */
function gem(sys, contents) {
  const key = P.getProperty('GEMINI_KEY'); if (!key) throw 'Chưa cấu hình GEMINI_KEY';
  const model = P.getProperty('MODEL') || 'gemini-2.0-flash';
  const r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + key, { method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents }) });
  let j; try { j = JSON.parse(r.getContentText()); } catch (e) { return null; }
  return j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts[0].text;
}
// Lọc thông tin nhận dạng (email, số điện thoại) trước khi gửi AI và trước khi lưu nhật ký
const clean = t => String(t).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]').replace(/\+?\d[\d\s.-]{7,}\d/g, '[số]').slice(0, 300);
const ROLES = { 'a classmate': 1, 'a friendly English teacher': 1 }; // 2 vai; vai du khách, người phỏng vấn đang nâng cấp

/* ---------- Gán nhóm theo lớp nguyên vẹn, cân bằng giữa các lớp ---------- */
function assign(R, cls) {
  const same = R.find(r => String(r[1]).toUpperCase() == cls);
  if (same) return same[2];
  const c = { TN1: 0, TN2: 0, DC: 0 }, seen = {};
  R.forEach(r => { const k = String(r[1]).toUpperCase(); if (!seen[k]) { seen[k] = 1; if (c[r[2]] != null) c[r[2]]++; } });
  const m = Math.min(c.TN1, c.TN2, c.DC), a = GROUPS.filter(k => c[k] == m);
  return a[Math.floor(Math.random() * a.length)];
}

/* ---------- Điểm nói theo rubric (giám khảo nhập) ---------- */
const rub = v => { v = Math.round(+v); if (!(v >= 0 && v <= 5)) throw 'Điểm mỗi tiêu chí từ 0 đến 5'; return v; };

/* ---------- Đọc bài học / bài tập từ văn bản (đã trích từ Word hoặc PDF) ---------- */
const cleanLines = t => String(t == null ? '' : t).replace(/\r/g, '').replace(/[ ​­﻿]/g, ' ').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, '-').split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(l => !/^\/\//.test(l));
const KV = /^([^:：]{1,24})[:：]\s*(.*)$/;
const FK = { 'cau hoi': 'q', 'video': 'video', 'muc': 'entries', 'tu': 'entries', 'phan loai': 'categories', 'cau sai': 'wrong', 'cau dung': 'correct', 'hoi thoai': 'dialogue', 'cho trong': 'answer', 'doan van': 'text', 'dap an': 'ans', 'dap an khac': 'alt', 'giai thich': 'exp', 'ky nang': 'skill', 'level': 'lv', 'tu gay nhieu': 'dis', 'noi dung nghe': 'audio', 'cau': 'sent', 'dich': 'tr', 'cap ghep': 'pairs', 'cau mau': 'ref' };
const TYPES = [['video trac nghiem', 'video_mcq'], ['phan loai', 'categorize'], ['sua loi', 'error_fix'], ['hoan thanh hoi thoai', 'dialogue_gap'], ['nghe chep', 'dict'], ['nghe', 'lmcq'], ['trac nghiem', 'mcq'], ['dien khuyet', 'cloze'], ['sap xep', 'order'], ['ghep', 'match'], ['doc theo', 'speak'], ['noi', 'speak']];
const typeOf = n => { n = sd(n); const t = TYPES.find(x => n.indexOf(x[0]) >= 0); return t ? t[1] : null; };
const DEFSK = { video_mcq: 'l', categorize: 'v', error_fix: 'g', dialogue_gap: 's', mcq: 'g', lmcq: 'l', cloze: 'r', order: 'g', match: 'v', dict: 'l', speak: 's' };
const SKN = { v: 'v', 'tu vung': 'v', g: 'g', 'ngu phap': 'g', l: 'l', nghe: 'l', s: 's', noi: 's', r: 'r', doc: 'r' };
const nwords = s => String(s).trim().split(/\s+/).filter(Boolean).length;

function fieldsOf(b) {
  const F = {}, opts = []; let k = null;
  b.lines.forEach(l => {
    if (!l) { if (['text','pairs','alt','entries','dialogue'].indexOf(k)>=0) F[k] += '\n'; return; }
    const m = l.match(KV), key = m && FK[sd(m[1])];
    if (key) { k = key; F[k] = m[2]; return; }
    const o = l.match(/^([A-F])[.)]\s*(.+)$/);
    if (o && /mcq/.test(b.type || '')) { opts.push([o[1], o[2]]); k = 'opt'; return; }
    if (k == 'opt') { opts[opts.length - 1][1] += ' ' + l; return; }
    if (k) F[k] = (F[k] ? F[k] + (['text','pairs','alt','entries','dialogue'].indexOf(k)>=0 ? '\n' : ' ') : '') + l;
  });
  F.opts = opts; return F;
}
function buildItem(b, meta) {
  const F = fieldsOf(b), t = b.type, e = m => { throw m; };
  if (!t) e('Loại bài không nhận ra: [' + b.raw + ']. Dùng TRẮC NGHIỆM, NGHE TRẮC NGHIỆM, ĐIỀN KHUYẾT, SẮP XẾP, GHÉP CẶP, NGHE CHÉP hoặc NÓI.');
  const sk = F.skill ? SKN[sd(F.skill)] : DEFSK[t]; if (!sk) e('Kỹ năng "' + F.skill + '" không hợp lệ (dùng: từ vựng, ngữ pháp, nghe, nói, đọc).');
  const lv = F.lv != null && F.lv !== '' ? parseInt(F.lv) : meta.lv; if (lv == null || isNaN(lv)) e('Thiếu LEVEL (ghi "Level: 1" ở đầu tệp hoặc trong từng câu).'); if (lv < 0 || lv > 5) e('LEVEL phải từ 0 đến 5.');
  const it = { t, s: sk, lv, exp: F.exp || '' };
  if (t == 'categorize') {
    it.q = F.q || e('Thiếu Câu hỏi:');
    it.categories = (F.categories || '').split(/[;,|]/).map(x => x.trim()).filter(Boolean);
    it.entries = (F.entries || '').split('\n').map(x => x.trim()).filter(Boolean).map(line => { const a=line.split('|'); if(a.length<2) e('Mỗi mục cần dạng Từ/cụm từ | Nhóm'); return [a[0].trim(),a.slice(1).join('|').trim()]; });
    if(it.categories.length<2 || it.entries.length<3 || it.entries.length>12) e('Cần ít nhất 2 nhóm và 3–12 mục phân loại.');
    if(it.entries.some(x=>it.categories.indexOf(x[1])<0)) e('Nhóm của từng mục phải trùng một tên trong Phân loại:');
  } else if (t == 'error_fix') {
    it.q = F.q || 'Find and correct the mistake.'; it.wrong = F.wrong || e('Thiếu Câu sai:'); it.correct = F.correct || e('Thiếu Câu đúng:');
    if(nwords(it.wrong)>25 || nwords(it.correct)>25) e('Câu sửa lỗi tối đa 25 từ.');
  } else if (t == 'dialogue_gap') {
    it.dialogue = F.dialogue || F.text || e('Thiếu Hội thoại:'); it.answer = (F.answer || '').split('|').map(x=>x.trim()).filter(Boolean);
    if(!it.dialogue.includes('[[') || !it.dialogue.includes(']]')) e('Hội thoại cần chỗ trống dạng [[đáp án]].');
    if(!it.answer.length) { const m=it.dialogue.match(/\[\[(.+?)\]\]/); if(m) it.answer=[m[1].split('|')[0].trim()]; }
    if(!it.answer.length) e('Thiếu Cho trống:');
  } else if (t == 'video_mcq') {
    it.video = F.video || ''; if(!/^https:\/\//i.test(it.video)) e('Video cần URL HTTPS.');
    it.q = F.q || e('Thiếu Câu hỏi:'); if(F.opts.length<2||F.opts.length>6) e('Cần 2–6 lựa chọn A–F.');
    const m=String(F.ans||'').match(/^([A-F])\b/i), c=m?'ABCDEF'.indexOf(m[1].toUpperCase()):-1; if(c<0||c>=F.opts.length)e('Thiếu/sai Đáp án A–F.');
    it.o=F.opts.map(o=>o[1]);it.c=c;
  } else if (t == 'mcq' || t == 'lmcq') {
    if (t == 'lmcq') { if (!F.audio) e('Thiếu "Nội dung nghe:".'); if (nwords(F.audio) > 30) e('Nội dung nghe tối đa 30 từ.'); it.a = F.audio; }
    it.q = F.q || (t == 'lmcq' ? 'Listen and choose.' : e('Thiếu "Câu hỏi:".'));
    if (F.opts.length < 2 || F.opts.length > 6) e('Cần 2 đến 6 lựa chọn dạng "A. ...".');
    F.opts.forEach((o, i) => { if (o[0] != 'ABCDEF'[i]) e('Các lựa chọn phải theo thứ tự A, B, C, D...'); });
    const m = String(F.ans || '').match(/^([A-F])\b/i), c = m ? 'ABCDEF'.indexOf(m[1].toUpperCase()) : -1;
    if (c < 0 || c >= F.opts.length) e('Thiếu hoặc sai "Đáp án:" (một chữ cái A–F có trong các lựa chọn).');
    it.o = F.opts.map(o => o[1]); it.c = c;
  } else if (t == 'cloze') {
    const txt = F.text; if (!txt) e('Thiếu "Đoạn văn:".'); if (txt.length > 1500) e('Đoạn văn tối đa 1500 ký tự.');
    const re = /\[\[(.+?)\]\]/g, slots = [], parts = []; let last = 0, m;
    while ((m = re.exec(txt))) { parts.push(txt.slice(last, m.index).replace(/^\n+|\n+$/g, ' ')); slots.push(m[1].split('|').map(x => x.trim()).filter(Boolean)); last = re.lastIndex; }
    parts.push(txt.slice(last));
    if (!slots.length) e('Đoạn văn cần ít nhất một chỗ trống dạng [[đáp án]].'); if (slots.length > 12) e('Tối đa 12 chỗ trống.'); if (slots.some(s => !s.length)) e('Có chỗ trống [[ ]] bị rỗng.');
    it.parts = parts.map(p => p.replace(/\n{3,}/g, '\n\n')); it.slots = slots; it.dis = F.dis ? F.dis.split(/[,;]/).map(x => x.trim()).filter(Boolean) : [];
  } else if (t == 'order') {
    if (!F.sent) e('Thiếu "Câu:".'); const raw = F.sent.trim().split(/\s+/);
    if (raw.length < 3 || raw.length > 15) e('Câu cần từ 3 đến 15 từ.');
    it.main = F.sent.trim(); it.accept = [it.main].concat((F.alt || '').split(/\n|\|/).map(x => x.trim()).filter(Boolean));
    it.tokens = raw.map((w, i) => i == 0 && !/^I\b/.test(w) && /^[A-Z][a-z]/.test(w) ? w[0].toLowerCase() + w.slice(1) : w); it.tr = F.tr || '';
  } else if (t == 'match') {
    it.pairs = (F.pairs || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const i = l.indexOf('='); if (i < 1 || i == l.length - 1) e('Dòng ghép cặp phải có dạng "trái = phải": ' + l); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; });
    if (it.pairs.length < 2 || it.pairs.length > 8) e('Cần 2 đến 8 cặp ghép.');
    if (new Set(it.pairs.map(p => sd(p[1]))).size != it.pairs.length) e('Vế phải của các cặp không được trùng nhau.');
  } else if (t == 'dict') {
    if (!F.audio) e('Thiếu "Nội dung nghe:".'); if (nwords(F.audio) > 25) e('Câu nghe chép tối đa 25 từ.'); it.a = F.audio.trim();
  } else if (t == 'speak') {
    if (!F.ref) e('Thiếu "Câu mẫu:".'); if (nwords(F.ref) > 25) e('Câu mẫu tối đa 25 từ.'); it.ref = F.ref.trim();
  }
  return it;
}
function parseExercises(text) {
  const L = cleanLines(text), meta = { name: '', code: '', lv: null }, blocks = [], errors = [], warnings = []; let cur = null;
  L.forEach(l => {
    const h = l.match(/^#\s*(\d+)?\s*\[([^\]]+)\]\s*(.*)$/);
    if (h) { cur = { n: h[1] || String(blocks.length + 1), type: typeOf(h[2]), raw: h[2], lines: [] }; if (h[3]) cur.lines.push(h[3]); blocks.push(cur); return; }
    if (cur) { cur.lines.push(l); return; }
    const m = l.match(KV); if (!m) return; const k = sd(m[1]);
    if (k == 'bai tap' || k == 'ten bai') meta.name = m[2].trim(); else if (k == 'level') meta.lv = parseInt(m[2]); else if (k == 'ma bai') meta.code = m[2].replace(/\s+/g, '').slice(0, 20);
  });
  const items = [], counts = {};
  blocks.forEach(b => {
    try { const it = buildItem(b, meta); items.push(it); counts[it.t] = (counts[it.t] || 0) + 1; if (it.lv > MAX_LEVEL) warnings.push('Câu ' + b.n + ': Level ' + it.lv + ' chưa hiển thị cho học sinh (Level 4–5 đang nâng cấp).'); }
    catch (x) { errors.push({ n: b.n, msg: String(x && x.message ? x.message : x) }); }
  });
  if (!blocks.length) errors.push({ n: 0, msg: 'Không tìm thấy câu nào. Mỗi câu bắt đầu bằng một dòng dạng "#1 [TRẮC NGHIỆM]".' });
  return { name: meta.name, code: meta.code, lv: meta.lv, items, counts, errors, warnings };
}
function parseLesson(text) {
  const L = cleanLines(text), meta = { name: '', code: '', lv: null, goal: [] }, S = {}, errors = [], warnings = []; let sec = null, inGoal = false;
  L.forEach(l => {
    const h = l.match(/^\[([^\]]+)\]\s*$/); if (h) { sec = sd(h[1]); S[sec] = S[sec] || []; inGoal = false; return; }
    if (sec) { S[sec].push(l); return; }
    const m = l.match(KV), k = m && sd(m[1]);
    if (k == 'bai hoc' || k == 'ten bai') { meta.name = m[2].trim(); inGoal = false; return; }
    if (k == 'level') { meta.lv = parseInt(m[2]); inGoal = false; return; }
    if (k == 'ma bai') { meta.code = m[2].replace(/\s+/g, '').slice(0, 20); inGoal = false; return; }
    if (k == 'muc tieu') { inGoal = true; if (m[2]) meta.goal.push(m[2]); return; }
    if (inGoal && l) meta.goal.push(l.replace(/^[-•*]\s*/, ''));
  });
  const nz = a => (a || []).filter(Boolean);
  const vocab = nz(S['tu vung']).map(l => { const p = l.split('|'), q = p[0].split('='); if (q.length < 2) { warnings.push('Bỏ qua dòng từ vựng không có dấu "=": ' + l); return null; } return [q[0].trim(), q.slice(1).join('=').trim(), (p[1] || '').trim()]; }).filter(Boolean);
  const dialogue = []; nz(S['hoi thoai']).forEach(l => { const m = l.match(KV); if (m && m[1].length <= 20 && m[2]) dialogue.push([m[1].trim(), m[2].trim()]); else dialogue.push(['', l]); });
  const para = a => nz(a).map(l => /^##\s*/.test(l) ? { h: 1, t: l.replace(/^##\s*/, '') } : { h: 0, t: l.replace(/^[-•*]\s*/, '• ') });
  const speak = nz(S['luyen noi']).map(l => l.replace(/^[-•*]\s*/, '')).filter(x => nwords(x) <= 25).slice(0, 12);
  if (!meta.name) errors.push({ n: 0, msg: 'Thiếu dòng "BÀI HỌC: tên bài".' });
  if (meta.lv == null || isNaN(meta.lv) || meta.lv < 0 || meta.lv > 5) errors.push({ n: 0, msg: 'Thiếu hoặc sai "LEVEL:" (0 đến 5).' });
  else if (meta.lv > MAX_LEVEL) warnings.push('Level ' + meta.lv + ' chưa hiển thị cho học sinh (Level 4–5 đang nâng cấp).');
  const data = { name: meta.name, code: meta.code, lv: meta.lv, goal: meta.goal, vocab: vocab.slice(0, 40), dialogue: dialogue.slice(0, 30), content: para(S['noi dung']).slice(0, 60), grammar: para(S['ngu phap']).slice(0, 40), tips: nz(S['luu y']).slice(0, 15), speak };
  if (!vocab.length && !dialogue.length && !data.content.length && !data.grammar.length) errors.push({ n: 0, msg: 'Bài học trống: cần ít nhất một mục [TỪ VỰNG], [HỘI THOẠI], [NỘI DUNG] hoặc [NGỮ PHÁP].' });
  return { name: meta.name, code: meta.code, lv: meta.lv, data, errors, warnings };
}
const newBatch = () => 'B' + Date.now().toString(36) + Math.floor(Math.random() * 36).toString(36);
function delRows(sheet, col, val) { // xóa các dòng có cột col = val (gom theo đoạn liên tiếp, xóa từ dưới lên)
  const R = rows(sheet), runs = []; R.forEach((r, i) => { if (String(r[col]) == val) { const l = runs[runs.length - 1]; if (l && l[0] + l[1] == i) l[1]++; else runs.push([i, 1]); } });
  for (let k = runs.length - 1; k >= 0; k--) sheet.deleteRows(runs[k][0] + 2, runs[k][1]);
  return runs.reduce((s, r) => s + r[1], 0);
}
function doParse(d, save) {
  const text = String(d.text || '').slice(0, 300000); if (text.replace(/\s/g, '').length < 20) throw 'Tệp không có nội dung văn bản (PDF dạng ảnh quét chưa đọc được).';
  const kind = d.kind == 'lesson' ? 'lesson' : 'exercise', fname = String(d.name || '').replace(/\.[a-z0-9]+$/i, '').slice(0, 60);
  if (kind == 'exercise') {
    const r = parseExercises(text), name = r.name || fname || 'Bộ bài tập', out = { kind, name, code: r.code, level: r.lv, count: r.items.length, counts: r.counts, errors: r.errors, warnings: r.warnings };
    if (!save) return out;
    if (!r.items.length) throw 'Không có câu hợp lệ để nhập. Hãy sửa lỗi theo danh sách rồi tải lại.';
    if (r.items.length > 300) throw 'Tối đa 300 câu mỗi tệp.';
    const l = LockService.getScriptLock(); l.waitLock(10000);
    try {
      const b = newBatch(), now = new Date(), bk = BK(), n0 = bk.getLastRow(), data = r.items.map((it, i) => { const o = Object.assign({}, it); delete o.t; delete o.s; delete o.lv; return ['U' + b + '-' + (i + 1), b, it.lv, it.s, it.t, JSON.stringify(o), now]; });
      bk.getRange(n0 + 1, 1, data.length, 7).setValues(data);
      const bt = BT(); bt.appendRow([b, name, 'exercise', data.length, 1, now, r.code]); out.batch = b; return out;
    } finally { l.releaseLock(); }
  }
  const r = parseLesson(text), out = { kind, name: r.name || fname, code: r.code, level: r.lv, count: 1, counts: { vocab: r.data.vocab.length, dialogue: r.data.dialogue.length, speak: r.data.speak.length }, videoScript: r.data.dialogue.map(x => (x[0] ? x[0] + ': ' : '') + x[1]).join('\n'), errors: r.errors, warnings: r.warnings };
  if (!save) return out;
  if (r.errors.length) throw 'Bài học còn lỗi: ' + r.errors[0].msg;
  const b = newBatch(), now = new Date(); LES().appendRow(['LS' + b, b, r.lv, r.name, JSON.stringify(r.data), now]); BT().appendRow([b, r.name, 'lesson', 1, 1, now, r.code]); out.batch = b; return out;
}
const activeBatches = () => { const o = {}; rows(BT()).forEach(r => { if (+r[4] == 1) o[r[0]] = 1; }); return o; };

const resOut = res => res.map(r => ({ i: r.x.id, ok: r.ok, sc: r.g.sc, c: r.g.cor, d: r.g.d, exp: r.x.exp || '' }));

/* ---------- Điều phối ---------- */
function doGet() { return out({ ok: 1, msg: 'Máy chủ hoạt động', ver: VER, time: new Date() }); }
function doPost(e) {
  try {
    _cm = null; const d = JSON.parse(e.postData.contents);
    if (!Object.prototype.hasOwnProperty.call(H, d.a)) throw 'Hành động không hợp lệ';
    return out(H[d.a](d));
  } catch (x) { return out({ error: String(x && x.message ? x.message : x) }); }
}

/* ---------- Giám sát quá trình tự học: tín hiệu quy tắc + Giáo viên AI ---------- */
const GUARD_KINDS = { paste: 'Dán văn bản vào ô trả lời', drop: 'Kéo thả văn bản vào ô', copy: 'Sao chép nội dung đề', burst: 'Chữ xuất hiện đột ngột', blur: 'Rời khỏi trang khi làm bài' };
const ASK_RE = /(đáp án|dap an|giải (hộ|giúp)|làm (hộ|giúp)|dịch (hộ|giúp|cả|toàn)|viết (hộ|giúp)|\banswers?\b|translate (this|the|all)|write (me )?(an? )?(essay|paragraph|text)|do my homework|correct option)/i;
const AIT_SYS = 'Bạn là Giáo viên AI hỗ trợ giáo viên thật giám sát việc tự học tiếng Anh. Bạn nhận JSON các tín hiệu (không có nội dung bài làm). Viết tối đa 120 từ tiếng Việt gồm: (1) tóm tắt quá trình học; (2) các tín hiệu đáng lưu ý, nói rõ đây chỉ là dấu hiệu, không kết luận gian lận; (3) hai việc giáo viên nên làm (trò chuyện, kiểm tra lại, hướng dẫn dùng AI). Không xếp loại, không cho điểm, không nhắc tên học sinh.';
function signals(days, demo, only) {
  const now = Date.now(), from = now - days * DAY, M = {};
  rows(ST()).forEach(r => { const id = String(r[0]); if (only ? id != only : (!demo && isTest(id))) return; M[id] = { id, cls: r[1], grp: r[2], items: 0, sessions: 0, fast: 0, coach: 0, ask: 0, guard: {}, gTotal: 0, wfast: 0, writes: 0, last: null, acc: [] }; });
  rows(EV()).forEach(r => {
    const m = M[String(r[1])]; if (!m) return; const t = T(r[0]); if (!m.last || t > m.last) m.last = t; if (t < from) return; const ty = r[4];
    if (ty == 'session') { m.sessions++; m.acc.push(+r[6]); if (+r[7] < 15) m.fast++; }
    else if (ty == 'coach') m.coach++;
    else if (ty == 'aiflag') m.ask++;
    else if (ty == 'guard') { const k = String(r[7]); m.guard[k] = (m.guard[k] || 0) + (+r[6] || 0); m.gTotal += +r[6] || 0; }
    else if (ty == 'wtime') { m.writes++; const w = +r[7], sec = +r[6]; if (w >= 30 && sec > 0 && w / (sec / 60) > 80) m.wfast++; }
  });
  rows(IT()).forEach(r => { const m = M[String(r[1])]; if (m && T(r[0]) >= from) m.items++; });
  return Object.keys(M).map(k => assess(M[k], now, days));
}
function assess(m, now, days) {
  const R = [], g = m.guard, paste = (g.paste || 0) + (g.drop || 0), burst = g.burst || 0, blur = g.blur || 0, copy = g.copy || 0; let risk = 0;
  if (paste) { risk += Math.min(40, paste * 8); R.push({ k: 'paste', t: 'Có ' + paste + ' lần cố dán hoặc kéo thả văn bản vào ô trả lời (hệ thống đã chặn).' }); }
  if (burst) { risk += Math.min(25, burst * 8); R.push({ k: 'burst', t: 'Có ' + burst + ' lần chữ xuất hiện đột ngột trong ô trả lời (có thể do chép từ nơi khác hoặc bộ gõ hỗ trợ).' }); }
  if (m.wfast) { risk += Math.min(20, m.wfast * 10); R.push({ k: 'wfast', t: m.wfast + ' bài viết có tốc độ gõ bất thường (trên 80 từ/phút).' }); }
  if (m.ask) { risk += Math.min(20, m.ask * 5); R.push({ k: 'ask', t: 'Có ' + m.ask + ' lần nhờ AI Coach đưa đáp án hoặc làm hộ bài.' }); }
  if (m.fast) { risk += Math.min(10, m.fast * 5); R.push({ k: 'fast', t: m.fast + ' buổi luyện hoàn thành dưới 15 giây.' }); }
  if (copy) { risk += Math.min(10, copy * 2); R.push({ k: 'copy', t: 'Có ' + copy + ' lần sao chép nội dung đề.' }); }
  if (blur >= 10) { risk += Math.min(10, Math.floor(blur / 5)); R.push({ k: 'blur', t: 'Rời khỏi trang ' + blur + ' lần khi làm bài (có thể do tra cứu hoặc việc khác).' }); }
  if (m.coach >= 30 && m.items < m.coach) { risk += 10; R.push({ k: 'reliance', t: 'Trao đổi với AI Coach (' + m.coach + ' lượt) nhiều hơn số câu tự luyện (' + m.items + ').' }); }
  const lastDays = m.last ? Math.floor((now - m.last) / DAY) : null;
  if (lastDays == null || lastDays >= 5) R.push({ k: 'idle', t: lastDays == null ? 'Chưa có hoạt động học.' : 'Vắng ' + lastDays + ' ngày.', info: 1 });
  risk = Math.min(100, risk);
  const acc = m.acc.length ? Math.round(m.acc.reduce((a, b) => a + b, 0) / m.acc.length) : null;
  return { id: m.id, cls: m.cls, grp: m.grp, risk, level: risk >= 40 ? 'red' : risk >= 15 ? 'yellow' : 'green', reasons: R, stats: { items: m.items, sessions: m.sessions, coach: m.coach, ask: m.ask, fast: m.fast, guard: g, gTotal: m.gTotal, wfast: m.wfast, writes: m.writes, acc, lastDays } };
}
function ruleNarr(a) {
  const s = a.stats, out = ['Trong kỳ xem xét: ' + s.sessions + ' buổi luyện, ' + s.items + ' câu, độ chính xác TB ' + (s.acc == null ? 'chưa có' : s.acc + '%') + ', ' + s.coach + ' lượt AI Coach.'];
  if (a.reasons.filter(x => !x.info).length) out.push('Dấu hiệu cần lưu ý (chỉ là dấu hiệu, chưa kết luận): ' + a.reasons.filter(x => !x.info).map(x => x.t).join(' '));
  else out.push('Chưa thấy dấu hiệu bất thường trong dữ liệu ghi nhận.');
  if (a.level != 'green') out.push('Gợi ý cho giáo viên: trò chuyện trực tiếp với học sinh, nhắc quy tắc dùng AI, và cho làm lại một bài ngắn dưới sự quan sát nếu cần. Quyết định thuộc về giáo viên.');
  return out.join(' ');
}
function tutorMsgs(a) {
  const s = a.stats, M = [];
  if (s.gTotal && (s.guard.paste || s.guard.drop)) M.push('Hệ thống không cho dán vào ô trả lời. Hãy tự gõ để việc học thật sự có ích cho bạn.');
  if (s.ask) M.push('Bạn đã nhờ AI Coach đưa đáp án ' + s.ask + ' lần. AI chỉ nên gợi ý; hãy thử tự làm trước rồi hỏi lại nhé.');
  if (s.coach >= 30 && s.items < s.coach) M.push('Bạn trò chuyện với AI khá nhiều so với số câu luyện. Thử luyện thêm vài câu mỗi ngày.');
  if (!s.sessions && (s.lastDays == null || s.lastDays >= 3)) M.push('Tuần này bạn chưa luyện tập. Mỗi buổi chỉ cần 5 câu, vài phút thôi.');
  else if (s.acc != null && s.acc < 50) M.push('Độ chính xác tuần này còn thấp (' + s.acc + '%). Hãy ôn lại các câu sai trước khi học tiếp.');
  else if (s.sessions >= 2 && !M.length) M.push('Bạn luyện đều và tự làm bài. Tiếp tục phát huy!');
  if (!M.length) M.push('Hãy luyện đều đặn. Giáo viên AI ghi nhận quá trình học của bạn để hỗ trợ kịp thời, không dùng để chấm điểm.');
  return M;
}
const dhash = (prev, f) => sha(prev + '|' + f.join('|'));
const dfields = (f, place) => place ? f.concat([place]) : f; // 'place' chỉ vào chuỗi băm khi có giá trị (tương thích mục cũ)
function diaryVerify(R) {
  let prev = 'GENESIS';
  for (let i = 0; i < R.length; i++) {
    const r = R.slice ? R[i] : R[i], f = dfields([r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11], r[0]].map(String), String(r[14] || ''));
    if (String(r[12]) != prev || String(r[13]) != dhash(prev, f) || String(r[1]) != String(i + 1)) return { ok: false, bad: i + 1 };
    prev = String(r[13]);
  }
  return { ok: true, bad: 0, n: R.length };
}

/* ---------- AEL 2.5.1: Avatar video providers ----------
   D-ID adapter (V2 Photo Avatar):
   Script Properties: AVATAR_PROVIDER=did, DID_API_KEY, DID_SOURCE_URL,
   DID_VOICE_ID (optional). The API key is server-side only.
   Generic adapter remains available for compatible providers.
*/
function avatarHost(url) { const m=String(url||'').match(/^https:\/\/([^/:?#]+)(?::\d+)?(?:[/?#]|$)/i); return m?m[1].toLowerCase():''; }
function avatarRequest(method, url, body) {
  const base=P.getProperty('AVATAR_API_URL'); if(!avatarHost(url) || avatarHost(url)!=avatarHost(base)) throw 'URL provider không an toàn: chỉ cho phép HTTPS cùng máy chủ đã cấu hình.';
  const token=P.getProperty('AVATAR_API_TOKEN'); if(!token) throw 'Chưa cấu hình AVATAR_API_TOKEN trong Script Properties.';
  const opt={method,contentType:'application/json',headers:{Authorization:'Bearer '+token},muteHttpExceptions:true}; if(body) opt.payload=JSON.stringify(body);
  const resp=UrlFetchApp.fetch(url,opt), code=resp.getResponseCode(), raw=resp.getContentText(); let j={}; try{j=JSON.parse(raw)}catch(e){}
  if(code<200||code>=300) throw 'Avatar provider trả lỗi HTTP '+code+': '+String(j.message||raw).slice(0,250); return j;
}
function didRequest(method, path, body) {
  const key=P.getProperty('DID_API_KEY'); if(!key) throw 'Chưa cấu hình DID_API_KEY trong Script Properties của Apps Script.';
  if(!/^\/(talks)(\/|$)/.test(path)) throw 'Đường dẫn D-ID không hợp lệ.';
  const url='https://api.d-id.com'+path, opt={method,contentType:'application/json',headers:{Authorization:'Basic '+key,Accept:'application/json'},muteHttpExceptions:true};
  if(body) opt.payload=JSON.stringify(body);
  const resp=UrlFetchApp.fetch(url,opt), code=resp.getResponseCode(), raw=resp.getContentText(); let j={}; try{j=JSON.parse(raw)}catch(e){}
  if(code<200||code>=300) { const msg=String(j.message||j.description||raw||'').slice(0,300); if(code==402) throw 'D-ID báo không đủ credit (HTTP 402). Hãy kiểm tra hạn mức/tài khoản API.'; if(code==401||code==403) throw 'D-ID từ chối xác thực/quyền truy cập (HTTP '+code+'). Kiểm tra DID_API_KEY và quyền API.'; throw 'D-ID API lỗi HTTP '+code+': '+msg; }
  return j;
}
function persistAvatarVideo(url,title,job) {
  const folderId=String(P.getProperty('AVATAR_DRIVE_FOLDER_ID')||'').trim(); if(!folderId) return {url,persisted:false};
  const share=String(P.getProperty('AVATAR_DRIVE_SHARE')||'').toUpperCase(); if(['DOMAIN_WITH_LINK','ANYONE_WITH_LINK'].indexOf(share)<0) throw 'Cần cấu hình AVATAR_DRIVE_SHARE=DOMAIN_WITH_LINK hoặc ANYONE_WITH_LINK để học sinh có quyền xem video.';
  if(!/^https:\/\//i.test(String(url||''))) throw 'URL video cần HTTPS trước khi lưu Drive.';
  const resp=UrlFetchApp.fetch(url,{muteHttpExceptions:true,followRedirects:true}), code=resp.getResponseCode();
  if(code<200||code>=300) throw 'Không tải được video từ Avatar provider để lưu Drive (HTTP '+code+').';
  const blob=resp.getBlob(), bytes=blob.getBytes(); if(bytes.length>45*1024*1024) throw 'Video lớn hơn giới hạn lưu tự động 45 MB. Hãy tải video và lưu theo quy trình của nhà trường.';
  blob.setName(String(title||'AEL-avatar')+'-'+String(job||'video')+'.mp4');
  const file=DriveApp.getFolderById(folderId).createFile(blob);
  if(share=='DOMAIN_WITH_LINK') file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK,DriveApp.Permission.VIEW);
  else if(share=='ANYONE_WITH_LINK') file.setSharing(DriveApp.Access.ANYONE_WITH_LINK,DriveApp.Permission.VIEW);
  else throw 'Video đã lưu vào Drive nhưng chưa có quyền xem cho học sinh. Cấu hình AVATAR_DRIVE_SHARE=DOMAIN_WITH_LINK (khuyến nghị trong Google Workspace trường) hoặc ANYONE_WITH_LINK sau khi được nhà trường phê duyệt.';
  return {url:'https://drive.google.com/uc?export=download&id='+file.getId(),persisted:true};
}
function makeAvatarVideo(d) {
  chk(d); const provider=String(P.getProperty('AVATAR_PROVIDER')||'generic').toLowerCase();
  const script=String(d.script||'').trim().slice(0,12000); if(script.length<10) throw 'Kịch bản hội thoại quá ngắn.';
  const title=String(d.title||'AEL English dialogue').slice(0,100), batch=String(d.batch||'').slice(0,80); let j={}, statusUrl='';
  if(provider=='did' || provider=='d-id') {
    const source=String(P.getProperty('DID_SOURCE_URL')||'https://d-id-public-bucket.s3.us-west-2.amazonaws.com/alice.jpg');
    if(!/^https:\/\//i.test(source)) throw 'DID_SOURCE_URL phải là đường dẫn HTTPS tới ảnh avatar được phép sử dụng.';
    const voice=String(d.voice_id||P.getProperty('DID_VOICE_ID')||'en-US-JennyNeural').slice(0,100);
    // D-ID V2 Talks API: one avatar/voice reads all turns. Strip Word speaker labels (A:, B:) so TTS does not pronounce them.
    const didText=script.split(/\r?\n/).map(line=>line.replace(/^\s*[A-Za-z][A-Za-z0-9 _-]{0,20}:\s*/, '').trim()).filter(Boolean).join('\n');
    if(didText.length<10) throw 'Kịch bản sau khi tách nhãn người nói quá ngắn.';
    j=didRequest('post','/talks',{source_url:source,name:title,script:{type:'text',input:didText,provider:{type:'microsoft',voice_id:voice}}});
    const did=String(j.id||''); if(!/^tlk_[A-Za-z0-9_-]+$/.test(did)) throw 'D-ID không trả mã tác vụ hợp lệ.';
    statusUrl='https://api.d-id.com/talks/'+encodeURIComponent(did);
    j.status=String(j.status||'created'); j.video_url=String(j.result_url||''); j.status_url=statusUrl;
  } else {
    const base=P.getProperty('AVATAR_API_URL'); if(!base) throw 'Chưa cấu hình AVATAR_API_URL. Chọn AVATAR_PROVIDER=did để dùng D-ID.';
    const payload={title,script,language:String(d.language||'en'),avatar_id:String(d.avatar_id||P.getProperty('AVATAR_DEFAULT_ID')||''),voice_id:String(d.voice_id||P.getProperty('AVATAR_DEFAULT_VOICE')||'')};
    j=avatarRequest('post',base,payload); statusUrl=String(j.status_url||'');
  }
  const id=String(j.id||j.job_id||''); if(!id) throw 'Provider không trả id/job_id. Hãy kiểm tra cấu hình API.';
  const rawStatus=String(j.status||'queued'), status=/^(created|pending)$/i.test(rawStatus)?'queued':rawStatus;
  const video=String(j.video_url||j.result_url||''); if(video && !/^https:\/\//i.test(video)) throw 'Provider trả video_url không phải HTTPS.';
  if(j.captions_url && !/^https:\/\//i.test(String(j.captions_url))) throw 'Provider trả captions_url không phải HTTPS.';
  const now=new Date(), job='VJ'+Utilities.getUuid().replace(/-/g,'').slice(0,18); VJ().appendRow([job,batch,status,id,statusUrl,video,String(j.captions_url||''),'',now,now,title]);
  if(video && ['completed','complete','succeeded','success','done'].indexOf(status.toLowerCase())>=0) VA().appendRow([job,batch,title,video,String(j.captions_url||''),'',now,1]);
  return {job_id:job,status,video_url:video,message:'Đã gửi yêu cầu tạo video Avatar '+(provider=='did'?'qua D-ID':'qua provider đã cấu hình')+'.'};
}
/* ---------- AEL 2.5.2: Canva + D-ID manual handoff (no provider API key) ----------
   Teacher creates the avatar video in Canva, uploads MP4 to Drive, then attaches
   the Drive file to the imported lesson batch. No Canva/D-ID API is called. */
function attachCanvaVideo(d) {
  chk(d);
  const batch=String(d.batch||'').trim(), title=String(d.title||'AEL Avatar dialogue').trim().slice(0,100);
  const url=String(d.url||'').trim();
  if(!batch) throw 'Thiếu mã bộ bài học.';
  if(!rows(BT()).some(r=>String(r[0])===batch && String(r[2])==='lesson')) throw 'Không tìm thấy bộ bài học. Hãy nhập bài học trước.';
  const m=url.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/([A-Za-z0-9_-]{10,})|open\?id=([A-Za-z0-9_-]{10,})|uc\?.*?id=([A-Za-z0-9_-]{10,}))/i);
  const fileId=m && (m[1]||m[2]||m[3]);
  if(!fileId) throw 'Chỉ chấp nhận liên kết Google Drive dạng /file/d/ID/view hoặc open?id=ID.';
  let file; try { file=DriveApp.getFileById(fileId); } catch(e) { throw 'Không truy cập được tệp Drive. Hãy kiểm tra tài khoản đang triển khai Apps Script có quyền xem tệp.'; }
  if(file.getMimeType()!=='video/mp4') throw 'Tệp được chọn không phải MP4. Hãy xuất video từ Canva ở định dạng MP4.';
  if(file.getSize()>45*1024*1024) throw 'Video vượt giới hạn 45 MB của AEL MVP. Hãy xuất lại video với độ phân giải hoặc thời lượng thấp hơn.';
  const share=String(P.getProperty('AEL_VIDEO_SHARE')||'').toUpperCase();
  if(share==='DOMAIN_WITH_LINK') file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK,DriveApp.Permission.VIEW);
  else if(share==='ANYONE_WITH_LINK') file.setSharing(DriveApp.Access.ANYONE_WITH_LINK,DriveApp.Permission.VIEW);
  // Default is privacy-preserving: do not change the file's existing sharing policy.
  let access='UNKNOWN'; try { access=String(file.getSharingAccess()); } catch(e) {}
  const sh=VA(), now=new Date(), asset='CV'+Utilities.getUuid().replace(/-/g,'').slice(0,16);
  const old=rows(sh); old.forEach((r,i)=>{if(String(r[1])===batch && +r[7]===1) sh.getRange(i+2,8).setValue(0);});
  const view='https://drive.google.com/file/d/'+fileId+'/view';
  const media='https://drive.google.com/uc?export=download&id='+fileId;
  sh.appendRow([asset,batch,title,media,'','',now,1]);
  return {ok:1,asset_id:asset,file_url:view,video_url:media,message:'Đã gắn video MP4 vào bài học. '+(access==='PRIVATE'?'CẢNH BÁO: tệp đang ở chế độ riêng tư; học sinh có thể không xem được. Hãy cấp quyền cho đúng tài khoản/lớp.':'Hãy thử mở bằng tài khoản học sinh để xác nhận quyền xem.'),sharing:share||'UNCHANGED',access};
}

function refreshAvatarVideo(d) {
  chk(d); const job=String(d.job_id||''), sheet=VJ(), R=rows(sheet), i=R.findIndex(r=>String(r[0])==job); if(i<0) throw 'Không tìm thấy tác vụ video.';
  const r=R[i]; if(['completed','complete','succeeded','success','done','failed','error'].indexOf(String(r[2]).toLowerCase())>=0 && r[5]) return {job_id:job,status:r[2],video_url:r[5],captions_url:r[6],error:r[7]};
  try {
    let j={}; const provider=String(P.getProperty('AVATAR_PROVIDER')||'generic').toLowerCase();
    if(provider=='did'||provider=='d-id') { if(!/^tlk_[A-Za-z0-9_-]+$/.test(String(r[3]))) throw 'Mã tác vụ D-ID không hợp lệ.'; j=didRequest('get','/talks/'+encodeURIComponent(String(r[3]))); }
    else { const url=r[4] || (P.getProperty('AVATAR_API_URL')+'/'+encodeURIComponent(r[3])); j=avatarRequest('get',url); }
    const raw=String(j.status||r[2]), status=/^(done|completed|complete|succeeded|success)$/i.test(raw)?'completed':(/^(error|failed)$/i.test(raw)?'failed':raw);
    let video=String(j.video_url||j.result_url||j.url||r[5]||''); const caps=String(j.captions_url||r[6]||''); let err=String(j.error||j.message||'');
    if(video && !/^https:\/\//i.test(video)) throw 'Provider trả video_url không phải HTTPS.'; if(caps && !/^https:\/\//i.test(caps)) throw 'Provider trả captions_url không phải HTTPS.';
    if(video && status=='completed' && !r[5] && P.getProperty('AVATAR_DRIVE_FOLDER_ID')) { try { const saved=persistAvatarVideo(video,r[10],job); video=saved.url; } catch(storeErr) { err='Video đã tạo nhưng chưa lưu được vào Drive: '+String(storeErr); } }
    sheet.getRange(i+2,3,1,9).setValues([[status,r[3],r[4],video,caps,err,r[8],new Date(),r[10]]]);
    if(video && status=='completed' && !rows(VA()).some(a=>String(a[0])==job)) VA().appendRow([job,r[1],r[10],video,caps,'',new Date(),1]);
    return {job_id:job,status,video_url:video,captions_url:caps,error:err};
  } catch(e){sheet.getRange(i+2,8).setValue(String(e));sheet.getRange(i+2,10).setValue(new Date());throw e;}
}


/* ---------- Word-to-Dialogue: AI tạo hội thoại từ tài liệu giáo viên ---------- */
function dialogueSourceText(v) {
  return String(v || '')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[đã ẩn email]')
    .replace(/\+?\d[\d\s().-]{7,}\d/g, '[đã ẩn số điện thoại]')
    .replace(/\bhttps?:\/\/\S+/gi, '[đã ẩn liên kết]')
    .replace(/\s+/g, ' ').trim().slice(0, 12000);
}
function dialogueTurns(text) {
  return String(text || '').split(/\r?\n/).map(line => {
    const m = line.trim().match(/^([A-Za-z][A-Za-z0-9 _-]{0,19}):\s*(.{2,200})$/);
    return m ? [m[1].trim(), m[2].trim()] : null;
  }).filter(Boolean);
}
function generateDialogue(d) {
  chk(d);
  const title = String(d.title || 'English conversation').trim().slice(0, 100);
  const level = Number(d.level);
  if (!Number.isInteger(level) || level < 0 || level > MAX_LEVEL) throw 'Level hội thoại phải từ 0 đến ' + MAX_LEVEL;
  const source = dialogueSourceText(d.content);
  if (source.length < 80) throw 'Tài liệu cần ít nhất 80 ký tự nội dung để tạo hội thoại.';
  if (!P.getProperty('GEMINI_KEY')) throw 'Chưa cấu hình GEMINI_KEY trong Script Properties. Giáo viên có thể nhập hội thoại thủ công.';
  const cefr = ['Pre-A1','A1','A1+','A2'][level];
  const sys = 'You are an English-language teaching material writer for Vietnamese secondary-school learners. Create a natural, age-appropriate educational dialogue strictly grounded in the supplied source. Do not invent facts that are not in the source. Do not include personal data. Avoid sensitive, unsafe, romantic, violent, or adult themes. Use two speakers named A and B only. Adapt vocabulary and sentence complexity to the requested level. Output ONLY 8 to 14 lines in the exact format A: sentence or B: sentence, alternating speakers. Each line must contain one short utterance. Include a greeting/opening, meaningful exchange, and natural closing. No title, numbering, markdown, translations, or explanations.';
  const prompt = 'Create a dialogue titled "' + title.replace(/["\\]/g, '') + '" at level ' + level + ' (' + cefr + '). Keep the key learning points and vocabulary from this source:\n\n' + source;
  const raw = gem(sys, [{ role: 'user', parts: [{ text: prompt }] }]);
  if (!raw) throw 'AI chưa tạo được hội thoại. Kiểm tra GEMINI_KEY/MODEL và thử lại.';
  const turns = dialogueTurns(raw);
  if (turns.length < 8 || turns.length > 14 || turns.some((x, i) => x[0] != (i % 2 ? 'B' : 'A'))) throw 'AI trả về hội thoại chưa đúng định dạng. Hãy thử tạo lại hoặc giáo viên tự biên tập.';
  return { title, level, script: turns.map(x => x[0] + ': ' + x[1]).join('\n'), turns, count: turns.length, sourceName: String(d.name || '').slice(0, 100), requiresReview: true };
}
function saveGeneratedDialogue(d) {
  chk(d);
  if (d.approved !== true) throw 'Giáo viên cần đánh dấu đã rà soát và duyệt nội dung trước khi lưu.';
  const title = String(d.title || '').trim().slice(0, 100), level = Number(d.level);
  if (!title) throw 'Thiếu tên bài hội thoại.';
  if (!Number.isInteger(level) || level < 0 || level > MAX_LEVEL) throw 'Level không hợp lệ.';
  const turns = dialogueTurns(d.script);
  if (turns.length < 4 || turns.length > 20) throw 'Hội thoại đã duyệt cần từ 4 đến 20 lượt lời theo định dạng A: / B:.';
  if (turns.some((x, i) => x[0] != (i % 2 ? 'B' : 'A'))) throw 'Hai vai A/B cần luân phiên đúng thứ tự.';
  const batch = newBatch(), now = new Date();
  const data = { name: title, code: '', lv: level, goal: ['Luyện giao tiếp theo nội dung tài liệu do giáo viên cung cấp'], vocab: [], dialogue: turns, content: [], grammar: [], tips: [], speak: [], sourceType: 'teacher_uploaded_document', aiGenerated: true, teacherApproved: true, approvedAt: now.toISOString() };
  LES().appendRow(['LS' + batch, batch, level, title, JSON.stringify(data), now]);
  BT().appendRow([batch, title, 'lesson', 1, 1, now, '']);
  return { batch, title, level, turns: turns.length, approved: true };
}


/* ---------- AEL 2.5.7: Interactive Learning Experience ---------- */
const IXI = () => sh('InteractiveItems', [
  'item_id','interaction_type','skill','level','difficulty','title','prompt',
  'stimulus_json','options_json','answer_key','feedback_json','hint','active','content_version','created_at'
]);
const IXA = () => sh('InteractiveAttempts', [
  'attempt_id','session_id','student_id','grp','item_id','skill','level','difficulty','interaction_type','mode',
  'attempt_number','answer_json','is_correct','is_final','response_time_sec','hint_used','error_type','submitted_at','algorithm_version'
]);
const IXE = () => sh('SkillEvidence', [
  'student_id','skill','accuracy','evidence_count','correct_count','attempt_count','hint_rate','error_pattern','last_at','updated_at'
]);
const IXS = () => sh('InteractiveSessions', [
  'session_id','student_id','grp','mode','skill_focus','item_ids','started_at','completed_at','accuracy','correct_count','item_count','recommendation_reason','algorithm_version'
]);
const IXQ = () => sh('AdaptiveQueue', [
  'queue_id','student_id','grp','mode','skill_focus','item_ids','recommendation_reason','algorithm_version','created_at','status'
]);

const IX_DEFAULTS = [
  // Fixed diagnostic form D: same items for TN1 and TN2; supplementary, not the official pre-test.
  ['D01','drag_drop','w',0,'easy','Complete the sentence','Put the correct word in the gap.',{sentence:'I ___ to school every day.',bank:['go','goes','going'],slots:1},null,['go'],'Choose the base verb with “I”.','Look at the subject “I”.'],
  ['D02','sentence_builder','w',0,'easy','Build a sentence','Arrange the words into a correct sentence.',{meaning:'Tôi thường đọc sách vào buổi tối.',tokens:['usually','I','books','read','in the evening']},null,['I','usually','read','books','in the evening'],'Start with the subject, then the adverb and verb.','Find the subject first.'],
  ['D03','reading_mission','r',1,'easy','Library mission','Read and answer the question.',{passage:'The school library opens at 8 a.m. Students can borrow two books for one week. It is closed on Sunday.',question:'How many books can a student borrow?',options:['One','Two','Three','Four']},['One','Two','Three','Four'],1,'Find the sentence about borrowing books.','Look for the number in the passage.'],
  ['D04','listening_challenge','l',1,'easy','Listen for the time','Listen to the short announcement and answer.',{audio_text:'The English club starts at half past three on Wednesday.',question:'When does the English club start?',options:['At 2:30','At 3:00','At 3:30','At 4:30']},['At 2:30','At 3:00','At 3:30','At 4:30'],2,'Listen for the time expression.','The speaker says “half past three”.'],
  ['D05','dialogue_choice','s',1,'easy','Choose a response','Choose the most suitable response.',{dialogue:'A: Would you like to join our English club?',question:'What is a suitable reply?',options:['Yes, I’d love to.','It is next to the bank.','I am fifteen years old.','I went there yesterday.']},['Yes, I’d love to.','It is next to the bank.','I am fifteen years old.','I went there yesterday.'],0,'Respond to the invitation.','A positive acceptance is appropriate.'],
  ['D06','picture_context','s',1,'easy','Describe the scene','Look at the scene and choose the best description.',{visual:'🧑‍🍳 🍲 🥕',alt:'A person preparing food in a kitchen',question:'Which sentence best describes the scene?',options:['He is cooking.','He is driving a bus.','He is reading in a library.','He is playing tennis.']},['He is cooking.','He is driving a bus.','He is reading in a library.','He is playing tennis.'],0,'Connect the objects with the activity.','Think about the person, food and kitchen.'],

  // Fixed progress form P: a different supplementary form; equivalence is not yet established.
  ['P01','drag_drop','w',1,'easy','Complete the sentence','Put the correct word in the gap.',{sentence:'My sister ___ English after dinner.',bank:['study','studies','studying'],slots:1},null,['studies'],'The subject is third-person singular.','Check the subject “My sister”.'],
  ['P02','sentence_builder','w',1,'easy','Build a sentence','Arrange the words into a correct sentence.',{meaning:'Chúng tôi chơi bóng đá vào Chủ nhật.',tokens:['on Sunday','football','play','We']},null,['We','play','football','on Sunday'],'Use subject + verb + object + time phrase.','Start with “We”.'],
  ['P03','reading_mission','r',1,'easy','School trip mission','Read and answer the question.',{passage:'Class 10 will visit the museum on Saturday. The bus leaves from the school gate at 8:15 a.m. Students should bring lunch and water.',question:'Where will the bus leave from?',options:['The museum','The school gate','The city park','The bus station']},['The museum','The school gate','The city park','The bus station'],1,'Find the sentence about the bus departure.','Look for “leaves from”.'],
  ['P04','listening_challenge','l',1,'easy','Listen for the place','Listen to the short message and answer.',{audio_text:'We are meeting outside the city museum at ten o’clock.',question:'Where are they meeting?',options:['At the station','At the library','Outside the city museum','At school']},['At the station','At the library','Outside the city museum','At school'],2,'Listen for the meeting place.','Listen for the words after “outside”.'],
  ['P05','dialogue_choice','s',1,'easy','Respond politely','Choose the most suitable response.',{dialogue:'A: I’m sorry I’m late.',question:'What is a polite response?',options:['That’s all right.','I am from Vietnam.','It costs ten dollars.','Turn left at the corner.']},['That’s all right.','I am from Vietnam.','It costs ten dollars.','Turn left at the corner.'],0,'Choose a response to an apology.','A polite response accepts the apology.'],
  ['P06','picture_context','s',1,'easy','Read the picture context','Look at the scene and choose the best description.',{visual:'🌧️ ☂️ 🚶',alt:'A person walking with an umbrella in rainy weather',question:'What is the weather like?',options:['Sunny','Snowy','Rainy','Windy'],},['Sunny','Snowy','Rainy','Windy'],2,'Look at the umbrella and weather clues.','The umbrella is used in this weather.'],

  // Practice bank: two examples for each interaction type.
  ['PR01','drag_drop','w',0,'easy','Daily routine','Complete the sentence.',{sentence:'They ___ breakfast at seven.',bank:['have','has','having'],slots:1},null,['have'],'Use the base verb with “They”.','Check the subject.'],
  ['PR02','drag_drop','w',1,'medium','Past activity','Complete the sentence.',{sentence:'We ___ the science museum last week.',bank:['visit','visited','visiting'],slots:1},null,['visited'],'The time phrase refers to the past.','Look at “last week”.'],
  ['PR03','sentence_builder','w',0,'easy','Word order','Arrange the words into a sentence.',{meaning:'Cô ấy thích âm nhạc.',tokens:['music','likes','She']},null,['She','likes','music'],'A statement usually begins with the subject.','Find the subject.'],
  ['PR04','sentence_builder','w',2,'medium','Build a longer sentence','Arrange the words into a sentence.',{meaning:'Họ thường học tiếng Anh sau giờ học.',tokens:['after school','English','usually','study','They']},null,['They','usually','study','English','after school'],'Use subject, adverb, verb, object and time.','Start with the subject “They”.'],
  ['PR05','reading_mission','r',0,'easy','Find the detail','Read and answer.',{passage:'Mai gets up at six. She has breakfast and walks to school. Her first lesson starts at seven.',question:'How does Mai go to school?',options:['By bus','By bike','On foot','By car']},['By bus','By bike','On foot','By car'],2,'Find the sentence about how Mai travels.','Look for the verb before “to school”.'],
  ['PR06','reading_mission','r',2,'medium','Make an inference','Read and answer.',{passage:'Nam wanted to join the English club, but he was nervous about speaking. His friend said that making mistakes is part of learning. Nam decided to attend the first meeting.',question:'Why did Nam decide to attend?',options:['He wanted to practise despite feeling nervous.','The meeting was cancelled.','He had to teach the club.','He did not like English.']},['He wanted to practise despite feeling nervous.','The meeting was cancelled.','He had to teach the club.','He did not like English.'],0,'Look for the reason that changed Nam’s decision.','His friend encouraged him.'],
  ['PR07','listening_challenge','l',0,'easy','Listen for a number','Listen and answer.',{audio_text:'The train leaves at quarter past eight.',question:'What time does the train leave?',options:['8:00','8:15','8:30','8:45']},['8:00','8:15','8:30','8:45'],1,'Listen carefully to the time phrase.','“Quarter past” means 15 minutes after the hour.'],
  ['PR08','listening_challenge','l',2,'medium','Listen for a reason','Listen and answer.',{audio_text:'Linh stayed at home because she had a bad cold.',question:'Why did Linh stay at home?',options:['She was tired of studying.','She had a bad cold.','It was raining.','She missed the bus.']},['She was tired of studying.','She had a bad cold.','It was raining.','She missed the bus.'],1,'Listen for the reason introduced by “because”.','The speaker gives a health-related reason.'],
  ['PR09','dialogue_choice','s',0,'easy','Greeting in context','Choose a suitable reply.',{dialogue:'A: Good morning. How are you today?',question:'Choose a natural response.',options:['I’m fine, thank you.','It is under the table.','I went there last week.','It is twenty minutes.']},['I’m fine, thank you.','It is under the table.','I went there last week.','It is twenty minutes.'],0,'Respond to a greeting.','Give a brief response about how you are.'],
  ['PR10','dialogue_choice','s',2,'medium','Ask for clarification','Choose a suitable reply.',{dialogue:'A: Could you say that again, please?',question:'What is the speaker asking for?',options:['A repeated explanation','A ticket','A location','A price'],},['A repeated explanation','A ticket','A location','A price'],0,'Interpret the function of the question.','“Say that again” asks someone to repeat.'],
  ['PR11','picture_context','s',0,'easy','Picture vocabulary','Look at the scene and choose the best sentence.',{visual:'📚 🧑‍🎓 🏫',alt:'A student reading books at school',question:'What is the student doing?',options:['Reading a book','Cooking dinner','Playing football','Driving a car']},['Reading a book','Cooking dinner','Playing football','Driving a car'],0,'Use the objects and setting as clues.','Notice the book.'],
  ['PR12','picture_context','s',2,'medium','Picture and context','Look at the scene and choose the best sentence.',{visual:'🚲 🌳 ☀️',alt:'A person riding a bicycle in a park on a sunny day',question:'Which sentence matches the scene?',options:['It is raining heavily.','Someone is riding a bicycle.','A person is swimming indoors.','A bus is at the station.']},['It is raining heavily.','Someone is riding a bicycle.','A person is swimming indoors.','A bus is at the station.'],1,'Look for the action in the scene.','Notice the bicycle.']
];

function ixSeed() {
  const s = IXI();
  if (s.getLastRow() > 1) return;
  const now = new Date();
  const data = IX_DEFAULTS.map(x => [x[0],x[1],x[2],x[3],x[4],x[5],x[6],
    JSON.stringify(x[7]),JSON.stringify(x[8]),JSON.stringify(x[9]),JSON.stringify(x[10]),x[11],1,'2.5.7-seed',now]);
  if (data.length) s.getRange(2,1,data.length,data[0].length).setValues(data);
}
function ixParse(r) {
  const j = v => { try { return JSON.parse(String(v || 'null')); } catch(e) { return null; } };
  return { id:String(r[0]),type:String(r[1]),skill:String(r[2]),level:+r[3],difficulty:String(r[4]),
    title:String(r[5]),prompt:String(r[6]),stimulus:j(r[7]) || {},options:j(r[8]),key:j(r[9]),
    feedback:(()=>{const v=j(r[10]);return typeof v==='string'?{explanation:v}:v||{};})(),hint:String(r[11] || ''),active:+r[12] === 1,version:String(r[13] || '2.5.7') };
}
function ixPublic(x) {
  return { id:x.id,type:x.type,skill:x.skill,level:x.level,difficulty:x.difficulty,title:x.title,
    prompt:x.prompt,stimulus:x.stimulus,options:x.options,hint:x.hint };
}
function ixAnswerEqual(a,b) {
  const norm = v => String(v == null ? '' : v).trim().toLowerCase().replace(/\s+/g,' ');
  if (Array.isArray(b)) {
    if (!Array.isArray(a) || a.length !== b.length) return false;
    return a.every((v,i) => norm(v) === norm(b[i]));
  }
  return norm(a) === norm(b);
}
function ixSkillEvidence(id, skill) {
  const rs = rows(IXA()).filter(r => String(r[2]) === String(id) && String(r[5]) === skill && +r[13] === 1);
  const n = rs.length, correct = rs.filter(r => +r[12] === 1).length;
  const hints = rs.filter(r => +r[15] === 1).length;
  const errors = {};
  rs.filter(r => +r[12] !== 1).forEach(r => { const k=String(r[16] || 'other'); errors[k]=(errors[k]||0)+1; });
  const pattern = Object.keys(errors).sort((a,b)=>errors[b]-errors[a]).slice(0,3).map(k=>k+':'+errors[k]).join('; ');
  const s=IXE(), all=rows(s), idx=all.findIndex(r=>String(r[0])===String(id)&&String(r[1])===skill);
  const row=[id,skill,n?Math.round(correct/n*100):null,n,correct,rs.reduce((v,r)=>v+(+r[10]||1),0),n?Math.round(hints/n*100):0,pattern,rs.length?rs[rs.length-1][17]:'',new Date()];
  if(idx<0)s.appendRow(row);else s.getRange(idx+2,1,1,row.length).setValues([row]);
  return {skill,accuracy:n?Math.round(correct/n*100):null,n,correct,hintRate:n?Math.round(hints/n*100):0,errorPattern:pattern};
}
function ixChooseFocus(id) {
  const skills=['l','r','s','w'], ev=rows(IXE()).filter(r=>String(r[0])===String(id));
  const map={}; skills.forEach(k=>map[k]=ev.find(r=>r[1]===k));
  const measured=skills.filter(k=>map[k] && +map[k][3]>=2 && map[k][2]!=='' && map[k][2]!=null);
  if(measured.length) {
    measured.sort((a,b)=>(+map[a][2])-(+map[b][2]) || (+map[a][3])-(+map[b][3]));
    return {skill:measured[0],reason:'Ưu tiên '+({l:'Listening',r:'Reading',s:'Speaking',w:'Writing'}[measured[0]])+' vì độ chính xác gần đây thấp nhất trong các kỹ năng đã có ít nhất 2 bằng chứng.'};
  }
  skills.sort((a,b)=>(+(map[a]&&map[a][3]||0))-(+(map[b]&&map[b][3]||0)));
  const min=+(map[skills[0]]&&map[skills[0]][3]||0), tied=skills.filter(k=>(+(map[k]&&map[k][3]||0))===min);
  const prior=rows(IXS()).filter(r=>String(r[1])===String(id)&&r[3]==='practice').length;
  const selected=tied[prior%tied.length];
  return {skill:selected,reason:'Giai đoạn thăm dò: ưu tiên kỹ năng có ít bằng chứng nhất; chưa đủ dữ liệu để kết luận kỹ năng yếu.'};
}
function ixLoadActive() {
  ixSeed();
  return rows(IXI()).map(ixParse).filter(x=>x.active);
}


/* ---------- AEL 2.5.8: Báo cáo tiến bộ cá nhân và tổng hợp nghiên cứu ---------- */
const GROWTH_SKILLS = ['v','g','l','r','s','w'];
const GROWTH_NAMES = {v:'Từ vựng',g:'Ngữ pháp',l:'Nghe',r:'Đọc',s:'Nói',w:'Viết'};
function assessmentByStudent(id) {
  const rounds = {pre:{},post:{},late:{}};
  // Quiz khách quan: điểm theo từng miền V/G/L/R được ghi trong Events.extra.
  rows(EV()).filter(r=>String(r[1])===String(id)&&String(r[4])==='quiz'&&['pre','post','late'].includes(String(r[5]))).forEach(r=>{
    let by={}; try { by=JSON.parse(String(r[7]||'{}')); } catch(e) {}
    rounds[String(r[5])]._quiz={v:by.v==null?null:+by.v,g:by.g==null?null:+by.g,l:by.l==null?null:+by.l,r:by.r==null?null:+by.r,overall:+r[6],ts:r[0]};
  });
  // Speaking và Writing: lấy trung bình các phiếu chấm hợp lệ trong từng đợt.
  const speak={pre:[],post:[],late:[]}, write={pre:[],post:[],late:[]};
  rows(SPK()).filter(r=>String(r[2])===String(id)&&speak[String(r[3])]).forEach(r=>speak[String(r[3])].push(+r[8]));
  rows(WRT()).filter(r=>String(r[2])===String(id)&&write[String(r[3])]).forEach(r=>write[String(r[3])].push(+r[8]));
  ['pre','post','late'].forEach(k=>{
    const q=rounds[k]._quiz||{};
    rounds[k]={v:q.v==null?null:q.v,g:q.g==null?null:q.g,l:q.l==null?null:q.l,r:q.r==null?null:q.r,
      s:speak[k].length?Math.round(speak[k].reduce((a,b)=>a+b,0)/speak[k].length):null,
      w:write[k].length?Math.round(write[k].reduce((a,b)=>a+b,0)/write[k].length):null,
      quizOverall:q.overall==null?null:q.overall,speakingRaters:speak[k].length,writingRaters:write[k].length};
  });
  return rounds;
}
function growthForStudent(id) {
  const rounds=assessmentByStudent(id), growth={};
  GROWTH_SKILLS.forEach(k=>{const a=rounds.pre[k],b=rounds.post[k];growth[k]={name:GROWTH_NAMES[k],pre:a,post:b,delta:a==null||b==null?null:b-a};});
  const hist=rows(ADH()).filter(r=>String(r[1])===String(id)).slice(-12).reverse().map(r=>({
    ts:r[0],grp:r[2],source:r[3],mode:r[4],level:r[5],focus:r[6],items:r[7],reason:r[8],algorithm:r[9]
  }));
  return {rounds,growth,adaptationHistory:hist,hasPrePost:GROWTH_SKILLS.some(k=>growth[k].delta!=null)};
}
function researchGrowthSummary() {
  const students=rows(ST()).filter(r=>!isTest(String(r[0]))&&!withdrawn(r)&&(!rosterOn()||consentOK(r))), result={};
  ['TN1','TN2','DC'].forEach(grp=>{
    const members=students.filter(r=>String(r[2])===grp), per={}; GROWTH_SKILLS.forEach(k=>per[k]={pre:0,post:0,delta:0,n:0});
    let pairedStudents=0;
    members.forEach(s=>{
      const g=growthForStudent(String(s[0])).growth; let paired=false;
      GROWTH_SKILLS.forEach(k=>{const x=g[k];if(x.pre!=null&&x.post!=null){per[k].pre+=x.pre;per[k].post+=x.post;per[k].delta+=x.delta;per[k].n++;paired=true;}});
      if(paired)pairedStudents++;
    });
    GROWTH_SKILLS.forEach(k=>{const x=per[k];x.pre=x.n?Math.round(x.pre/x.n*10)/10:null;x.post=x.n?Math.round(x.post/x.n*10)/10:null;x.delta=x.n?Math.round(x.delta/x.n*10)/10:null;});
    result[grp]={registered:members.length,pairedStudents,skills:per};
  });
  return {groups:result,warning:'Thống kê mô tả trên các trường hợp có dữ liệu ghép cặp; chưa phải kiểm định thống kê và không tự chứng minh quan hệ nhân quả.'};
}


const contentRows = A => rows(CSUB()).filter(r => A.role === 'admin' || String(r[1]) === A.tid);
function contentSubmit(d) {
  const A = tch(d), cid = String(d.cid || '').trim().toUpperCase();
  if (A.role !== 'teacher') throw 'Chỉ giáo viên mới được gửi học liệu';
  const cr = ownClass(A, cid);
  const kind = d.kind === 'lesson' ? 'lesson' : 'exercise';
  const title = String(d.title || d.name || '').trim().slice(0,100);
  const source = String(d.text || '').trim();
  if (!title) throw 'Vui lòng nhập tên học liệu';
  if (source.length < 20 || source.length > 200000) throw 'Nội dung phải từ 20 đến 200.000 ký tự';
  const parsed = doParse({text:source,kind,name:title}, false);
  if (parsed.errors && parsed.errors.length) throw 'Học liệu còn lỗi: ' + parsed.errors[0].msg;
  const id = 'CS' + Utilities.getUuid().replace(/-/g,'').slice(0,12).toUpperCase();
  CSUB().appendRow([id,A.tid,A.name,cid,String(cr[3]||''),kind,title,source,'draft',new Date(),'','1','']);
  CVERS().appendRow([id,1,A.tid,title,kind,source,'draft',new Date(),'']);
  return {ok:1,submission_id:id,status:'draft',version:1,preview:parsed};
}
function contentReview(d) {
  const A=tch(d), id=String(d.submission_id||'');
  const t=CSUB(), rr=rows(t), i=rr.findIndex(r=>String(r[0])===id);
  if(i<0) throw 'Không tìm thấy đề xuất học liệu';
  const r=rr[i];
  if(A.role!=='teacher' || String(r[1])!==A.tid) throw 'Chỉ giáo viên đã gửi mới được thẩm định học liệu này';
  if(String(r[8])!=='draft') throw 'Học liệu không còn ở trạng thái bản nháp';
  const action=String(d.action||'');
  if(!['approve','reject'].includes(action)) throw 'Thao tác không hợp lệ';
  const note=String(d.note||'').slice(0,1000);
  if(action==='reject' && !note.trim()) throw 'Vui lòng ghi lý do chỉnh sửa/từ chối';
  t.getRange(i+2,9).setValue(action==='approve'?'approved':'revision_required'); t.getRange(i+2,11).setValue(new Date()); t.getRange(i+2,13).setValue(note);
  const vr=rows(CVERS()), vi=vr.findIndex(x=>String(x[0])===id&&Number(x[1])===Number(r[11]||1)); if(vi>=0){CVERS().getRange(vi+2,7).setValue(action==='approve'?'approved':'revision_required');CVERS().getRange(vi+2,9).setValue(note);}
  return {ok:1,status:action==='approve'?'approved':'revision_required'};
}
function contentList(d) {
  const A=tch(d);
  return {rows:contentRows(A).reverse().map(r=>({submission_id:r[0],teacher_id:r[1],teacher_name:r[2],class_id:r[3],group_code:r[4],kind:r[5],title:r[6],status:r[8],created_at:r[9],reviewed_at:r[10],version:r[11],note:r[12]}))};
}

function contentPreview(d) { const A=tch(d); if(A.role!=='teacher') throw 'Chỉ giáo viên được dùng trình xem trước'; ownClass(A,d.cid); return doParse({text:d.text,kind:d.kind,name:d.title},false); }
function contentGet(d) { const A=tch(d), id=String(d.submission_id||''), r=rows(CSUB()).find(x=>String(x[0])===id); if(!r) throw 'Không tìm thấy học liệu'; if(A.role!=='teacher'||String(r[1])!==A.tid) throw 'Không có quyền xem học liệu'; return {submission_id:r[0],class_id:r[3],kind:r[5],title:r[6],text:r[7],status:r[8],version:r[11]}; }
function contentPublications(d) { const A=tch(d); if(A.role!=='teacher') throw 'Chỉ giáo viên được xem bản phát hành'; const own=rows(CLS()).filter(c=>String(c[2])===A.tid).map(c=>String(c[0])); return {rows:rows(CPUB()).filter(x=>own.includes(String(x[3]))).reverse().map(x=>({publication_id:x[0],submission_id:x[1],version:x[2],class_id:x[3],title:x[5],kind:x[6],active:+x[9]})).filter(x=>x.active)}; }
function contentUpdate(d) {
  const A=tch(d), id=String(d.submission_id||''), t=CSUB(), R=rows(t), i=R.findIndex(r=>String(r[0])===id);
  if(i<0) throw 'Không tìm thấy học liệu'; const r=R[i];
  if(A.role!=='teacher'||String(r[1])!==A.tid) throw 'Chỉ người tạo học liệu mới được chỉnh sửa';
  if(!['draft','revision_required'].includes(String(r[8]))) throw 'Chỉ bản nháp hoặc học liệu cần chỉnh sửa mới được cập nhật';
  const title=String(d.title||'').trim().slice(0,100), source=String(d.text||'').trim(), kind=d.kind==='lesson'?'lesson':'exercise';
  if(!title) throw 'Vui lòng nhập tên học liệu';
  const parsed=doParse({text:source,kind,name:title},false); if(parsed.errors&&parsed.errors.length) throw 'Học liệu còn lỗi: '+parsed.errors[0].msg;
  const ver=Math.max(1,Number(r[11])||1)+1, now=new Date();
  if(!rows(CVERS()).some(x=>String(x[0])===id&&Number(x[1])===Number(r[11]||1))) CVERS().appendRow([id,Number(r[11]||1),A.tid,r[6],r[5],r[7],r[8],r[9],'Snapshot imported from legacy submission']);
  t.getRange(i+2,6,1,4).setValues([[kind,title,source,'draft']]); t.getRange(i+2,11,1,3).setValues([['',ver,'']]);
  CVERS().appendRow([id,ver,A.tid,title,kind,source,'draft',now,'']);
  return {ok:1,version:ver,status:'draft',preview:parsed};
}
function contentHistory(d) {
  const A=tch(d), id=String(d.submission_id||''), R=rows(CSUB()), r=R.find(x=>String(x[0])===id);
  if(!r) throw 'Không tìm thấy học liệu'; if(A.role!=='teacher'||String(r[1])!==A.tid) throw 'Không có quyền xem lịch sử học liệu';
  return {rows:rows(CVERS()).filter(x=>String(x[0])===id).reverse().map(x=>({version:x[1],title:x[3],kind:x[4],status:x[6],saved_at:x[7],note:x[8]}))};
}
function contentRestore(d) {
  const A=tch(d), id=String(d.submission_id||''), target=Number(d.version), t=CSUB(), R=rows(t), i=R.findIndex(x=>String(x[0])===id);
  if(i<0) throw 'Không tìm thấy học liệu'; const r=R[i]; if(A.role!=='teacher'||String(r[1])!==A.tid) throw 'Không có quyền khôi phục học liệu';
  if(!['draft','revision_required'].includes(String(r[8]))) throw 'Chỉ khôi phục khi học liệu chưa được duyệt/phát hành; hãy tạo yêu cầu chỉnh sửa trước.';
  const old=rows(CVERS()).find(x=>String(x[0])===id&&Number(x[1])===target); if(!old) throw 'Không tìm thấy phiên bản cần khôi phục';
  const ver=Math.max(1,Number(r[11])||1)+1, now=new Date(); t.getRange(i+2,6,1,4).setValues([[old[4],old[3],old[5],'draft']]); t.getRange(i+2,11,1,3).setValues([['',ver,'']]);
  CVERS().appendRow([id,ver,A.tid,old[3],old[4],old[5],'draft',now,'Khôi phục từ phiên bản '+target]); return {ok:1,version:ver,restored_from:target};
}
function contentPublish(d) {
  const A=tch(d), id=String(d.submission_id||''), R=rows(CSUB()), i=R.findIndex(x=>String(x[0])===id);
  if(i<0) throw 'Không tìm thấy học liệu'; const r=R[i];
  if(A.role!=='teacher'||String(r[1])!==A.tid) throw 'Chỉ giáo viên tạo học liệu mới được phát hành';
  if(String(r[8])!=='approved') throw 'Chỉ học liệu đã được giáo viên tự duyệt mới được phát hành';
  const c=ownClass(A,r[3]); if(String(c[3])!==String(r[4])) throw 'Nhóm lớp đã thay đổi; cần rà soát học liệu trước khi phát hành';
  if(String(c[3])==='DC') throw 'Không phát hành học liệu can thiệp vào lớp ĐC; cần giữ nguyên chương trình đối chứng đã phê duyệt.';
  if(d.protocol_confirmed!==true) throw 'Cần xác nhận học liệu phù hợp đề cương nghiên cứu đã được phê duyệt';
  const active=rows(CPUB()).filter(x=>String(x[1])===id&&+x[9]===1);
  if(active.some(x=>String(x[2])===String(r[11])&&String(x[3])===String(r[3]))) throw 'Phiên bản này đã được phát hành cho lớp';
  const pid='PUB'+Utilities.getUuid().replace(/-/g,'').slice(0,12).toUpperCase();
  CPUB().appendRow([pid,id,Number(r[11])||1,String(r[3]),String(r[4]),String(r[6]),String(r[5]),new Date(),A.tid,1]);
  return {ok:1,publication_id:pid,class_id:r[3],version:r[11]};
}
function contentRevoke(d) {
  const A=tch(d), id=String(d.publication_id||''), t=CPUB(), R=rows(t), i=R.findIndex(x=>String(x[0])===id);
  if(i<0) throw 'Không tìm thấy bản phát hành'; const sub=rows(CSUB()).find(x=>String(x[0])===String(R[i][1]));
  if(A.role!=='teacher'||!sub||String(sub[1])!==A.tid) throw 'Không có quyền thu hồi học liệu';
  t.getRange(i+2,10).setValue(0); return {ok:1,revoked:true};
}
function studentContentCatalog(d) {
  const S=stu(d), P=rows(CPUB()).filter(x=>+x[9]===1&&String(x[3])===String(S.cls)&&String(x[4])===String(S.grp));
  return {rows:P.map(x=>({publication_id:x[0],title:x[5],kind:x[6],version:x[2],published_at:x[7]})).reverse()};
}
function studentContentOpen(d) {
  const S=stu(d), pid=String(d.publication_id||''), pub=rows(CPUB()).find(x=>String(x[0])===pid&&+x[9]===1&&String(x[3])===String(S.cls)&&String(x[4])===String(S.grp));
  if(!pub) throw 'Học liệu không được phát hành cho lớp/nhóm của bạn';
  const v=rows(CVERS()).find(x=>String(x[0])===String(pub[1])&&Number(x[1])===Number(pub[2]));
  if(!v) throw 'Không tìm thấy phiên bản học liệu';
  return {title:v[3],kind:v[4],text:v[5],version:v[1]};
}

const H = {
  content_submit(d) { return contentSubmit(d); },
  content_list(d) { return contentList(d); },
  content_review(d) { return contentReview(d); },
  content_update(d) { return contentUpdate(d); },
  content_get(d) { return contentGet(d); },
  content_preview(d) { return contentPreview(d); },
  content_publications(d) { return contentPublications(d); },
  content_history(d) { return contentHistory(d); },
  content_restore(d) { return contentRestore(d); },
  content_publish(d) { return contentPublish(d); },
  content_revoke(d) { return contentRevoke(d); },
  content_catalog(d) { return studentContentCatalog(d); },
  content_open(d) { return studentContentOpen(d); },
  /* ===== Học sinh ===== */
  login(d) {
    const l = LockService.getScriptLock(); l.waitLock(10000);
    try {
      const id = String(d.id || '').trim().toUpperCase(), cls = String(d.cls || '').trim().toUpperCase(), pin = String(d.pin || '');
      if (!/^[A-Z0-9_-]{2,20}$/.test(id)) throw 'Mã học sinh không hợp lệ';
      if (!/^\d{4,6}$/.test(pin)) throw 'PIN gồm 4–6 chữ số';
      const s = ST(), R = rows(s), i = R.findIndex(r => String(r[0]).toUpperCase() == id), cache = CacheService.getScriptCache(), fk = 'f:' + id;
      if (+cache.get(fk) >= 5) throw 'Sai PIN quá 5 lần. Hãy đợi 10 phút hoặc nhờ giáo viên đặt lại PIN.';
      let r;
      if (i < 0) {
        if (rosterOn()) throw 'Mã này chưa có trong danh sách nghiên cứu. Hãy hỏi giáo viên.';
        if (!cls) throw 'Thiếu lớp';
        const salt = Utilities.getUuid(); r = [id, cls, assign(R, cls), new Date(), sha(salt + pin), salt]; s.appendRow(r);
      } else {
        r = R[i];
        if (!r[4] && rosterOn()) throw 'Tài khoản chưa có PIN. Hãy nhận PIN từ giáo viên.';
        if (!r[4]) { const salt = Utilities.getUuid(); s.getRange(i + 2, 5, 1, 2).setValues([[sha(salt + pin), salt]]); }
        else if (sha(r[5] + pin) != r[4]) { cache.put(fk, String((+cache.get(fk) || 0) + 1), 600); throw 'Sai PIN'; }
        else cache.remove(fk);
        gate(r);
      }
      EV().appendRow(evRow({ id, cls: r[1], grp: r[2] }, 'login'));
      return { id, cls: r[1], grp: r[2], t: mkTok(id) };
    } finally { l.releaseLock(); }
  },
  me(d) {
    const s = stu(d), st = state(s.id, s.grp), o = Object.assign({ grp: s.grp, open: qzOpen(), maxLevel: MAX_LEVEL }, st);
    if (s.grp != 'DC' && st.place != null) { const rc = recommend(s.id, st.level, true); o.profile = rc.profile; if (s.grp == 'TN1') { o.rec = rc.top; o.recList = rc.list; } }
    return o;
  },
  orientationStatus(d) {
    const s=stu(d), a=rows(ORI()).filter(r=>String(r[1])===s.id);
    return {done:a.some(r=>String(r[3])==='complete'&&String(r[4])==='done'),steps:a.filter(r=>String(r[3])!=='complete').map(r=>String(r[3])),group:s.grp};
  },
  orientationSave(d) {
    const s=stu(d), step=String(d.step||''), status=String(d.status||'viewed');
    if(!['welcome','discover','journey','challenge','complete'].includes(step)) throw 'Bước giới thiệu không hợp lệ';
    if(!['viewed','done','skipped'].includes(status)) throw 'Trạng thái giới thiệu không hợp lệ';
    if(step==='complete'&&status!=='done') throw 'Trạng thái hoàn tất không hợp lệ';
    if(step==='complete') {
      const seen=rows(ORI()).filter(r=>String(r[1])===s.id);
      const required=['welcome','discover','journey'];
      if(required.some(k=>!seen.some(r=>String(r[3])===k&&String(r[4])==='done')) ||
         !seen.some(r=>String(r[3])==='challenge'&&['done','skipped'].includes(String(r[4]))))
        throw 'Hãy hoàn thành các bước giới thiệu trước khi vào trang học.';
    }
    ORI().appendRow([new Date(),s.id,s.grp,step,status,VER]);
    return {ok:1,done:step==='complete'&&status==='done'};
  },
  growth(d) { const s=stu(d); return growthForStudent(s.id); },
  researchGrowth(d) { chk(d); return researchGrowthSummary(); },
  wprompt(d) {
    const s = stu(d); if (s.grp == 'DC') throw 'Nhóm đối chứng không dùng phần luyện viết'; const st = state(s.id, s.grp);
    if (st.place == null) throw 'Hãy làm bài xếp Level trước';
    const ps = []; for (let l = st.level; l >= Math.max(0, st.level - 1); l--) WPROMPT[l].forEach((t, i) => ps.push({ k: l + '-' + i, t, min: WMIN[l] }));
    return { prompts: ps, level: st.level };
  },
  write(d) { // bài viết ngắn: lưu để giáo viên chấm theo rubric; AI chỉ nhận xét hỗ trợ, không cho điểm
    const s = stu(d); if (s.grp == 'DC') throw 'Nhóm đối chứng không dùng phần luyện viết'; const st = state(s.id, s.grp);
    const m = String(d.k || '').match(/^(\d)-(\d)$/); if (!m || +m[1] > st.level || !WPROMPT[+m[1]] || !WPROMPT[+m[1]][+m[2]]) throw 'Đề viết không hợp lệ';
    const lv = +m[1], prompt = WPROMPT[lv][+m[2]], text = clean(d.text || '').replace(/\s+/g, ' ').trim(), words = nwords(text);
    if (words < WMIN[lv]) throw 'Bài viết cần ít nhất ' + WMIN[lv] + ' từ (hiện có ' + words + ').'; if (words > 200) throw 'Bài viết tối đa 200 từ.';
    if (rows(WR()).filter(r => String(r[1]) == s.id).length >= 60) throw 'Bạn đã dùng hết số lượt luyện viết.';
    let fb = ''; try { fb = String(gem('You give brief, kind feedback on a short English text written by a Vietnamese high-school student at level ' + lv + ' of 3. Reply in at most 70 words: one thing done well, then at most two corrections each showing the corrected sentence, then one short tip in Vietnamese. Never give a score or grade. Do not rewrite the whole text. Task: ' + prompt, [{ role: 'user', parts: [{ text: text }] }]) || '').slice(0, 600); } catch (e) { fb = ''; }
    const essayId = Utilities.getUuid(); WR().appendRow([new Date(), s.id, s.grp, lv, prompt, text, words, fb, essayId]); EV().appendRow(evRow(s, 'write', m[1] + '-' + m[2], words)); EV().appendRow(evRow(s, 'wtime', m[1] + '-' + m[2], Math.max(0, Math.min(3600, Math.round(+d.secs || 0))), words));
    return { saved: 1, words, fb };
  },

  next(d) { // lấy bộ câu hỏi (không kèm đáp án)
    const s = stu(d), st = state(s.id, s.grp), m = d.mode; let items, nxRec = null;
    if (m == 'place') { if (st.place != null) throw 'Bạn đã làm bài xếp Level'; items = placeItems().map(x => pub(x, 0)); }
    else if (m == 'quiz') {
      if (KEYS.indexOf(d.k) < 0) throw 'Bài kiểm tra không hợp lệ';
      if (!qzOpen()[d.k]) throw 'Bài kiểm tra này chưa mở';
      if (d.k in st.quiz) throw 'Bạn đã làm bài kiểm tra này';
      items = qzItems(d.k).map(x => pub(x, 0));
    } else if (m == 'practice' || m == 'listen' || m == 'speak' || m == 'read') {
      if (s.grp == 'DC') throw 'Nhóm đối chứng không dùng phần luyện tập';
      if (st.place == null) throw 'Hãy làm bài xếp Level trước';
      if (m == 'speak' && !d.asr) throw 'Trình duyệt chưa hỗ trợ nhận dạng giọng nói. Hãy dùng Chrome hoặc Edge.';
      let rec = null, po = { mode: m, code: d.code ? String(d.code) : '', asr: !!d.asr };
      if (m == 'practice' && s.grp == 'TN1' && !po.code) { // nhóm thích ứng: ưu tiên kỹ năng được đề xuất, ghi lại lịch sử đề xuất
        const rc = recommend(s.id, st.level, po.asr), candidate = confidenceCandidate(rc);
        // Ghi đối chiếu thuật toán A/B, nhưng giữ nguyên thuật toán A làm cơ chế đang vận hành.
        logRecommendationComparison(s.id, s.grp, st.level, rc, candidate);
        const pick = rc.top.skill != 'w' && rc.top.feasible ? rc.top : rc.list.find(x => x.skill != 'w' && x.feasible);
        if (pick) { po.skill = pick.skill; rec = { skill: pick.skill, name: pick.name, why: rc.top.pinned && rc.top.skill == pick.skill ? rc.top.why : pick.why, pinned: !!(rc.top.pinned && rc.top.skill == pick.skill) }; RC().appendRow([new Date(), s.id, s.grp, st.level, pick.skill, pick.score, rec.why, VER, rec.pinned ? 'giáo viên ghim' : 'tự động']); ADH().appendRow([new Date(),s.id,s.grp,'core-practice',m,st.level,pick.skill,'',rec.why,'baseline-A']); }
      }
      items = pickPractice(s.id, st.level, po); if (rec) nxRec = rec;
      if (!items.length) throw 'Chưa có bài phù hợp ở Level này.';
    } else throw 'Chế độ không hợp lệ';
    CacheService.getScriptCache().put('nx:' + s.id, JSON.stringify({ m, k: d.k || '', ids: items.map(x => x.i), t: Date.now(), asr: d.asr ? 1 : 0 }), 21600);
    return nxRec ? { items, rec: nxRec } : { items };
  },

  submit(d) { // chấm bài ở máy chủ
    const s = stu(d), cache = CacheService.getScriptCache(), raw = cache.get('nx:' + s.id);
    if (!raw) throw 'Phiên làm bài đã hết hạn, hãy bắt đầu lại';
    const nx = JSON.parse(raw); cache.remove('nx:' + s.id);
    const secs = Math.round((Date.now() - nx.t) / 1000), minPer = +(P.getProperty('MIN_SECS_PER_ITEM') || 2);
    if (secs < nx.ids.length * minPer) throw 'Nộp bài quá nhanh, hãy làm lại';
    const A = d.ans || {}, res = nx.ids.map(id => getItem(id)).filter(x => x).map(x => { const g = grade(x, A[x.id]); return { x, g, ok: g.ok }; });
    if (!res.length) throw 'Bài đã bị gỡ, hãy bắt đầu lại';
    const ok = res.filter(r => r.ok).length, acc = Math.round(ok / res.length * 100), now = new Date(), mode = nx.m == 'quiz' ? 'quiz:' + nx.k : nx.m;
    const st = state(s.id, s.grp);
    const log = IT(); res.forEach(r => log.appendRow([now, s.id, s.grp, r.x.id, r.x.s, r.x.lv, r.ok ? 1 : 0, mode, r.g.sc, String(r.g.ans).slice(0, 120)]));
    const ev = EV(), talk = Math.max(0, Math.min(600, Math.round(+d.talk || 0)));
    if (talk > 0 && nx.m == 'speak') ev.appendRow(evRow(s, 'talk', 'speak', talk));
    if (nx.m == 'place') {
      let p = 0; for (let l = 0; l < 4; l++) { const g = res.filter(r => r.x.lv == l); if (g.filter(r => r.ok).length >= 2) p++; else break; }
      p = Math.min(p, MAX_LEVEL); ev.appendRow(evRow(s, 'place', '', p, acc));
      return { place: p, acc, level: p };
    }
    if (nx.m == 'quiz') {
      const by = {}; ['v', 'g', 'l', 'r'].forEach(k => { const g = res.filter(r => r.x.s == k); by[k] = g.length ? Math.round(g.filter(r => r.ok).length / g.length * 100) : null; });
      ev.appendRow(evRow(s, 'quiz', nx.k, acc, JSON.stringify(by)));
      return { pc: acc, by };
    }
    // luyện tập
    let lv = st.level, sk = st.streak, low = st.low || 0, reason = '';
    ev.appendRow(evRow(s, 'session', st.level, acc, secs));
    if (s.grp == 'TN1') {
      if (acc >= 80) { low = 0; sk = Math.min(3, sk + 1); if (sk >= 3 && lv < MAX_LEVEL) { lv++; sk = 0; reason = 'Lên Level: đạt ≥80% ba buổi liên tiếp'; } else reason = lv >= MAX_LEVEL && sk >= 3 ? 'Đã ở Level cao nhất hiện có (Level 4–5 đang nâng cấp)' : 'Đạt ≥80% (' + sk + '/3 buổi liên tiếp)'; }
      else if (acc < 50) { sk = 0; low++; if (low >= 2 && lv > 0) { lv--; low = 0; reason = 'Xuống Level: dưới 50% hai buổi liên tiếp'; } else reason = 'Củng cố: dưới 50%, giữ Level và ôn lại câu sai'; }
      else { sk = 0; low = 0; reason = acc <= 85 ? 'Vừa sức (70–85%): giữ Level' : 'Giữ Level, cần ≥80% ba buổi liên tiếp để lên'; }
      ev.appendRow(evRow(s, 'level', reason, lv, sk + ',' + low));
      return { acc, level: lv, streak: sk, reason, changed: lv != st.level, results: resOut(res) };
    }
    lv = Math.min(MAX_LEVEL, Math.floor((st.sessions + 1) / 2));
    return { acc, level: lv, streak: 0, reason: 'Lộ trình cố định: mỗi 2 buổi luyện lên 1 Level', changed: lv != st.level, results: resOut(res) };
  },

  coach(d) {
    const s = stu(d); if (s.grp == 'DC') throw 'Nhóm đối chứng không dùng AI Coach';
    const st = state(s.id, s.grp); if (st.coach >= 200) throw 'Bạn đã dùng hết số lượt AI Coach.';
    const role = ROLES[d.role] ? d.role : 'a classmate';
    let m = (d.msgs || []).slice(-8).map(x => ({ r: x.r == 'u' ? 'u' : 'm', t: clean(x.t) }));
    while (m.length && m[0].r != 'u') m.shift();
    if (!m.length || m[m.length - 1].r != 'u') throw 'Hãy nhập một câu để bắt đầu';
    const n = [4, 6, 10, 14][st.level];
    const sys = 'You are a friendly English conversation partner playing the role of ' + role + ' for a Vietnamese high-school student at CEFR ' + ['below A1', 'A1', 'A1+ to A2', 'A2'][st.level] + '. Use very simple words and short sentences (max ' + n + ' words per sentence, at most 2 sentences per reply). Ask one simple question each turn. If the student makes a mistake, gently give the corrected sentence once, then continue. If the student writes Vietnamese, give a short English hint. Only talk about school, family, hobbies and daily life. Never ask for or repeat personal information (full name, address, phone number, school name). Politely redirect anything unsafe or off-topic. Never do the student\'s homework: do not give answers to exercises or tests, do not translate whole texts and do not write essays or paragraphs for the student; if asked, say you will give a small hint instead and ask the student to try first.';
    let text = gem(sys, m.map(x => ({ role: x.r == 'u' ? 'user' : 'model', parts: [{ text: x.t }] })));
    if (!text) throw 'AI chưa phản hồi được, thử lại sau.';
    text = String(text).slice(0, 400);
    const last = m[m.length - 1].t;
    if (ASK_RE.test(last)) EV().appendRow(evRow(s, 'aiflag', 'ask_answer', 1, last.length));
    AL().appendRow([new Date(), s.id, s.grp, role, P.getProperty('MODEL') || 'gemini-2.0-flash', last, text, '']);
    EV().appendRow(evRow(s, 'coach', role, 1, last.length));
    const sp = Math.max(0, Math.min(120, Math.round(+d.secs || 0))); if (sp > 0) EV().appendRow(evRow(s, 'talk', 'coach', sp));
    return { text, left: 200 - st.coach - 1 };
  },
  flag(d) { const s = stu(d); EV().appendRow(evRow(s, 'flag', 'coach', 1, clean(d.text || ''))); return { ok: 1 }; },

  lessons(d) {
    const s = stu(d); if (s.grp == 'DC') throw 'Nhóm đối chứng không dùng phần bài học'; const st = state(s.id, s.grp), on = activeBatches();
    return { rows: rows(LES()).filter(r => on[r[1]] && +r[2] <= st.level).map(r => ({ id: r[0], level: +r[2], title: r[3], code: (rows(BT()).find(b => b[0] == r[1]) || [])[6] || '' })).sort((a, b) => b.level - a.level || String(a.title).localeCompare(b.title)) };
  },
  lesson(d) {
    const s = stu(d); if (s.grp == 'DC') throw 'Nhóm đối chứng không dùng phần bài học'; const st = state(s.id, s.grp), on = activeBatches(), r = rows(LES()).find(r => r[0] == d.lid && on[r[1]]);
    if (!r || +r[2] > st.level) throw 'Không tìm thấy bài học hoặc chưa mở ở Level của bạn';
    EV().appendRow(evRow(s, 'lesson', r[0], 1)); const video=rows(VA()).filter(v=>String(v[1])==String(r[1]) && +v[7]==1).slice(-1)[0]; return { data: JSON.parse(r[4]), video: video ? {url:video[3],captions:video[4],title:video[2]} : null };
  },
  shadow(d) { // đọc theo câu mẫu trong bài học: chỉ phản hồi, không tính vào Level
    const s = stu(d); if (s.grp == 'DC') throw 'Nhóm đối chứng không dùng phần này';
    const ref = String(d.ref || '').slice(0, 200), w = wscore(ref, String(d.text || '').slice(0, 200)), secs = Math.max(0, Math.min(120, Math.round(+d.secs || 0)));
    EV().appendRow(evRow(s, 'shadow', String(d.lesson || '').slice(0, 30), w.sc, secs)); return { sc: w.sc, d: w.d };
  },
  /* ===== Giáo viên ===== */
  video_attach(d) { return attachCanvaVideo(d); },
  video_create(d) { return makeAvatarVideo(d); },
  video_status(d) { return refreshAvatarVideo(d); },
  video_jobs(d) { chk(d); return {rows:rows(VJ()).slice(-30).reverse().map(r=>({job_id:r[0],batch:r[1],status:r[2],video_url:r[5],error:r[7],title:r[10]}))}; },
  preview(d) { chk(d); return doParse(d, false); },
  importfile(d) { chk(d); return doParse(d, true); },
  dialogue_generate(d) { return generateDialogue(d); },
  dialogue_save(d) { return saveGeneratedDialogue(d); },
  batches(d) { chk(d); return { rows: rows(BT()).map(r => ({ batch: r[0], name: r[1], kind: r[2], count: r[3], active: +r[4] == 1, ts: r[5], code: r[6] })).reverse() }; },
  setbatch(d) { chk(d); const t = BT(), i = rows(t).findIndex(r => r[0] == d.batch); if (i < 0) throw 'Không tìm thấy bộ bài'; t.getRange(i + 2, 5, 1, 1).setValues([[d.active ? 1 : 0]]); return { ok: 1 }; },
  delbatch(d) { chk(d); const b = String(d.batch || ''); if (!b) throw 'Thiếu mã bộ bài'; const n = delRows(BK(), 1, b) + delRows(LES(), 1, b); delRows(BT(), 0, b); return { removed: n }; },
  stats(d) { const A = tch(d); return buildStats(false, A.role === 'admin' ? null : scopeIds(A)); },
  student(d) { // hồ sơ một học sinh: radar kỹ năng, đề xuất và lịch sử
    const A = tch(d); const id = String(d.sid || '').trim().toUpperCase(), r = ownRow(A, id);
    const st = state(id, r[2]), rc = recommend(id, st.level, true), idl = x => String(x[1]).toUpperCase() == id;
    return { id, cls: r[1], grp: r[2], level: st.level, place: st.place, sessions: st.sessions, recent: st.recent, profile: rc.profile, list: rc.list, pin: rc.pin,
      recs: rows(RC()).filter(idl).slice(-12).reverse().map(x => [x[0], x[4], x[6], x[8]]), notes: rows(NT()).filter(idl).slice(-12).reverse().map(x => [x[0], x[2], x[3], x[4]]) };
  },
  setlevel(d) { // giáo viên đặt Level cho nhóm thích ứng (ghi lại lý do); TN2 và ĐC giữ nguyên để bảo toàn đối chứng
    const A = tch(d); const id = String(d.sid || '').trim().toUpperCase(), r = ownRow(A, id);
    if (r[2] != 'TN1') throw 'Chỉ đổi Level cho nhóm TN1. Nhóm TN2 (lộ trình cố định) và ĐC giữ nguyên để bảo toàn thiết kế đối chứng.';
    const lv = Math.round(+d.level); if (!(lv >= 0 && lv <= MAX_LEVEL)) throw 'Level từ 0 đến ' + MAX_LEVEL; const why = String(d.reason || '').trim().slice(0, 150); if (!why) throw 'Hãy ghi lý do điều chỉnh';
    const s = { id, cls: r[1], grp: r[2] }; EV().appendRow(evRow(s, 'level', 'Giáo viên đặt Level: ' + why, lv, '0,0')); NT().appendRow([new Date(), id, 'level', lv + ': ' + why, A.tid]); return { ok: 1 };
  },
  pin(d) { const A = tch(d); const id = String(d.sid || '').trim().toUpperCase(), r = ownRow(A, id); if (r[2] != 'TN1') throw 'Chỉ ghim kỹ năng cho nhóm TN1';
    const k = String(d.skill || ''); if (k && !SKR[k]) throw 'Kỹ năng không hợp lệ'; NT().appendRow([new Date(), id, 'pin', k, A.tid]); return { ok: 1 }; },
  note(d) { const A = tch(d); const id = String(d.sid || '').trim().toUpperCase(), nr = ownRow(A, id); const t = clean(d.text || ''); if (!t) throw 'Ghi chú trống'; if (d.visible && nr[2] == 'DC') throw 'Nhóm ĐC không nhận phản hồi qua hệ thống để giữ thiết kế đối chứng. Hãy dùng ghi chú nội bộ.'; NT().appendRow([new Date(), id, d.visible ? 'feedback' : 'note', t.slice(0, 500), A.tid]); return { ok: 1, visible: !!d.visible }; },
  writings(d) { const A = tch(d), SC = scopeIds(A), only = String(d.sid || '').trim().toUpperCase(); const S = WR(), all = rows(S), scoreRows = rows(WRT());
    // Gán ID ổn định cho bài cũ chưa có ID để vẫn có thể chấm chính xác.
    all.forEach((r, i) => { if (!r[8]) { r[8] = Utilities.getUuid(); S.getRange(i + 2, 9).setValue(r[8]); } });
    return { rows: all.filter(r => SC[String(r[1])] && (!only || String(r[1]).toUpperCase() == only)).slice(-40).reverse().map(r => { const marks = scoreRows.filter(z => String(z[10] || '') == String(r[8])); const legacy = scoreRows.filter(z => String(z[2] || '').toUpperCase() == String(r[1]).toUpperCase() && !z[10]).length; return [r[8], r[1], r[2], r[3], r[4], r[5], r[7], marks.length ? 'Đã có ' + marks.length + ' phiếu chấm' : (legacy ? 'Chưa chấm bài này · ' + legacy + ' điểm cũ chưa gắn bài' : 'Chưa chấm')]; }) }; },
  wrate(d) { // Phiếu chấm gắn với ID bài viết cụ thể; giáo viên quyết định điểm chính thức
    const A = tch(d); ownRow(A, d.sid); const id = String(d.sid || '').trim().toUpperCase(), essayId = String(d.essayId || '').trim(), rater = A.role === 'teacher' ? A.tid : String(d.rater || '').trim().slice(0, 20); if (!rater) throw 'Thiếu mã người chấm'; if (!essayId) throw 'Hãy chọn bài viết cần chấm';
    const essay = rows(WR()).find(r => String(r[8] || '') == essayId); if (!essay) throw 'Không tìm thấy bài viết này. Hãy tải lại danh sách.'; if (String(essay[1]).toUpperCase() != id) throw 'Mã học sinh không khớp với bài viết đã chọn';
    const a = rub(d.task), b = rub(d.vocab), c = rub(d.gram), e = rub(d.coh), tot = (a + b + c + e) * 5; WRT().appendRow([new Date(), rater, id, KEYS.indexOf(d.round) >= 0 ? d.round : '', a, b, c, e, tot, String(d.note || '').slice(0, 500), essayId]); return { total: tot, essayId };
  },
  students(d) { const A = tch(d), SC = scopeIds(A); return { rows: rows(ST()).filter(r => SC[String(r[0])]).map(r => [r[0], r[1], r[2], r[3], r[4] ? 'đã đặt PIN' : 'chưa đặt PIN', consentOK(r) ? 'có đồng thuận' : 'chưa đồng thuận', withdrawn(r) ? 'đã rút lui' : '', String(r[10] || '')]) }; },
  addstu(d) {
    chk(d); const l = LockService.getScriptLock(); l.waitLock(10000);
    try {
      const s = ST(), R = rows(s); let add = 0, skip = 0;
      String(d.text || '').split(/\r?\n/).forEach(line => {
        const p = line.split(/[,;\t]/).map(x => x.trim()); if (!p[0]) return;
        const id = p[0].toUpperCase(), cls = (p[1] || '').toUpperCase(); let g = (p[2] || '').toUpperCase();
        if (!/^[A-Z0-9_-]{2,20}$/.test(id) || !cls || R.some(r => String(r[0]).toUpperCase() == id)) { skip++; return; }
        const cr = classRow(cls); if (cr) g = String(cr[3]); else if (GROUPS.indexOf(g) < 0) g = assign(R, cls);
        const row = [id, cls, g, new Date(), '', '', '', '', '', cr ? String(cr[2]) : '', '', '', '', '', '', '', '']; s.appendRow(row); R.push(row); add++;
      });
      return { added: add, skipped: skip };
    } finally { l.releaseLock(); }
  },
  resetpin(d) { const A = tch(d); const s = ST(), id = String(d.id).trim().toUpperCase(), i = rows(s).findIndex(r => String(r[0]).toUpperCase() == id); if (i < 0) throw 'Không tìm thấy mã học sinh'; ownRow(A, id); s.getRange(i + 2, 5, 1, 2).setValues([['', '']]); CacheService.getScriptCache().remove('f:' + id); return { ok: 1 }; },
  setcfg(d) { chk(d); const o = qzOpen(); KEYS.forEach(k => { if (d.open && k in d.open) o[k] = !!d.open[k]; }); P.setProperty('QZ_OPEN', JSON.stringify(o));
    if (d.weights) { const w = {}; ['G', 'R', 'P', 'E'].forEach(k => { w[k] = +d.weights[k]; if (!(w[k] >= 0 && w[k] <= 1)) throw 'Trọng số ' + k + ' phải từ 0 đến 1'; }); const sum = w.G + w.R + w.P + w.E; if (Math.abs(sum - 1) > 0.02) throw 'Tổng 4 trọng số phải bằng 1 (hiện ' + sum.toFixed(2) + ')'; P.setProperty('WEIGHTS', JSON.stringify(w)); }
    return { open: o, weights: weights() };
  },
  aelexport(d) { chk(d); return aelExport(false); },
  /* ===== Giám sát quá trình tự học ===== */
  guard(d) { // trình duyệt báo số lần dán/kéo thả/sao chép/rời trang (chỉ đếm, không gửi nội dung)
    const s = stu(d), g = d.g || {}, ctx = ['write', 'dict', 'coach', 'quiz', 'learn', 'lesson'].indexOf(d.ctx) >= 0 ? d.ctx : 'other', ev = EV(); let n = 0;
    Object.keys(GUARD_KINDS).forEach(k => { const v = Math.max(0, Math.min(20, Math.round(+g[k] || 0))); if (v) { ev.appendRow(evRow(s, 'guard', ctx, v, k)); n += v; } });
    return { ok: 1, n };
  },
  staff_overview(d) { // trang tổng quan của giáo viên (hoặc quản trị): lớp, học sinh cần chú ý, việc tồn đọng
    const A = tch(d), SC = scopeIds(A), C = H.class_list(d).rows.filter(c => !c.legacy), o = { classes: [], attention: [], pending: {}, recent: [] };
    C.forEach(c => { const b = classBoard(String(c.cid).toUpperCase(), 7), m = b.summary;
      o.classes.push({ cid: c.cid, name: c.name, grp: c.grp, grade: c.grade, n: m.n, loggedIn: m.loggedIn, activeN: m.activeN, red: m.red, yellow: m.yellow, preDone: m.preDone, postDone: m.postDone });
      b.rows.forEach(x => { if (x.withdrawn) return; const idle = x.consent && x.pin && (x.lastDays == null || x.lastDays >= 7);
        if (x.riskLevel != 'green' || idle) o.attention.push({ id: x.id, label: x.label, cid: c.cid, level: x.riskLevel, risk: x.risk, lastDays: x.lastDays, idle: !!idle }); }); });
    o.attention.sort((a, b) => (b.level == 'red') - (a.level == 'red') || b.risk - a.risk); o.attention = o.attention.slice(0, 12);
    const wr = rows(WR()), sc = rows(WRT()); o.pending.writings = wr.filter(r => SC[String(r[1])] && r[8] && !sc.some(z => String(z[10] || '') == String(r[8]))).length;
    o.pending.drafts = A.role === 'teacher' ? rows(CSUB()).filter(r => String(r[1]) === A.tid && ['draft', 'revision_required'].indexOf(String(r[8])) >= 0).length : 0;
    const own = C.map(c => String(c.cid)); o.pending.published = rows(CPUB()).filter(x => own.indexOf(String(x[3])) >= 0 && +x[9]).length;
    o.recent = rows(NT()).filter(x => SC[String(x[1])] && ['note', 'feedback', 'pin', 'level'].indexOf(String(x[2])) >= 0).slice(-8).reverse().map(x => [dstr(T(x[0])), x[1], x[2], String(x[3]).slice(0, 80)]);
    return o;
  },
  my_feedback(d) { // nhận xét giáo viên chọn "hiển thị cho học sinh" (không kèm mã giáo viên)
    const s = stu(d); return { rows: rows(NT()).filter(r => String(r[1]).toUpperCase() == String(s.id).toUpperCase() && r[2] == 'feedback').slice(-5).reverse().map(r => ({ date: dstr(T(r[0])), text: String(r[3]) })) };
  },
  tutor(d) { const s = stu(d), a = signals(7, true, s.id)[0]; return { msgs: a ? tutorMsgs(a) : [] }; },
  aiteacher(d) {
    const A = tch(d), SC = scopeIds(A); const days = Math.max(1, Math.min(60, Math.round(+d.days || 7))), all = signals(days, false).filter(x => SC[String(x.id)]).sort((a, b) => b.risk - a.risk);
    if (!d.sid) return { days, rows: all, n: { red: all.filter(x => x.level == 'red').length, yellow: all.filter(x => x.level == 'yellow').length, green: all.filter(x => x.level == 'green').length } };
    const sid = String(d.sid).trim().toUpperCase(), a = all.find(x => String(x.id).toUpperCase() == sid); if (!a) throw 'Không tìm thấy học sinh';
    let text = ruleNarr(a), src = 'rule';
    if (d.ai) { try { const g = gem(AIT_SYS, [{ role: 'user', parts: [{ text: JSON.stringify({ code: a.id, group: a.grp, days, risk: a.risk, reasons: a.reasons.map(x => x.t), stats: a.stats }) }] }]); if (g) { text = String(g).slice(0, 900); src = 'gemini'; } } catch (e) { } }
    AIT().appendRow([new Date(), a.id, days, a.risk, a.level, JSON.stringify(a.stats), text, src]);
    return { a, text, src };
  },
  /* ===== Nhật ký nghiên cứu điện tử (ghi nối tiếp, không sửa/xóa, có chuỗi băm) ===== */
  diary_add(d) {
    const k = P.getProperty('DIARY_KEY'); if (!k) throw 'Chưa đặt DIARY_KEY trong Script properties'; if (d.dkey !== k) throw 'Sai mã nhật ký';
    const l = LockService.getScriptLock(); l.waitLock(10000);
    try {
      const t = DR(), R = rows(t), now = new Date(), v = x => String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 800);
      const date = v(d.date), kind = d.kind == 'correction' ? 'correction' : 'entry', ref = kind == 'correction' ? v(d.ref) : '';
      const place = v(d.place), phase = v(d.phase), author = v(d.author), role = v(d.role), content = v(d.content), method = v(d.method), result = v(d.result), evidence = v(d.evidence);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw 'Ngày không hợp lệ (định dạng YYYY-MM-DD)';
      const dt = new Date(date + 'T00:00:00+07:00'); if (isNaN(dt.getTime()) || dt.getTime() > now.getTime() + DAY) throw 'Không được ghi ngày trong tương lai';
      if (!author || !role) throw 'Cần ghi người thực hiện và vai trò';
      if (content.length < 20) throw 'Hãy mô tả công việc cụ thể (ít nhất 20 ký tự)';
      if (kind == 'correction' && !R.some(r => String(r[1]) == ref)) throw 'Mục cần đính chính không tồn tại';
      const prev = R.length ? String(R[R.length - 1][13]) : 'GENESIS', no = String(R.length + 1), ts = now.toISOString();
      const f = dfields([no, kind, date, phase, author, role, content, method, result, evidence, ref, ts], place), h = dhash(prev, f);
      t.getRange(R.length + 2, 1, 1, 15).setNumberFormat('@').setValues([[ts, no, kind, date, phase, author, role, content, method, result, evidence, ref, prev, h, place]]);
      const lag = Math.floor((now.getTime() - dt.getTime()) / DAY);
      return { no, hash: h.slice(0, 12), late: lag > 3 ? lag : 0 };
    } finally { l.releaseLock(); }
  },
  diary_confirm(d) { // người hướng dẫn xác nhận (ít nhất mỗi tháng) — không thay học sinh viết nhật ký
    chk(d); const month = String(d.month || ''); if (!/^\d{4}-\d{2}$/.test(month)) throw 'Tháng không hợp lệ (YYYY-MM)';
    const l = LockService.getScriptLock(); l.waitLock(10000);
    try {
      const t = DR(), R = rows(t), n = R.filter(r => r[2] != 'confirm' && String(r[3]).slice(0, 7) == month).length;
      if (!n) throw 'Tháng này chưa có mục nhật ký nào để xác nhận';
      const now = new Date(), prev = String(R[R.length - 1][13]), no = String(R.length + 1), ts = now.toISOString(), content = 'Đã xem nhật ký và dữ liệu gốc tháng ' + month + ' (' + n + ' mục).' + (d.note ? ' ' + String(d.note).slice(0, 300) : '');
      const f = [no, 'confirm', month + '-01', 'Xác nhận hằng tháng', 'Người hướng dẫn', 'GVHD', content, '', '', '', '', ts], h = dhash(prev, f);
      t.getRange(R.length + 2, 1, 1, 15).setNumberFormat('@').setValues([[ts, no, 'confirm', month + '-01', 'Xác nhận hằng tháng', 'Người hướng dẫn', 'GVHD', content, '', '', '', '', prev, h, '']]);
      return { no, n };
    } finally { l.releaseLock(); }
  },
  diary_list(d) {
    const k = P.getProperty('DIARY_KEY'), tk = adminKey(); if (!(k && d.dkey === k) && !(tk && (d.key === tk || d.dkey === tk))) throw 'Sai mã nhật ký';
    const R = rows(DR()), v = diaryVerify(R), by = {};
    R.forEach(r => { const m = String(r[3]).slice(0, 7); by[m] = by[m] || { month: m, n: 0, confirmed: false }; if (r[2] == 'confirm') by[m].confirmed = true; else by[m].n++; });
    const dates = R.filter(r => r[2] != 'confirm').map(r => String(r[3])).sort(), gaps = [];
    for (let i = 1; i < dates.length; i++) { const g = Math.round((new Date(dates[i]) - new Date(dates[i - 1])) / DAY); if (g > 14) gaps.push({ from: dates[i - 1], to: dates[i], days: g }); }
    const nowM = dstr(Date.now()).slice(0, 7); if (R.length && !by[nowM]) by[nowM] = { month: nowM, n: 0, confirmed: false };
    return { rows: R.map(r => ({ ts: String(r[0]), no: String(r[1]), kind: r[2], date: String(r[3]), phase: r[4], author: r[5], role: r[6], content: r[7], method: r[8], result: r[9], evidence: r[10], ref: r[11], place: String(r[14] || ''), hash: String(r[13]).slice(0, 12), late: r[2] == 'entry' ? Math.max(0, Math.floor((new Date(String(r[0])) - new Date(String(r[3]) + 'T00:00:00+07:00')) / DAY)) : 0 })), verify: v, months: Object.keys(by).sort().map(x => by[x]), gaps };
  },
  samples(d) {
    chk(d); const R = rows(AL()), flags = rows(EV()).filter(r => r[4] == 'flag').length;
    return { n: R.length, flags, rows: R.slice(-30).reverse().map(r => [r[0], r[1], r[2], r[3], '[ĐÃ ẨN NỘI DUNG]', '[ĐÃ ẨN NỘI DUNG]']) };
  },
  speak(d) { // giám khảo nhập điểm nói theo rubric
    const A = tch(d); ownRow(A, d.sid); const id = String(d.sid || '').trim().toUpperCase(), rater = A.role === 'teacher' ? A.tid : String(d.rater || '').trim().slice(0, 20);
    if (!rater) throw 'Thiếu mã giám khảo';
    if (KEYS.indexOf(d.round) < 0) throw 'Đợt đo không hợp lệ';
    const a = rub(d.pron), b = rub(d.flu), c = rub(d.vocab), e = rub(d.task);
    SPK().appendRow([new Date(), rater, id, d.round, a, b, c, e, (a + b + c + e) * 5, String(d.note || '').slice(0, 200)]);
    return { total: (a + b + c + e) * 5 };
  },

  interactiveNext(d) {
    const s=stu(d);
    if (s.grp==='DC') throw 'Nhóm đối chứng không sử dụng hoạt động tương tác của AEL.';
    const st=state(s.id,s.grp);
    if (st.place==null) throw 'Hãy hoàn thành bài xếp Level trước khi bắt đầu hoạt động tương tác.';
    const mode=String(d.mode||'practice');
    if (!['diagnostic','practice','progress'].includes(mode)) throw 'Chế độ hoạt động không hợp lệ';
    const all=ixLoadActive(), formPrefix=mode==='diagnostic'?'D':mode==='progress'?'P':'PR';
    let chosen=[], focus='', queueId='', reason='Cùng ngân hàng và hình thức hoạt động tương tác; trình tự được xác định theo nhóm nghiên cứu.';
    if(mode==='diagnostic' || mode==='progress') {
      chosen=all.filter(x=>new RegExp('^'+formPrefix+'\\d+$').test(x.id)).sort((a,b)=>a.id.localeCompare(b.id));
      if(chosen.length!==6) throw 'Chưa đủ 6 hoạt động cho biểu mẫu '+mode+'.';
      reason='Biểu mẫu đánh giá tương tác bổ trợ được cố định giống nhau giữa TN1 và TN2; không thay thế bài kiểm tra đầu vào/đầu ra chính thức.';
    } else {
      const pool=all.filter(x=>x.id.indexOf('PR')===0 && x.level<=st.level);
      if(pool.length<6) throw 'Ngân hàng luyện tập chưa đủ hoạt động.';
      if(s.grp==='TN1') {
        const f=ixChooseFocus(s.id); focus=f.skill; reason=f.reason;
        const primary=pool.filter(x=>x.skill===focus).sort((a,b)=>a.level-b.level||a.id.localeCompare(b.id));
        chosen=primary.slice(0,2);
        const rest=pool.filter(x=>x.skill!==focus).sort((a,b)=>a.id.localeCompare(b.id));
        chosen=chosen.concat(rest.slice(0,6-chosen.length));
        queueId=Utilities.getUuid(); IXQ().appendRow([queueId,s.id,s.grp,mode,focus,chosen.map(x=>x.id).join(','),reason,'interactive-adaptive-1.0',new Date(),'queued']);
      } else {
        const prior=rows(IXS()).filter(r=>String(r[1])===s.id&&r[3]==='practice').length;
        const ordered=pool.slice().sort((a,b)=>a.id.localeCompare(b.id));
        const offset=(prior*6)%ordered.length;
        chosen=ordered.slice(offset,offset+6);
        if(chosen.length<6)chosen=chosen.concat(ordered.slice(0,6-chosen.length));
        reason='Trình tự cố định theo vòng luân phiên; không sử dụng hồ sơ năng lực để ưu tiên kỹ năng.';
      }
    }
    const sessionId=Utilities.getUuid(), ids=chosen.map(x=>x.id), started=Date.now();
    if(mode==='practice') ADH().appendRow([new Date(),s.id,s.grp,'interactive',mode,st.level,focus,ids.join(','),reason,'interactive-adaptive-1.0']);
    CacheService.getScriptCache().put('ixs:'+sessionId,JSON.stringify({id:s.id,grp:s.grp,mode,ids,started,focus,queueId,reason,done:{},attempts:{}}),3600);
    return {sessionId,mode,group:s.grp,focus,reason,items:chosen.map(ixPublic)};
  },
  interactiveAnswer(d) {
    const s=stu(d),sessionId=String(d.session_id||''),cache=CacheService.getScriptCache(),raw=cache.get('ixs:'+sessionId);
    if(!raw) throw 'Phiên tương tác đã hết hạn. Hãy bắt đầu lại.';
    const ctx=JSON.parse(raw);
    if(ctx.id!==s.id || ctx.grp!==s.grp) throw 'Phiên tương tác không thuộc tài khoản này.';
    const itemId=String(d.item_id||'');
    if(ctx.ids.indexOf(itemId)<0) throw 'Hoạt động không thuộc phiên hiện tại.';
    if(ctx.done[itemId]) throw 'Hoạt động này đã hoàn thành.';
    const item=ixLoadActive().find(x=>x.id===itemId);
    if(!item) throw 'Hoạt động đã bị gỡ khỏi ngân hàng.';
    const n=(ctx.attempts[itemId]||0)+1;
    if(n>2) throw 'Hoạt động đã hết số lần thử.';
    const ans=d.answer, ok=ixAnswerEqual(ans,item.key), final=ok||n>=2;
    const sec=Math.max(0,Math.min(900,Math.round(+d.response_time_sec||0)));
    const hintUsed=d.hint_used?1:0;
    const errorType=ok?'':(item.type==='sentence_builder'?'word_order':item.type==='reading_mission'?'reading_detail':item.type==='listening_challenge'?'listening_detail':item.type==='dialogue_choice'?'pragmatic_choice':item.type==='picture_context'?'context_match':'word_choice');
    IXA().appendRow([Utilities.getUuid(),sessionId,s.id,s.grp,item.id,item.skill,item.level,item.difficulty,item.type,ctx.mode,n,JSON.stringify(ans==null?'':ans),ok?1:0,final?1:0,sec,hintUsed,errorType,new Date(),'interactive-adaptive-1.0']);
    ctx.attempts[itemId]=n;
    if(final) {
      ctx.done[itemId]=1;
      ixSkillEvidence(s.id,item.skill);
    }
    cache.put('ixs:'+sessionId,JSON.stringify(ctx),3600);
    const result={correct:ok,done:final,attemptNumber:n,remainingAttempts:final?0:1,
      feedback:ok?'Chính xác! '+String((item.feedback&&item.feedback.correct)||''):String((item.feedback&&item.feedback.tryAgain)||'Hãy đọc lại gợi ý và thử thêm một lần.'),
      hint:item.hint};
    if(final) {
      result.solution=Array.isArray(item.key)?item.key:(Array.isArray(item.options)?item.options[item.key]:item.key);
      result.explanation=String((item.feedback&&item.feedback.explanation)||'Hãy đối chiếu đáp án với phần giải thích.');
    }
    return result;
  },
  interactiveFinish(d) {
    const s=stu(d),sessionId=String(d.session_id||''),cache=CacheService.getScriptCache(),raw=cache.get('ixs:'+sessionId);
    if(!raw) throw 'Phiên tương tác đã hết hạn.';
    const ctx=JSON.parse(raw);
    if(ctx.id!==s.id || ctx.grp!==s.grp) throw 'Phiên tương tác không thuộc tài khoản này.';
    const done=Object.keys(ctx.done),total=ctx.ids.length;
    if(done.length!==total) throw 'Bạn cần hoàn thành các hoạt động còn lại trước khi kết thúc.';
    const att=rows(IXA()).filter(r=>String(r[1])===sessionId&&+r[13]===1);
    const correct=att.filter(r=>+r[12]===1).length,acc=total?Math.round(correct/total*100):0;
    IXS().appendRow([sessionId,s.id,s.grp,ctx.mode,ctx.focus,ctx.ids.join(','),new Date(ctx.started),new Date(),acc,correct,total,ctx.reason,'interactive-adaptive-1.0']);
    if(ctx.queueId) { const q=IXQ(), qr=rows(q), qi=qr.findIndex(r=>String(r[0])===String(ctx.queueId)); if(qi>=0) q.getRange(qi+2,10,1,1).setValues([['completed']]); }
    cache.remove('ixs:'+sessionId);
    return {accuracy:acc,correct,total,mode:ctx.mode,focus:ctx.focus,reason:ctx.reason};
  },
  /* ===== AEL 2.6.0: danh sách nghiên cứu, đồng thuận, rút lui, dữ liệu thật ===== */
  consent(d) { // ghi nhận RIÊNG đồng ý của phụ huynh hoặc assent của học sinh; không suy diễn từ dữ liệu cũ
    const A = tch(d), kind = String(d.kind || ''), y = String(d.value || '') === 'Y';
    if (kind !== 'parent' && kind !== 'student') throw 'Loại xác nhận không hợp lệ';
    const form = String(d.form || '').trim().slice(0, 40);
    if (y && !form) throw 'Cần mã tham chiếu phiếu xác nhận; không nhập họ tên hoặc thông tin định danh.';
    const l = LockService.getScriptLock(); l.waitLock(10000);
    try {
      const s = ST(), R = rows(s), ids = idList(d.ids); let n = 0; const miss = [], now = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd');
      if (!ids.length) throw 'Hãy chọn ít nhất một mã học sinh';
      ids.forEach(id => { const i = R.findIndex(r => String(r[0]).toUpperCase() == id); if (i < 0 || (A.role !== 'admin' && String(R[i][9] || '') !== A.tid)) { miss.push(id); return; }
        const col = kind === 'parent' ? 12 : 15;
        s.getRange(i + 2, col, 1, 3).setValues([[y ? 'Y' : '', y ? now : '', y ? form : '']]);
        NT().appendRow([new Date(), id, kind === 'parent' ? 'parent_consent' : 'student_assent', (y ? 'Đã xác minh ' : 'Thu hồi ') + (kind === 'parent' ? 'đồng ý phụ huynh ' : 'assent học sinh ') + (form || ''), A.tid]); n++; });
      return { updated: n, notfound: miss, kind, value: y ? 'Y' : 'N' };
    } finally { l.releaseLock(); }
  },
  issuepin(d) { // cấp PIN ngẫu nhiên một lần cho danh sách mã (trống = tất cả học sinh có đồng thuận mà chưa có PIN); PIN chỉ hiện một lần
    const A = tch(d); const l = LockService.getScriptLock(); l.waitLock(10000);
    try {
      const s = ST(), R = rows(s), want = idList(d.ids), out = [];
      R.forEach((r, i) => { const id = String(r[0]).toUpperCase(); if (isTest(id) || withdrawn(r)) return; if (A.role !== 'admin' && String(r[9] || '') !== A.tid) return; if (d.cid && String(r[1]).toUpperCase() != String(d.cid).toUpperCase()) return; if (want.length ? want.indexOf(id) < 0 : false) return; if (!consentOK(r)) return; if (r[4] && !d.force) return; const pin = String(100000 + Math.floor(Math.random() * 900000)), salt = Utilities.getUuid(); s.getRange(i + 2, 5, 1, 2).setValues([[sha(salt + pin), salt]]); CacheService.getScriptCache().remove('f:' + id); out.push({ id: r[0], cls: r[1], pin }); });
      return { rows: out };
    } finally { l.releaseLock(); }
  },
  withdraw(d) { // học sinh rút khỏi nghiên cứu: chặn đăng nhập, loại khỏi số liệu; purge=true xóa toàn bộ dữ liệu của học sinh đó
    const A = tch(d); const l = LockService.getScriptLock(); l.waitLock(20000);
    try {
      const id = String(d.sid || '').trim().toUpperCase(), s = ST(), i = rows(s).findIndex(r => String(r[0]).toUpperCase() == id); if (i < 0) throw 'Không có mã học sinh này'; ownRow(A, id);
      const reason = String(d.reason || '').trim().slice(0, 100); if (!reason) throw 'Hãy ghi lý do rút lui';
      s.getRange(i + 2, 9, 1, 1).setValues([['withdrawn']]); let removed = 0;
      if (d.purge) { PURGE().forEach(a => { removed += delRows(a[0], a[1], rows(s)[i][0] && String(rows(s)[i][0])); }); removed += delRows(NT(), 1, String(rows(s)[i][0])); }
      NT().appendRow([new Date(), 'WD-' + (d.purge ? 'PURGED' : 'KEPT'), 'withdraw', 'Rút lui lúc ' + new Date().toISOString().slice(0, 10) + ': ' + reason + (d.purge ? ' (đã xóa dữ liệu)' : ' (giữ dữ liệu, loại khỏi phân tích)'), A.tid]);
      return { ok: 1, removed };
    } finally { l.releaseLock(); }
  },
  dataquality(d) { chk(d); return dataQuality(); },
  analysis(d) { chk(d); return analysis(String(d.from || 'pre'), String(d.to || 'post')); },
  export(d) {
    chk(d); const m = { Events: EV, Items: IT, Speaking: SPK, Recs: RC, Writing: WR, WritingScores: WRT, Notes: NT, AITeacher: AIT, Diary: DR, InteractiveItems: IXI, InteractiveAttempts: IXA, SkillEvidence: IXE, InteractiveSessions: IXS, AdaptiveQueue: IXQ, Orientation: ORI, AdaptationHistory: ADH };
    if (d.sheet == 'AI_Log') { const a = rows(AL()); return { rows: [['ts','id','grp','role','model','prompt','response','flag']].concat(a.map(r => [r[0],r[1],r[2],r[3],r[4],'[ĐÃ ẨN NỘI DUNG]','[ĐÃ ẨN NỘI DUNG]',r[7]])) }; }
    if (d.sheet == 'Students') return { rows: [['id', 'cls', 'grp', 'created', 'parent_consent', 'parent_consent_at', 'parent_form_ref', 'student_assent', 'student_assent_at', 'student_form_ref', 'status']].concat(rows(ST()).map(r => [r[0], r[1], r[2], r[3], r[11], r[12], r[13], r[14], r[15], r[16], r[8]])) };
    if (!m[d.sheet]) throw 'Bảng không hợp lệ';
    const s = m[d.sheet](); return { rows: s.getLastRow() ? s.getDataRange().getValues() : [] };
  }
};


/* =====================================================================
   AEL 2.6.0 – Dữ liệu thật: danh sách nghiên cứu, đồng thuận, rút lui, chất lượng dữ liệu, phân tích
   ===================================================================== */
const isTest = id => /^TEST/i.test(String(id)); // chỉ để kiểm thử mã nguồn; không có dữ liệu demo trong hệ thống
const rosterOn = () => true; // AEL 2.7.2: không cho tắt kiểm tra danh sách/đồng thuận khi vận hành
const consentOK = r => String(r[11] || '') === 'Y' && String(r[14] || '') === 'Y';
const withdrawn = r => String(r[8] || '') === 'withdrawn';
function gate(r) { // r = dòng Students
  if (withdrawn(r)) throw 'Tài khoản đã dừng tham gia nghiên cứu.';
  if (!consentOK(r)) throw 'Tài khoản chưa được kích hoạt: cần xác minh riêng phiếu đồng ý của phụ huynh và sự đồng thuận của học sinh. Hãy báo giáo viên.';
}
function researchSet() { // mã được tính vào số liệu nghiên cứu thật
  const o = {}; rows(ST()).forEach(r => { if (isTest(r[0]) || withdrawn(r)) return; if (rosterOn() && !consentOK(r)) return; o[String(r[0])] = 1; }); return o;
}
const idList = txt => String(txt || '').split(/[\s,;]+/).map(x => x.trim().toUpperCase()).filter(x => /^[A-Z0-9_-]{2,20}$/.test(x));
const PURGE = () => [[EV(), 1], [IT(), 1], [SPK(), 2], [RC(), 1], [RCOMP(), 2], [WR(), 1], [WRT(), 2], [NT(), 1], [AL(), 1], [AIT(), 1], [ORI(), 1], [ADH(), 1], [IXA(), 2], [IXE(), 0], [IXS(), 1], [IXQ(), 1]];

/* ---- Thống kê ---- */
function lgam(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]; let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015; for (let j = 0; j < 6; j++) s += c[j] / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
function betacf(a, b, x) { const M = 300, E = 3e-14, F = 1e-300; let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < F) d = F; d = 1 / d; let h = d; for (let m = 1; m <= M; m++) { const m2 = 2 * m; let aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < F) d = F; c = 1 + aa / c; if (Math.abs(c) < F) c = F; d = 1 / d; h *= d * c; aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < F) d = F; c = 1 + aa / c; if (Math.abs(c) < F) c = F; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < E) break; } return h; }
function ibeta(a, b, x) { if (x <= 0) return 0; if (x >= 1) return 1; const bt = Math.exp(lgam(a + b) - lgam(a) - lgam(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
const tP = (t, df) => df > 0 && isFinite(t) ? ibeta(df / 2, 0.5, df / (df + t * t)) : null; // hai phía
function tCrit(df) { let lo = 0, hi = 60; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; (tP(m, df) > 0.05 ? lo = m : hi = m); } return (lo + hi) / 2; }
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const sdev = a => { if (a.length < 2) return null; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1)); };
const r3 = x => x == null || !isFinite(x) ? null : Math.round(x * 1000) / 1000;
function pairedStat(diffs) { const n = diffs.length; if (n < 2) return { n, mean: n ? r3(mean(diffs)) : null }; const m = mean(diffs), s = sdev(diffs), se = s / Math.sqrt(n), df = n - 1, tc = tCrit(df); return { n, mean: r3(m), sd: r3(s), ci95: [r3(m - tc * se), r3(m + tc * se)], t: r3(se ? m / se : null), df, p: se ? r3(tP(m / se, df)) : null, dz: s ? r3(m / s) : null }; }
function welch(a, b) { if (a.length < 2 || b.length < 2) return { n1: a.length, n2: b.length }; const m1 = mean(a), m2 = mean(b), v1 = sdev(a) ** 2, v2 = sdev(b) ** 2, se2 = v1 / a.length + v2 / b.length, se = Math.sqrt(se2), df = se2 * se2 / ((v1 / a.length) ** 2 / (a.length - 1) + (v2 / b.length) ** 2 / (b.length - 1)), sp = Math.sqrt(((a.length - 1) * v1 + (b.length - 1) * v2) / (a.length + b.length - 2)), J = 1 - 3 / (4 * (a.length + b.length) - 9);
  return { n1: a.length, n2: b.length, diff: r3(m1 - m2), t: r3(se ? (m1 - m2) / se : null), df: r3(df), p: se ? r3(tP((m1 - m2) / se, df)) : null, g: sp ? r3(J * (m1 - m2) / sp) : null }; }
function ols(X, y) { // bình phương tối thiểu: trả về hệ số, ma trận hiệp phương sai, bậc tự do
  const n = X.length, k = X[0].length, A = [], b = []; for (let i = 0; i < k; i++) { A.push(new Array(2 * k).fill(0)); b.push(0); for (let j = 0; j < k; j++) { let s = 0; for (let t = 0; t < n; t++) s += X[t][i] * X[t][j]; A[i][j] = s; } A[i][k + i] = 1; for (let t = 0; t < n; t++) b[i] += X[t][i] * y[t]; }
  for (let c = 0; c < k; c++) { let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-12) return null; [A[c], A[p]] = [A[p], A[c]]; const d = A[c][c]; for (let j = 0; j < 2 * k; j++) A[c][j] /= d; for (let r = 0; r < k; r++) if (r != c) { const f = A[r][c]; if (f) for (let j = 0; j < 2 * k; j++) A[r][j] -= f * A[c][j]; } }
  const inv = A.map(r => r.slice(k)), beta = inv.map(r => r.reduce((s, v, j) => s + v * b[j], 0)); let sse = 0; for (let t = 0; t < n; t++) { let f = 0; for (let j = 0; j < k; j++) f += X[t][j] * beta[j]; sse += (y[t] - f) ** 2; }
  const df = n - k; if (df < 1) return null; const s2 = sse / df; return { beta, cov: inv.map(r => r.map(v => v * s2)), df }; }
function contrast(f, c) { const est = c.reduce((s, v, i) => s + v * f.beta[i], 0); let v = 0; for (let i = 0; i < c.length; i++) for (let j = 0; j < c.length; j++) v += c[i] * c[j] * f.cov[i][j]; const se = Math.sqrt(v); return { diff: r3(est), se: r3(se), t: r3(se ? est / se : null), p: se ? r3(tP(est / se, f.df)) : null, ci95: [r3(est - tCrit(f.df) * se), r3(est + tCrit(f.df) * se)] }; }

/* ---- Bảng điểm nghiên cứu: [id, nhóm, lớp, vòng(pre/post/late), kỹ năng V/G/L/R/S/W, điểm 0-100] ---- */
function scoreTable(R) { // R = set mã được tính
  const S = {}; rows(ST()).forEach(r => { S[String(r[0])] = r; });
  const by = {}; // id|round|skill -> điểm (lấy lần mới nhất; S/W là trung bình các giám khảo)
  const put = (id, round, sk, v, t) => { if (!R[id] || !isFinite(v) || v < 0 || v > 100) return; const k = id + '|' + round + '|' + sk; if (!by[k] || t >= by[k].t) by[k] = { id, round, sk, v, t }; };
  rows(EV()).filter(r => r[4] == 'quiz' && KEYS.indexOf(String(r[5])) >= 0).forEach(r => { let b = {}; try { b = JSON.parse(r[7]) || {}; } catch (e) { } const t = +new Date(r[0]); ['v', 'g', 'l', 'r'].forEach(c => { if (b[c] != null && b[c] !== '') put(String(r[1]), String(r[5]), c.toUpperCase(), +b[c], t); }); });
  const rated = (src, sk) => { const g = {}; src.forEach(r => { const id = String(r[2]), rd = String(r[3]), v = +r[8]; if (!R[id] || KEYS.indexOf(rd) < 0 || !isFinite(v)) return; const k = id + '|' + rd; (g[k] = g[k] || { id, rd, a: [], t: 0 }).a.push(v); g[k].t = Math.max(g[k].t, +new Date(r[0])); }); Object.keys(g).forEach(k => put(g[k].id, g[k].rd, sk, mean(g[k].a), g[k].t)); };
  rated(rows(SPK()), 'S'); rated(rows(WRT()), 'W');
  const out = Object.keys(by).map(k => by[k]);
  out.forEach(o => { const s = S[o.id] || []; o.grp = s[2]; o.cls = s[1]; }); return out;
}
const DOMS = ['V', 'G', 'L', 'R', 'S', 'W', 'OBJ'];
function pairs(tbl, dom, from, to) { // [{id,grp,cls,a,b}]
  const m = {}; tbl.forEach(o => { (m[o.id] = m[o.id] || { id: o.id, grp: o.grp, cls: o.cls, v: {} }).v[o.round + '|' + o.sk] = o.v; });
  const val = (u, rd) => { if (dom != 'OBJ') return u.v[rd + '|' + dom]; const a = ['V', 'G', 'L', 'R'].map(k => u.v[rd + '|' + k]); return a.every(x => x != null) ? mean(a) : undefined; };
  return Object.keys(m).map(id => m[id]).map(u => ({ id: u.id, grp: u.grp, cls: u.cls, a: val(u, from), b: val(u, to) })).filter(p => p.a != null && p.b != null);
}
function iccOne(items, key) { // ICC(1) và hiệu ứng thiết kế theo lớp, trên điểm thay đổi
  const g = {}; items.forEach(p => { (g[p.cls] = g[p.cls] || []).push(p[key]); }); const K = Object.keys(g).length, N = items.length; if (K < 2 || N <= K) return null;
  const gm = mean(items.map(p => p[key])); let ssb = 0, ssw = 0; Object.keys(g).forEach(c => { const m = mean(g[c]); ssb += g[c].length * (m - gm) ** 2; g[c].forEach(x => { ssw += (x - m) ** 2; }); });
  const msb = ssb / (K - 1), msw = ssw / (N - K), n0 = (N - Object.keys(g).reduce((s, c) => s + g[c].length ** 2, 0) / N) / (K - 1), icc = Math.max(0, (msb - msw) / (msb + (n0 - 1) * msw)), m = N / K;
  return { classes: K, icc: r3(icc), design_effect: r3(1 + (m - 1) * icc) };
}
function analysis(from, to) {
  from = KEYS.indexOf(from) >= 0 ? from : 'pre'; to = KEYS.indexOf(to) >= 0 && to != from ? to : 'post';
  const R = researchSet(), tbl = scoreTable(R), res = { from, to, ver: VER, generated: new Date().toISOString(), domains: {}, notes: [] }, G = ['TN1', 'TN2', 'DC'];
  DOMS.forEach(dom => {
    const P0 = pairs(tbl, dom, from, to).map(p => Object.assign(p, { d: p.b - p.a })), o = { groups: {}, between: {}, ancova: null, icc: iccOne(P0, 'd') };
    G.forEach(g => { const a = P0.filter(p => p.grp == g); o.groups[g] = { n: a.length, pre_mean: a.length ? r3(mean(a.map(p => p.a))) : null, post_mean: a.length ? r3(mean(a.map(p => p.b))) : null, change: pairedStat(a.map(p => p.d)), classes: Object.keys(a.reduce((m, p) => (m[p.cls] = 1, m), {})).length }; });
    [['TN1', 'TN2'], ['TN1', 'DC'], ['TN2', 'DC']].forEach(([x, y]) => { o.between[x + '-' + y] = welch(P0.filter(p => p.grp == x).map(p => p.d), P0.filter(p => p.grp == y).map(p => p.d)); });
    if (G.every(g => P0.filter(p => p.grp == g).length >= 3)) { // ANCOVA: sau ~ trước + nhóm (ĐC là chuẩn)
      const X = P0.map(p => [1, p.a, p.grp == 'TN1' ? 1 : 0, p.grp == 'TN2' ? 1 : 0]), f = ols(X, P0.map(p => p.b));
      if (f) o.ancova = { n: P0.length, df: f.df, pre_slope: r3(f.beta[1]), 'TN1-DC': contrast(f, [0, 0, 1, 0]), 'TN2-DC': contrast(f, [0, 0, 0, 1]), 'TN1-TN2': contrast(f, [0, 0, 1, -1]) };
    }
    res.domains[dom] = o;
  });
  const cl = {}; rows(ST()).forEach(r => { if (R[String(r[0])]) { (cl[r[2]] = cl[r[2]] || {})[r[1]] = 1; } });
  res.classes_per_group = G.reduce((m, g) => (m[g] = Object.keys(cl[g] || {}).length, m), {});
  res.notes.push('Thống kê mô tả và kiểm định ban đầu; mọi p là hai phía, chưa hiệu chỉnh nhiều so sánh (7 miền, 3 cặp nhóm).');
  res.notes.push('Nhóm được gán theo lớp nguyên vẹn: số lớp mỗi nhóm là ' + G.map(g => g + '=' + res.classes_per_group[g]).join(', ') + '. Khi mỗi nhóm có ít lớp, các kiểm định ở mức học sinh có thể quá lạc quan (xem design_effect); kết luận về hiệu quả cần mô hình đa tầng hoặc phân tích mức lớp.');
  res.notes.push('Điểm S, W là trung bình các giám khảo; chưa có kiểm tra độ nhất quán giữa giám khảo (Cohen kappa).');
  res.notes.push('Không tính vào bảng này: tài khoản DEMO/TEST, học sinh rút lui, học sinh chưa có đồng thuận (khi bật REQUIRE_ROSTER).');
  return res;
}
function dataQuality() {
  const S = rows(ST()), R = researchSet(), G = ['TN1', 'TN2', 'DC'], o = { ver: VER, roster_required: rosterOn(), groups: {}, issues: [], generated: new Date().toISOString() };
  const ev = rows(EV()), logged = {}, quiz = {}; ev.forEach(e => { const id = String(e[1]); if (e[4] == 'login') logged[id] = 1; if (e[4] == 'quiz' && KEYS.indexOf(String(e[5])) >= 0) { const k = id + '|' + e[5]; quiz[k] = (quiz[k] || 0) + 1; } });
  const tbl = scoreTable(R), has = {}; tbl.forEach(t => { has[t.id + '|' + t.round + '|' + t.sk] = 1; });
  G.forEach(g => { const a = S.filter(r => r[2] == g && !isTest(r[0])), ids = a.map(r => String(r[0]));
    o.groups[g] = { registered: a.length, consented: a.filter(consentOK).length, withdrawn: a.filter(withdrawn).length, has_pin: a.filter(r => r[4]).length, logged_in: ids.filter(i => logged[i]).length, in_research_set: ids.filter(i => R[i]).length,
      pre_done: ids.filter(i => R[i] && quiz[i + '|pre']).length, post_done: ids.filter(i => R[i] && quiz[i + '|post']).length, late_done: ids.filter(i => R[i] && quiz[i + '|late']).length,
      speaking_pre: ids.filter(i => has[i + '|pre|S']).length, speaking_post: ids.filter(i => has[i + '|post|S']).length, writing_pre: ids.filter(i => has[i + '|pre|W']).length, writing_post: ids.filter(i => has[i + '|post|W']).length }; });
  o.paired = {}; DOMS.forEach(d => { o.paired[d] = G.reduce((m, g) => (m[g] = pairs(tbl, d, 'pre', 'post').filter(p => p.grp == g).length, m), {}); });
  const dup = Object.keys(quiz).filter(k => quiz[k] > 1 && R[k.split('|')[0]]); if (dup.length) o.issues.push('Có ' + dup.length + ' (học sinh, đợt) làm kiểm tra nhiều hơn một lần; hệ thống lấy lần mới nhất.');
  const noPin = S.filter(r => !isTest(r[0]) && !r[4]).length; if (noPin) o.issues.push(noPin + ' tài khoản chưa có PIN.');
  const noCons = S.filter(r => !isTest(r[0]) && !withdrawn(r) && !consentOK(r)).length; if (noCons) o.issues.push(noCons + ' tài khoản chưa có đồng thuận' + (rosterOn() ? ' (chưa đăng nhập được, chưa tính vào số liệu).' : ' (kiểm tra đồng thuận vẫn bắt buộc).'));
  const testN = S.filter(r => isTest(r[0])).length; if (testN) o.issues.push('Còn ' + testN + ' tài khoản TEST trong bảng Students: hãy xóa các dòng này trước khi nghiên cứu chính thức.');
  const wr = rows(WR()).filter(r => R[String(r[1])]), wrs = rows(WRT()), unsc = wr.filter(r => !wrs.some(z => String(z[10] || '') == String(r[8] || '') && r[8])).length; if (unsc) o.issues.push(unsc + ' bài viết chưa có phiếu chấm.');
  const spkOne = {}; rows(SPK()).forEach(r => { const k = r[2] + '|' + r[3]; (spkOne[k] = spkOne[k] || {})[r[1]] = 1; }); const single = Object.keys(spkOne).filter(k => Object.keys(spkOne[k]).length < 2).length; if (single) o.issues.push(single + ' lượt chấm nói chỉ có 1 giám khảo (thiết kế yêu cầu 2 giám khảo độc lập).');
  const lowN = G.filter(g => o.groups[g].in_research_set < 30); if (lowN.length) o.issues.push('Nhóm ' + lowN.join(', ') + ' dưới 30 học sinh trong tập nghiên cứu; cỡ mẫu có thể chưa đủ cho kiểm định.');
  return o;
}
function backupNow() { // chạy từ trình soạn thảo Apps Script hoặc bằng trigger hằng ngày (installBackupTrigger)
  const f = DriveApp.getFileById(ss().getId()), name = 'AEL-backup-' + Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyyMMdd-HHmm'); const c = f.makeCopy(name); return c.getUrl();
}
function installBackupTrigger() { ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() == 'backupNow').forEach(t => ScriptApp.deleteTrigger(t)); ScriptApp.newTrigger('backupNow').timeBased().everyDays(1).atHour(2).create(); return 'Đã bật sao lưu hằng ngày lúc 2 giờ sáng.'; }

/* ---------- Thống kê cho dashboard giáo viên / nhà nghiên cứu ---------- */
function buildStats(demo, only) {
  const isDemo = id => isTest(String(id)), S = rows(ST()).filter(r => (!only || only[String(r[0])]) && (!!demo || (!isDemo(r[0]) && !withdrawn(r) && (!rosterOn() || consentOK(r))))), E = rows(EV()), I = rows(IT()), SP = rows(SPK()), now = Date.now(), U = {};
  S.forEach(r => { U[String(r[0])] = { id: String(r[0]), cls: r[1], grp: r[2], t0: null, place: null, lv: null, ses: 0, acc: [], secs: 0, co: 0, q: {}, qs: {}, act: [], sess: [], first: {}, talk: 0, sp: [], li: [], sk: {} }; });
  E.forEach(r => {
    const u = U[String(r[1])]; if (!u) return; const t = T(r[0]), ty = r[4];
    if (ty == 'login' && u.t0 === null) u.t0 = t;
    if (ty == 'place') u.place = +r[6];
    if (ty == 'level') u.lv = +r[6];
    if (ty == 'session') { u.ses++; u.acc.push(+r[6]); u.secs += +r[7] || 0; u.act.push(t); u.sess.push(t); }
    if (ty == 'coach') { u.co++; u.act.push(t); }
    if (ty == 'quiz') { u.q[r[5]] = +r[6]; try { u.qs[r[5]] = JSON.parse(r[7]); } catch (e) { } }
    if (ty == 'talk') u.talk += +r[6] || 0;
    if (ty == 'shadow') u.talk += +r[7] || 0;
  });
  I.forEach(r => {
    const u = U[String(r[1])]; if (!u || String(r[7]).indexOf('quiz') == 0 || r[7] == 'place') return;
    { const z = u.sk[r[4]] = u.sk[r[4]] || { n: 0, ok: 0 }; z.n++; z.ok += +r[6] == 1 ? 1 : 0; }
    if (r[4] == 's' && r[8] !== '') u.sp.push(+r[8]); if (r[4] == 'l') u.li.push(+r[6] * 100);
    if (r[4] != 'v' || +r[6] != 1) return; const k = r[3]; if (!(k in u.first)) u.first[k] = T(r[0]);
  });
  const list = Object.keys(U).map(k => U[k]), act = list.filter(u => u.t0 !== null);
  const T0 = act.length ? Math.min.apply(null, act.map(u => u.t0)) : now;
  const nw = Math.min(30, Math.floor((now - T0) / (7 * DAY)) + 1), labels = []; for (let w = 0; w < nw; w++) labels.push('T' + (w + 1));
  const mean = a => { a = a.filter(x => x != null && !isNaN(x)); return a.length ? +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(2) : null; };
  const lvOf = u => u.grp == 'TN2' ? Math.min(MAX_LEVEL, Math.floor(u.ses / 2)) : (u.lv != null ? u.lv : u.place);
  // điểm nói: trung bình các giám khảo cho mỗi (học sinh, đợt)
  const spk = {}, diff = [];
  SP.forEach(r => { const k = r[2] + '|' + r[3]; (spk[k] = spk[k] || []).push(+r[8]); });
  const spkU = {}; Object.keys(spk).forEach(k => { const a = spk[k], p = k.split('|'); (spkU[p[1]] = spkU[p[1]] || {})[p[0]] = mean(a); if (a.length >= 2) diff.push(Math.abs(a[0] - a[1])); });
  const retention = (us, f, days, wk) => { const el = us.filter(u => u.t0 !== null && now >= u.t0 + (wk ? wk * 7 : days) * DAY); if (!el.length) return null; const ok = el.filter(u => f(u)).length; return { p: Math.round(ok / el.length * 100), n: el.length }; };
  const groups = {}, series = {};
  GROUPS.forEach(g => {
    const all = list.filter(u => u.grp == g), us = all.filter(u => u.t0 !== null), o = { n: all.length, nAct: us.length };
    o.ses = mean(us.map(u => u.ses)); o.acc = mean(us.flatMap(u => u.acc)); o.lvl = mean(us.map(lvOf));
    o.coach = mean(us.map(u => u.co)); o.min = mean(us.map(u => Math.round(u.secs / 60)));
    o.vocab = mean(us.map(u => Object.keys(u.first).length));
    o.prof = {}; ['l', 's', 'r', 'v', 'g'].forEach(k => { o.prof[k] = mean(us.map(u => u.sk[k] && u.sk[k].n ? u.sk[k].ok / u.sk[k].n * 100 : null)); }); o.prof.w = mean(us.map(u => writeScore(u.id).p));
    o.talk = mean(us.map(u => Math.round(u.talk / 6) / 10)); o.spkacc = mean(us.map(u => mean(u.sp))); o.lisacc = mean(us.map(u => mean(u.li)));
    KEYS.forEach(k => { const has = us.filter(u => k in u.q); o[k] = mean(has.map(u => u.q[k])); o['lis_' + k] = mean(has.map(u => u.qs[k] && u.qs[k].l)); o['read_' + k] = mean(has.map(u => u.qs[k] && u.qs[k].r)); o['n_' + k] = has.length; });
    o.spk = {}; KEYS.forEach(k => { const v = us.map(u => (spkU[k] || {})[u.id]); o.spk[k] = mean(v); });
    o.ret = {
      d7: retention(us, u => u.act.some(t => t >= u.t0 + 7 * DAY), 7), d30: retention(us, u => u.act.some(t => t >= u.t0 + 30 * DAY), 30),
      w4: retention(us, u => u.act.some(t => t >= u.t0 + 21 * DAY && t < u.t0 + 28 * DAY), 0, 4),
      w12: retention(us, u => u.act.some(t => t >= u.t0 + 77 * DAY && t < u.t0 + 84 * DAY), 0, 12),
      w24: retention(us, u => u.act.some(t => t >= u.t0 + 161 * DAY && t < u.t0 + 168 * DAY), 0, 24)
    };
    groups[g] = o;
    const wk = [], vo = [];
    for (let w = 0; w < nw; w++) {
      const a = T0 + w * 7 * DAY, b = a + 7 * DAY;
      wk.push(us.length ? +(us.reduce((s, u) => s + u.sess.filter(t => t >= a && t < b).length, 0) / us.length).toFixed(2) : null);
      vo.push(us.length ? +(us.reduce((s, u) => s + Object.keys(u.first).filter(k => u.first[k] < b).length, 0) / us.length).toFixed(1) : null);
    }
    series[g] = { ses: wk, voc: vo };
  });
  const risk = [], tbl = [];
  act.forEach(u => {
    const last = u.act.length ? Math.max.apply(null, u.act) : u.t0, idle = Math.floor((now - last) / DAY), l3 = u.acc.slice(-3), low = l3.length == 3 && l3.every(a => a < 50);
    tbl.push([u.id, u.cls, u.grp, lvOf(u), u.ses, mean(u.acc), idle]);
    if (u.grp != 'DC' && (idle >= 5 || low)) risk.push({ id: u.id, cls: u.cls, grp: u.grp, level: lvOf(u), idle, why: (idle >= 5 ? 'Vắng ' + idle + ' ngày' : '') + (idle >= 5 && low ? '; ' : '') + (low ? '3 buổi gần nhất <50%' : '') });
  });
  risk.sort((a, b) => b.idle - a.idle);
  return { ver: VER, weights: weights(), groups, weeks: { labels, series }, risk, students: tbl, open: qzOpen(), kappa: 'Cohen kappa: đang nâng cấp', raterDiff: mean(diff) };
}


/* =====================================================================
   AEL 2.7.2 – Đồng thuận kép và gia cố nền tảng bảo mật: quản trị tạo mã giáo viên; giáo viên tạo lớp và mã học sinh; theo dõi theo lớp
   ===================================================================== */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pad = (n, w) => String(n).padStart(w, '0');
function failCount(key) { const c = CacheService.getScriptCache(); c.put(key, String((+c.get(key) || 0) + 1), 600); }
function classBoard(cid, days) {
  const now = Date.now(), from = now - days * DAY, M = {};
  const sig = {}; signals(days, false).forEach(a => { sig[String(a.id)] = a; });
  rows(ST()).filter(r => String(r[1]).toUpperCase() == cid).forEach(r => { const id = String(r[0]); M[id] = { id, label: String(r[10] || ''), grp: r[2], consent: consentOK(r), parentConsent: String(r[11] || '') === 'Y', studentAssent: String(r[14] || '') === 'Y', pin: !!r[4], withdrawn: withdrawn(r), logins: 0, first: null, last: null, sessions: 0, sessionsN: 0, accs: [], level: null, place: null, coach: 0, talk: 0, quiz: {}, items: 0, ok: 0 }; });
  rows(EV()).forEach(r => {
    const m = M[String(r[1])]; if (!m) return; const t = T(r[0]), ty = r[4];
    if (!m.first || t < m.first) m.first = t; if (!m.last || t > m.last) m.last = t;
    if (ty == 'login') m.logins++; else if (ty == 'place') m.place = +r[6]; else if (ty == 'level') m.level = +r[6];
    else if (ty == 'session') { m.sessions++; m.accs.push(+r[6]); if (t >= from) m.sessionsN++; }
    else if (ty == 'coach') m.coach++; else if (ty == 'talk') m.talk += +r[6] || 0; else if (ty == 'shadow') m.talk += +r[7] || 0;
    else if (ty == 'quiz' && KEYS.indexOf(String(r[5])) >= 0) m.quiz[String(r[5])] = +r[6];
  });
  rows(IT()).forEach(r => { const m = M[String(r[1])]; if (!m || String(r[7]).indexOf('quiz') == 0 || r[7] == 'place') return; m.items++; if (+r[6] == 1) m.ok++; });
  const list = Object.keys(M).sort().map(id => {
    const m = M[id], a = sig[id], last5 = m.accs.slice(-5), lvl = m.grp == 'TN2' ? Math.min(MAX_LEVEL, Math.floor(m.sessions / 2)) : (m.level != null ? m.level : m.place);
    return { id, label: m.label, grp: m.grp, consent: m.consent, parentConsent: m.parentConsent, studentAssent: m.studentAssent, pin: m.pin, withdrawn: m.withdrawn, logins: m.logins, lastDays: m.last ? Math.floor((now - m.last) / DAY) : null, sessions: m.sessions, sessionsN: m.sessionsN,
      acc: last5.length ? Math.round(last5.reduce((x, y) => x + y, 0) / last5.length) : null, itemAcc: m.items ? Math.round(m.ok / m.items * 100) : null, items: m.items, level: lvl, coach: m.coach, talkMin: Math.round(m.talk / 6) / 10,
      pre: m.quiz.pre == null ? null : m.quiz.pre, post: m.quiz.post == null ? null : m.quiz.post, late: m.quiz.late == null ? null : m.quiz.late, risk: a ? a.risk : 0, riskLevel: a ? a.level : 'green' };
  });
  const act = list.filter(x => x.logins > 0);
  return { cid, days, n: list.length, summary: { n: list.length, consented: list.filter(x => x.consent).length, pin: list.filter(x => x.pin).length, loggedIn: act.length, activeN: list.filter(x => x.lastDays != null && x.lastDays < days).length,
    sessions: list.reduce((s, x) => s + x.sessions, 0), preDone: list.filter(x => x.pre != null).length, postDone: list.filter(x => x.post != null).length, red: list.filter(x => x.riskLevel == 'red').length, yellow: list.filter(x => x.riskLevel == 'yellow').length }, rows: list };
}
Object.assign(H, {
  /* ----- Đăng nhập quản trị / giáo viên ----- */
  tlogin(d) {
    const id = String(d.tid || '').trim().toUpperCase(), pw = String(d.pw || '');
    if (!/^[A-Z0-9_-]{2,20}$/.test(id) || !pw) throw 'Hãy nhập mã và mật khẩu';
    const fk = 'tf:' + id; if (+CacheService.getScriptCache().get(fk) >= 5) throw 'Sai quá 5 lần. Hãy đợi 10 phút hoặc nhờ quản trị đặt lại mật khẩu.';
    const bad = () => { failCount(fk); throw 'Sai mã hoặc mật khẩu'; };
    if (id === ADMIN_ID) { const k = adminKey(); if (!k || pw !== k) bad(); CacheService.getScriptCache().remove(fk); return { tid: ADMIN_ID, role: 'admin', name: 'Quản trị', tt: mkStaffTok(ADMIN_ID, adminEpoch()) }; }
    const t = TCH(), R = rows(t), i = R.findIndex(r => String(r[0]).toUpperCase() == id);
    if (i < 0 || String(R[i][5]) !== 'active' || sha(R[i][3] + pw) != R[i][2]) bad();
    CacheService.getScriptCache().remove(fk); t.getRange(i + 2, 9, 1, 1).setValues([[new Date()]]);
    return { tid: id, role: 'teacher', name: String(R[i][1] || ''), tt: mkStaffTok(id, epochOf(R[i])) };
  },
  t_whoami(d) { const A = tch(d); return { tid: A.tid, role: A.role, name: A.name, ver: VER }; },
  t_logout(d) { const A = tch(d); if (A.role === 'admin') { P.setProperty('ADMIN_SESSION_EPOCH', String(adminEpoch() + 1)); return { ok: 1, sessionsRevoked: true }; } const t = TCH(), R = rows(t), i = R.findIndex(r => String(r[0]) === A.tid); if (i < 0) throw 'Không tìm thấy tài khoản'; t.getRange(i + 2, 11, 1, 1).setValues([[epochOf(R[i]) + 1]]); return { ok: 1, sessionsRevoked: true }; },
  t_passwd(d) { // giáo viên tự đổi mật khẩu
    const A = tch(d); if (A.role !== 'teacher') throw 'Quản trị đổi khóa trong Script properties (ADMIN_KEY)';
    const np = String(d.newpw || ''); if (np.length < 8) throw 'Mật khẩu mới cần ít nhất 8 ký tự';
    const t = TCH(), R = rows(t), i = R.findIndex(r => String(r[0]) == A.tid); if (i < 0 || sha(R[i][3] + String(d.oldpw || '')) != R[i][2]) throw 'Mật khẩu hiện tại không đúng';
    const salt = Utilities.getUuid(); t.getRange(i + 2, 3, 1, 2).setValues([[sha(salt + np), salt]]); t.getRange(i + 2, 11, 1, 1).setValues([[epochOf(R[i]) + 1]]); return { ok: 1, sessionsRevoked: true };
  },
  /* ----- Quản trị: tài khoản giáo viên ----- */
  t_create(d) {
    const A = chk(d), l = LockService.getScriptLock(); l.waitLock(10000);
    try {
      const t = TCH(), R = rows(t), name = String(d.name || '').trim().slice(0, 60);
      let n = R.reduce((m, r) => { const x = /^GV(\d+)$/.exec(String(r[0])); return x ? Math.max(m, +x[1]) : m; }, 0) + 1; const tid = 'GV' + pad(n, 3), pw = rndStr(8), salt = Utilities.getUuid();
      t.appendRow([tid, name, sha(salt + pw), salt, 'teacher', 'active', new Date(), A.tid, '', '', 1]);
      return { tid, name, pw, note: 'Mật khẩu chỉ hiện một lần. Hãy gửi riêng cho giáo viên.' };
    } finally { l.releaseLock(); }
  },
  t_list(d) {
    chk(d); const C = rows(CLS()), S = rows(ST());
    return { rows: rows(TCH()).map(r => ({ tid: String(r[0]), name: String(r[1] || ''), status: String(r[5]), created: String(r[6]), lastLogin: r[8] ? String(r[8]) : '', classes: C.filter(c => String(c[2]) == String(r[0])).length, students: S.filter(x => String(x[9] || '') == String(r[0])).length })) };
  },
  t_reset(d) {
    chk(d); const t = TCH(), id = String(d.tid || '').trim().toUpperCase(), i = rows(t).findIndex(r => String(r[0]).toUpperCase() == id); if (i < 0) throw 'Không tìm thấy giáo viên';
    const pw = rndStr(12), salt = Utilities.getUuid(); t.getRange(i + 2, 3, 1, 2).setValues([[sha(salt + pw), salt]]); t.getRange(i + 2, 11, 1, 1).setValues([[epochOf(rows(t)[i]) + 1]]); CacheService.getScriptCache().remove('tf:' + id); return { tid: id, pw, sessionsRevoked: true, note: 'Mật khẩu mới chỉ hiện một lần; các phiên cũ đã bị thu hồi.' };
  },
  t_status(d) {
    chk(d); const t = TCH(), id = String(d.tid || '').trim().toUpperCase(), i = rows(t).findIndex(r => String(r[0]).toUpperCase() == id); if (i < 0) throw 'Không tìm thấy giáo viên';
    t.getRange(i + 2, 6, 1, 1).setValues([[d.active ? 'active' : 'disabled']]); t.getRange(i + 2, 11, 1, 1).setValues([[epochOf(rows(t)[i]) + 1]]); return { ok: 1, status: d.active ? 'active' : 'disabled', sessionsRevoked: true };
  },
  /* ----- Lớp ----- */
  class_create(d) {
    const A = tch(d), l = LockService.getScriptLock(); l.waitLock(10000);
    try {
      const name = String(d.name || '').trim().slice(0, 40); if (!name) throw 'Hãy đặt tên lớp';
      let owner = A.tid; if (A.role === 'admin') { owner = String(d.tid || '').trim().toUpperCase(); if (!rows(TCH()).some(r => String(r[0]) == owner && String(r[5]) == 'active')) throw 'Hãy chọn giáo viên phụ trách (đang hoạt động)'; }
      let cid; do { cid = 'L' + rndStr(4, 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'); } while (classRow(cid) || rows(ST()).some(r => String(r[1]).toUpperCase() == cid));
      let g = pickGroup(); if (A.role === 'admin' && GROUPS.indexOf(String(d.grp || '')) >= 0) g = d.grp;
      const grade = ['10','11','12'].includes(String(d.grade||'')) ? String(d.grade) : '';
      CLS().appendRow([cid, name, owner, g, 'open', new Date(), String(d.year || '2026-2027').slice(0, 9), grade]);
      return { cid, name, grp: g, tid: owner };
    } finally { l.releaseLock(); }
  },
  class_list(d) {
    const A = tch(d), S = rows(ST()), now = Date.now(), ev = {}; rows(EV()).forEach(r => { if (r[4] == 'login' || r[4] == 'session') { const id = String(r[1]), t = T(r[0]); if (!ev[id] || t > ev[id]) ev[id] = t; } });
    const mk = (cid, name, tid, grp, status, legacy, grade) => { const a = S.filter(r => String(r[1]).toUpperCase() == String(cid).toUpperCase()); return { cid, name, tid, grp, status, grade: String(grade||''), legacy: !!legacy, n: a.length, consented: a.filter(consentOK).length, pin: a.filter(r => r[4]).length, active7: a.filter(r => ev[String(r[0])] && now - ev[String(r[0])] < 7 * DAY).length }; };
    const C = rows(CLS()), out = C.filter(r => A.role === 'admin' ? (!d.tid || String(r[2]) == String(d.tid)) : String(r[2]) == A.tid).map(r => mk(String(r[0]), String(r[1]), String(r[2]), String(r[3]), String(r[4]), false, String(r[7]||''))), have = {}; C.forEach(r => { have[String(r[0]).toUpperCase()] = 1; });
    if (A.role === 'admin' && !d.tid) { const seen = {}; S.forEach(r => { const k = String(r[1]).toUpperCase(); if (!k || have[k] || seen[k]) return; seen[k] = 1; out.push(mk(k, k, '', String(r[2]), 'open', true, '')); }); }
    return { rows: out };
  },
  class_assign(d) { // quản trị: gán lớp cũ (chưa có chủ) hoặc chuyển lớp sang giáo viên khác
    chk(d); const cid = String(d.cid || '').trim().toUpperCase(), tid = String(d.tid || '').trim().toUpperCase(); if (!cid) throw 'Thiếu mã lớp';
    if (!rows(TCH()).some(r => String(r[0]) == tid && String(r[5]) == 'active')) throw 'Giáo viên không tồn tại hoặc đã bị khóa';
    const S = ST(), R = rows(S), mine = R.map((r, i) => [r, i]).filter(x => String(x[0][1]).toUpperCase() == cid); if (!mine.length && !classRow(cid)) throw 'Không tìm thấy lớp này';
    const c = CLS(), CR = rows(c), i = CR.findIndex(r => String(r[0]).toUpperCase() == cid);
    if (i < 0) { const gs = mine.map(x => x[0][2]); c.appendRow([cid, cid, tid, gs[0] || pickGroup(), 'open', new Date(), '2026-2027', '']); } else c.getRange(i + 2, 3, 1, 1).setValues([[tid]]);
    mine.forEach(x => S.getRange(x[1] + 2, 10, 1, 1).setValues([[tid]])); return { ok: 1, students: mine.length };
  },
  class_setgroup(d) { // quản trị: đổi nhóm của lớp (chỉ khi lớp chưa có hoạt động học để bảo toàn thiết kế)
    chk(d); const cid = String(d.cid || '').trim().toUpperCase(), g = String(d.grp || ''); if (GROUPS.indexOf(g) < 0) throw 'Nhóm phải là TN1, TN2 hoặc DC';
    const r = classRow(cid); if (!r) throw 'Không tìm thấy lớp'; const S = ST(), R = rows(S), ids = {}; R.forEach(x => { if (String(x[1]).toUpperCase() == cid) ids[String(x[0])] = 1; });
    if (rows(EV()).some(e => ids[String(e[1])] && ['session', 'quiz', 'place', 'level'].indexOf(String(e[4])) >= 0)) throw 'Lớp đã có hoạt động học hoặc kiểm tra, không đổi nhóm để bảo toàn thiết kế đối chứng.';
    const c = CLS(), i = rows(c).findIndex(x => String(x[0]).toUpperCase() == cid); c.getRange(i + 2, 4, 1, 1).setValues([[g]]);
    R.forEach((x, k) => { if (ids[String(x[0])]) S.getRange(k + 2, 3, 1, 1).setValues([[g]]); }); return { ok: 1, grp: g };
  },
  class_close(d) { const A = tch(d), r = ownClass(A, d.cid), c = CLS(), i = rows(c).findIndex(x => String(x[0]) == String(r[0])); c.getRange(i + 2, 5, 1, 1).setValues([[d.closed ? 'closed' : 'open']]); return { ok: 1 }; },
  /* ----- Mã học sinh theo lớp ----- */
  stu_gen(d) { // tạo n mã học sinh cho lớp: <mã lớp>-01, -02…; nhãn (số thứ tự/ký hiệu riêng của giáo viên) KHÔNG dùng họ tên thật
    const A = tch(d), l = LockService.getScriptLock(); l.waitLock(10000);
    try {
      const c = ownClass(A, d.cid); if (String(c[4]) === 'closed') throw 'Lớp đã đóng';
      const cid = String(c[0]), S = ST(), R = rows(S).filter(r => String(r[1]).toUpperCase() == cid.toUpperCase()), labels = String(d.labels || '').split(/\r?\n/).map(x => x.trim().slice(0, 30));
      const n = clamp(Math.round(+d.n || labels.filter(Boolean).length || 0), 1, 60); if (R.length + n > 80) throw 'Mỗi lớp tối đa 80 học sinh (hiện có ' + R.length + ').';
      if (labels.some(x => /@|\d{8,}/.test(x))) throw 'Nhãn không được chứa email hoặc số điện thoại. Chỉ ghi số thứ tự hoặc ký hiệu riêng.';
      let seq = R.reduce((m, r) => { const x = /-(\d+)$/.exec(String(r[0])); return x ? Math.max(m, +x[1]) : m; }, 0); const out = [];
      for (let k = 0; k < n; k++) { seq++; const id = cid + '-' + pad(seq, 2), label = labels[k] || ''; S.appendRow([id, cid, c[3], new Date(), '', '', '', '', '', String(c[2]), label, '', '', '', '', '', '']); out.push({ id, label }); }
      return { cid, grp: c[3], rows: out };
    } finally { l.releaseLock(); }
  },
  stu_label(d) { const A = tch(d), r = ownRow(A, d.sid), lab = String(d.label || '').trim().slice(0, 30); if (/@|\d{8,}/.test(lab)) throw 'Nhãn không được chứa email hoặc số điện thoại'; const S = ST(), i = rows(S).findIndex(x => String(x[0]) == String(r[0])); S.getRange(i + 2, 11, 1, 1).setValues([[lab]]); return { ok: 1 }; },
  /* ----- Theo dõi ----- */
  class_board(d) { const A = tch(d), c = ownClass(A, d.cid); return Object.assign({ name: String(c[1]), grp: String(c[3]), tid: String(c[2]) }, classBoard(String(c[0]).toUpperCase(), clamp(Math.round(+d.days || 7), 1, 60))); },
  student_timeline(d) {
    const A = tch(d), r = ownRow(A, d.sid), id = String(r[0]), E = rows(EV()).filter(x => String(x[1]) == id), daily = {};
    E.forEach(x => { const k = dstr(T(x[0])), o = daily[k] = daily[k] || { sessions: 0, events: 0 }; o.events++; if (x[4] == 'session') o.sessions++; });
    const IT_ = rows(IT()).filter(x => String(x[1]) == id && String(x[7]).indexOf('quiz') != 0 && x[7] != 'place');
    return { id, cls: r[1], grp: r[2], label: String(r[10] || ''), consent: consentOK(r), pin: !!r[4], withdrawn: withdrawn(r),
      daily: Object.keys(daily).sort().map(k => ({ date: k, sessions: daily[k].sessions, events: daily[k].events })),
      events: E.filter(x => x[4] != 'guard').slice(-80).reverse().map(x => [x[0], x[4], String(x[5]).slice(0, 40), x[6]]),
      items: IT_.slice(-40).reverse().map(x => [x[0], x[3], x[4], x[5], +x[6] == 1]), itemCount: IT_.length,
      writings: rows(WR()).filter(x => String(x[1]) == id).length, notes: rows(NT()).filter(x => String(x[1]).toUpperCase() == id.toUpperCase()).slice(-12).reverse().map(x => [x[0], x[2], x[3], x[4]]) };
  },
  class_export(d) { // bảng CSV theo lớp cho giáo viên (không họ tên): trạng thái, tiến độ, điểm các đợt
    const A = tch(d), c = ownClass(A, d.cid), b = classBoard(String(c[0]).toUpperCase(), 7);
    return { rows: [['Mã học sinh', 'Nhãn', 'Nhóm', 'Phụ huynh đồng ý', 'Học sinh assent', 'Có PIN', 'Số buổi luyện', 'Level', 'Độ chính xác 5 buổi gần nhất (%)', 'Số câu luyện', 'Ngày từ lần hoạt động cuối', 'Kiểm tra trước', 'Kiểm tra sau', 'Kiểm tra trễ', 'Mức cần chú ý']]
      .concat(b.rows.map(x => [x.id, x.label, x.grp, x.parentConsent ? 'Có' : 'Chưa', x.studentAssent ? 'Có' : 'Chưa', x.pin ? 'Có' : 'Chưa', x.sessions, x.level == null ? '' : x.level, x.acc == null ? '' : x.acc, x.items, x.lastDays == null ? '' : x.lastDays, x.pre == null ? '' : x.pre, x.post == null ? '' : x.post, x.late == null ? '' : x.late, x.riskLevel])) };
  }
});

const GMAP = { TN1: 'EXP-ADAPTIVE', TN2: 'CTRL-FIXED', DC: 'CTRL-NORMAL' };
function putSheet(name, header, data) {
  const t = sh(name, header), n = t.getLastRow(); if (n > 1) t.deleteRows(2, n - 1);
  if (data.length) t.getRange(2, 1, data.length, header.length).setValues(data); return data.length;
}
function aelExport(demo) {
  const RS = researchSet(), keep = id => !!demo || !!RS[String(id)], iso = x => (x instanceof Date ? x : new Date(x)).toISOString();
  const S = rows(ST()).filter(r => keep(r[0]));
  const out = {};
  out.AEL_Students = putSheet('AEL_Students', ['ResearchCode', 'Class', 'ResearchGroup', 'CreatedAt'], S.map(r => [r[0], r[1], GMAP[r[2]] || r[2], iso(r[3])]));
  const AR = [], TYPE = { pre: 'Entry', post: 'Post', late: 'Delayed' }, SKC = { v: 'V', g: 'G', l: 'L', r: 'R' }; let k = 0;
  rows(EV()).filter(r => r[4] == 'quiz' && keep(r[1])).forEach(r => {
    let by = {}; try { by = JSON.parse(r[7]) || {}; } catch (e) { }
    Object.keys(SKC).forEach(c => { if (by[c] != null && isFinite(+by[c])) AR.push(['AR-' + (++k), r[1], TYPE[r[5]] || r[5], SKC[c], Math.max(0, Math.min(100, +by[c])), 'AUTO', 'N/A', iso(r[0])]); });
  });
  // One record per learner/round/skill. When two raters score the same task,
  // export their mean so the spreadsheet does not count raters as extra learners.
  const ratedRows = (source, skill) => {
    const groups = {};
    source.filter(r => keep(r[2]) && KEYS.indexOf(String(r[3])) >= 0).forEach(r => {
      const score = Number(r[8]); if (!isFinite(score) || score < 0 || score > 100) return;
      const key = String(r[2]) + '|' + String(r[3]);
      const g = groups[key] || (groups[key] = { id: r[2], round: r[3], scores: [], raters: [], dates: [] });
      g.scores.push(score); if (r[1] && g.raters.indexOf(String(r[1])) < 0) g.raters.push(String(r[1])); g.dates.push(r[0]);
    });
    Object.keys(groups).forEach(key => {
      const g = groups[key], mean = g.scores.reduce((a, b) => a + b, 0) / g.scores.length;
      AR.push(['AR-' + (++k), g.id, TYPE[g.round] || g.round, skill, Math.round(mean * 10) / 10,
        g.raters.join('+') || 'RATER_UNKNOWN', 'Yes', iso(g.dates[g.dates.length - 1])]);
    });
  };
  ratedRows(rows(SPK()), 'S');
  ratedRows(rows(WRT()), 'W');
  out.AEL_AssessmentResults = putSheet('AEL_AssessmentResults', ['ResultID', 'ResearchCode', 'AssessmentType', 'SkillCode', 'NormalizedScore', 'RaterID', 'VerifiedByTeacher', 'SubmittedAt'], AR);
  out.AEL_AIRecommendations = putSheet('AEL_AIRecommendations', ['RecID', 'ResearchCode', 'TargetSkill', 'Level', 'Score', 'AlgorithmVersion', 'Explanation_VI', 'Source', 'CreatedAt'],
    rows(RC()).filter(r => keep(r[1])).map((r, i) => ['REC-' + (i + 1), r[1], String(r[4]).toUpperCase(), r[3], +r[5], r[7], r[6], r[8], iso(r[0])]));
  out.AEL_RecommendationComparison = putSheet('AEL_RecommendationComparison', ['ComparisonID', 'ResearchCode', 'ResearchGroup', 'Level', 'Skill', 'BaselineScore', 'CandidateScore', 'BaselineRank', 'CandidateRank', 'Confidence', 'BaselineTopSkill', 'CandidateTopSkill', 'CandidateAlgorithm', 'CreatedAt'], rows(RCOMP()).filter(r => keep(r[2])).map(r => [r[1], r[2], r[3], r[4], String(r[5]).toUpperCase(), +r[6], +r[7], +r[8], +r[9], +r[10], String(r[11]).toUpperCase(), String(r[12]).toUpperCase(), r[13], iso(r[0])]));
  // Research export deliberately excludes free-text chat content. It retains only
  // role/category and the fact that a response existed, preventing accidental PII leakage.
  out.AEL_AIInteractions = putSheet('AEL_AIInteractions', ['InteractionID', 'ResearchCode', 'PromptCategory', 'SanitizedPrompt', 'AIResponseSummary', 'FlaggedByTeacher', 'Timestamp'],
    rows(AL()).filter(r => keep(r[1])).map((r, i) => ['INT-' + (i + 1), r[1], r[3], '[Nội dung hội thoại không xuất trong bộ dữ liệu nghiên cứu]', '[Có phản hồi AI; nội dung không xuất]', r[7] ? 'Yes' : 'No', iso(r[0])]));
  out.AEL_LearningProgress = putSheet('AEL_LearningProgress', ['ResearchCode', 'Sessions', 'Level', 'TalkMinutes'], S.filter(r => r[2] != 'DC').map(r => { const st = state(String(r[0]), r[2]); return [r[0], st.sessions, st.level, st.talkMin]; }));
  return out;
}
