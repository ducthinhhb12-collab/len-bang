/* ==========================================================================
   LÊN BẢNG! — Game show gọi tên học sinh
   Ứng dụng tĩnh, không phụ thuộc thư viện. Dữ liệu lưu trong localStorage.
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Hằng số & dữ liệu
     ------------------------------------------------------------------------ */
  const STORAGE_KEY = 'len-bang-v1';
  const MAX_ROSTER = 60;
  const MAX_HISTORY = 200;

  const DEFAULT_ROSTER = [
    'An', 'Bình', 'Châu', 'Dũng', 'Giang', 'Hà', 'Huy', 'Khánh',
    'Linh', 'Long', 'Mai', 'Minh', 'Nam', 'Ngọc', 'Phong', 'Trang'
  ];

  const GAME_META = {
    wheel: { title: 'Vòng quay vận mệnh', short: 'Vòng quay', icon: '🎡', accent: '#FFD23F' },
    bomb: { title: 'Bom nổ chậm', short: 'Bom nổ chậm', icon: '💣', accent: '#FF9F1C' },
    doors: { title: 'Ô cửa bí mật', short: 'Ô cửa bí mật', icon: '🚪', accent: '#6FE0D3' },
    duel: { title: 'Song đấu 1v1', short: 'Song đấu 1v1', icon: '⚔️', accent: '#B3A0FF' }
  };

  const WHEEL_COLORS = ['#FFD23F', '#FF8585', '#6FE0D3', '#FFB25C', '#B3A0FF', '#A6E89B', '#FFA8CC'];
  const AVATAR_COLORS = ['#FFD23F', '#FF9EC4', '#7FD1FF', '#9BE290', '#FFB25C', '#B3A0FF', '#6FE0D3', '#FF8A8A'];
  const DOOR_COLORS = [
    { bg: '#FFD23F', win: '#FFF3C4' }, { bg: '#FF8585', win: '#FFE1DC' },
    { bg: '#6FE0D3', win: '#DFFBF7' }, { bg: '#B3A0FF', win: '#ECE6FF' },
    { bg: '#FFB25C', win: '#FFEACC' }, { bg: '#A6E89B', win: '#EAFBE4' },
    { bg: '#FFA8CC', win: '#FFE6F2' }, { bg: '#8AD7FF', win: '#E3F5FF' }
  ];

  const ROAST_LINES = [
    'Số trời đã chọn bạn. Trời không nhận trách nhiệm giải thích.',
    'Bảng đã gọi tên. Bạn có ba giây để… tiêu hóa sự thật.',
    'Đừng nhìn ai nữa, người ta cũng đang nhìn bạn đấy.',
    'Xin chúc mừng! Bạn vừa trúng suất lên bảng miễn phí, không hoàn tiền.',
    'Bạn có quyền im lặng, nhưng không có quyền ngồi lại chỗ cũ.',
    'Vận may gọi tên bạn. Ngồi xuống đi, gọi lần nữa mới được trả lời.',
    'Không phải cô ghét bạn đâu. Chỉ là vòng quay rất có gu.',
    'Hôm nay bạn là nhân vật chính. Kịch bản do cây bút (và bảng) quyết định.',
    'Bạn đã được chọn! Đề nghị không trao đổi với khán giả phía dưới.',
    'Đừng buồn. Ít nhất bạn cũng đang đứng trên… bục giảng.',
    'Có những người sinh ra để tỏa sáng. Hôm nay trời chọn đúng bạn.',
    'Đề nghị bạn lên bảng trong tư thế bình tĩnh nhất có thể. Cố lên!',
    'Cơ hội đã gõ cửa. Nó còn không thèm chờ bạn ra mở.',
    'Bạn vừa được tuyển thẳng lên bảng. Không cần nộp hồ sơ.',
    'Đừng lo, bảng không cắn đâu. Chỉ hơi… nghiện gọi tên thôi.'
  ];

  const WHEEL_TIPS = [
    'Mẹo nhỏ: nhắm mắt lại cũng không giúp bạn trốn khỏi vòng quay đâu.',
    'Vòng quay rất công tâm. Nó không biết ai đã học bài, ai chưa.',
    'Bí quyết để không bị gọi: không có. Chúc may mắn!',
    'Cả lớp cùng hô “quay đi” nào — to vào, cho nó… quay nhanh hơn.',
    'Ai đang ngồi thẳng nhất? Chưa chắc đã thoát đâu nhé.'
  ];

  const BOMB_IDLE_CAPTIONS = [
    'Quả bom này không có nút tắt. Thật đấy. Bấm châm ngòi khi cả lớp đã sẵn sàng!',
    'Ngòi bom đã sẵn sàng. Bạn đã sẵn sàng… chưa?',
    'Một tiếng “tích tắc” đổi một tiếng cười. Bấm đi nào!',
    'Quả bom nhỏ này có thể không nổ to, nhưng danh dự thì chưa chắc.'
  ];

  const BOMB_LIVE_CAPTIONS = [
    'Đừng chớp mắt. Bom không có mắt đâu.',
    'Chuyền nhanh lên! Ai bảo ngồi im?',
    'Ngòi còn dài mà… không, sắp hết rồi!',
    'Bình tĩnh nào. Bình tĩnh là chuyện của người khác.',
    'Có ai muốn đổi chỗ không? Muộn rồi.',
    'Quả bom đang cười. Nụ cười ấy không lành đâu.',
    'Tích tắc… tích tắc… bạn có nghe thấy gì không?'
  ];

  const DOOR_MISSIONS = [
    'Giải thích bài này như đang bán rau ngoài chợ: to, rõ, cuốn hút và có giá.',
    'Trình bày trong 30 giây, không được dùng các từ “thì”, “là”, “mà”.',
    'Vừa nói vừa minh họa như đang dự báo thời tiết, càng nhiệt tình càng tốt.',
    'Giải bài trong im lặng tuyệt đối — chỉ được gõ bảng và dùng ánh mắt.',
    'Mở đầu bằng câu: “Em xin phép được tỏa sáng ạ!” rồi trình bày thật nghiêm túc.',
    'Trình bày xong phải tự chấm điểm và giải thích vì sao mình xứng đáng điểm đó.',
    'Được quyền chọn một bạn làm trợ lý, nhưng bạn vẫn phải là người nói chính.',
    'Nói to hơn cô giáo một chút, nhưng vẫn phải lễ phép và không được hét.',
    'Đứng nghiêm như đang chào cờ, trình bày xong mới được thở phào.',
    'Nếu quên bài, được nói “Em đang kiểm tra độ bền của bảng” đúng một lần.',
    'Kết thúc bài bằng một câu chúc cả lớp học vui, nghe thật… truyền cảm.',
    'Trình bày như đang làm hướng dẫn viên du lịch: tay chỉ trái, chỉ phải thật dứt khoát.',
    'Mỗi lần nói “em” phải kèm một cái gật đầu thật chắc. Thử xem có kịp không.',
    'Giải thích đủ to cho bạn bàn cuối nghe được — nhưng không được hét.',
    'Cấm dùng tay khi trình bày. Tay chỉ được đặt yên trên bục.',
    'Trình bày trong 45 giây và kết thúc bằng câu: “Bài học hôm nay rất đáng nhớ ạ!”'
  ];

  const DOOR_LINES = [
    'Cánh cửa không bao giờ mở sai người.',
    'Bạn đã chọn đúng ô… đen. Chúc mừng!',
    'Duyên số vừa gõ cửa. Bạn ra mở nhé!',
    'Cửa mở rồi, giờ chỉ còn thiếu… một tràng pháo tay.',
    'Không phải ô xấu, chỉ là ô hơi… thử thách thôi!',
    'Bí mật đã lộ diện. Đề nghị bạn giữ bình tĩnh.'
  ];

  const DUEL_LINES = [
    'Kèo này không có người thua — chỉ có hai người cùng lên bảng.',
    'Hai bạn nhìn nhau đi. Người ta gọi đó là… đồng cam cộng khổ.',
    'Một người giải bài, một người… chứng kiến lịch sử.',
    'Số phận đã se duyên cho hai bạn bằng một viên phấn.',
    'Đề nghị hai đấu sĩ giữ bình tĩnh. Cả lớp đang xem đấy.',
    'Cặp đôi hoàn cảnh này sẽ cùng tỏa sáng. Ít nhất là dưới ánh đèn lớp học.',
    'Đừng cãi nhau xem ai giỏi hơn. Cả hai đều đang đứng cùng một chỗ mà.',
    'Trời sinh một cặp… để cùng lên bảng. Chúc mừng!',
    'Tình bạn đẹp nhất là tình bạn cùng nhau đối mặt với câu hỏi khó.',
    'Hai người, một bục giảng, vô số khán giả. Kèo này căng à nha!'
  ];

  const DUEL_QUOTES_A = ['Số trời đã gọi tên!', 'Đã bị “chọn mặt gửi vàng”.', 'Không trốn được rồi!', 'Ánh đèn sân khấu đã chiếu vào bạn.'];
  const DUEL_QUOTES_B = ['Trời cũng không dám cãi!', 'Đồng đội của bạn đây rồi.', 'Hai số phận, một viên phấn.', 'Cùng nhau tỏa sáng thôi!'];

  /* ------------------------------------------------------------------------
     DOM helpers
     ------------------------------------------------------------------------ */
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

  const els = {
    topbar: $('#topbar'), main: $('#main'), footer: $('.footer'),
    openRosterBtn: $('#openRosterBtn'), rosterCountTop: $('#rosterCountTop'),
    openHistoryBtn: $('#openHistoryBtn'), historyCountTop: $('#historyCountTop'),
    soundBtn: $('#soundBtn'), fullscreenBtn: $('#fullscreenBtn'),
    heroRandomBtn: $('#heroRandomBtn'), heroRosterBtn: $('#heroRosterBtn'),
    fairToggleHero: $('#fairToggleHero'),
    statRoster: $('#statRoster'), statCalled: $('#statCalled'), statLeft: $('#statLeft'), statLeftLabel: $('#statLeftLabel'),
    drawerBackdrop: $('#drawerBackdrop'),
    rosterDrawer: $('#rosterDrawer'), rosterInput: $('#rosterInput'), rosterLineCount: $('#rosterLineCount'),
    saveRosterBtn: $('#saveRosterBtn'), resetRosterBtn: $('#resetRosterBtn'),
    ocrBox: $('#ocrBox'), ocrFileInput: $('#ocrFileInput'), ocrPickBtn: $('#ocrPickBtn'), ocrRunBtn: $('#ocrRunBtn'),
    ocrPreview: $('#ocrPreview'), ocrPreviewImg: $('#ocrPreviewImg'), ocrPreviewName: $('#ocrPreviewName'),
    ocrProgress: $('#ocrProgress'), ocrProgressFill: $('#ocrProgressFill'), ocrStatus: $('#ocrStatus'),
    fairToggleDrawer: $('#fairToggleDrawer'), soundToggleDrawer: $('#soundToggleDrawer'), voiceToggleDrawer: $('#voiceToggleDrawer'),
    resetRoundBtn: $('#resetRoundBtn'), roundSummary: $('#roundSummary'),
    historyDrawer: $('#historyDrawer'), historySummary: $('#historySummary'), historyList: $('#historyList'), clearHistoryBtn: $('#clearHistoryBtn'),
    gameView: $('#gameView'), gameTopbar: $('.game-topbar'), gameStage: $('.game-stage'), gameBackBtn: $('#gameBackBtn'),
    gameTopIcon: $('#gameTopIcon'), gameTitle: $('#gameTitle'), gamePoolInfo: $('#gamePoolInfo'), gameFairInfo: $('#gameFairInfo'),
    panelWheel: $('#panel-wheel'), panelBomb: $('#panel-bomb'), panelDoors: $('#panel-doors'), panelDuel: $('#panel-duel'),
    wheelZone: $('#wheelZone'), wheelSvg: $('#wheelSvg'), wheelPoolLabel: $('#wheelPoolLabel'), wheelPoolPreview: $('#wheelPoolPreview'),
    wheelPoolCount: $('#wheelPoolCount'), wheelTip: $('#wheelTip'), wheelSpinBtn: $('#wheelSpinBtn'), wheelSpinLabel: $('#wheelSpinLabel'),
    bombZone: $('#bombZone'), bombTimer: $('#bombTimer'), fuseBar: $('#fuseBar'), bombNames: $('#bombNames'),
    bombPoolCount: $('#bombPoolCount'), bombCaption: $('#bombCaption'), bombStartBtn: $('#bombStartBtn'), bombStartLabel: $('#bombStartLabel'),
    doorsShuffleBtn: $('#doorsShuffleBtn'), doorsBoard: $('#doorsBoard'),
    duelArena: $('#duelArena'), duelSideL: $('#duelSideL'), duelSideR: $('#duelSideR'),
    duelAvatarL: $('#duelAvatarL'), duelAvatarR: $('#duelAvatarR'),
    duelNameL: $('#duelNameL'), duelNameR: $('#duelNameR'), duelQuoteL: $('#duelQuoteL'), duelQuoteR: $('#duelQuoteR'),
    duelVerdict: $('#duelVerdict'), duelDrawBtn: $('#duelDrawBtn'), duelDrawLabel: $('#duelDrawLabel'),
    resultModal: $('#resultModal'), resultBackdrop: $('#resultBackdrop'), resultCloseBtn: $('#resultCloseBtn'),
    resultAgainBtn: $('#resultAgainBtn'), resultHomeBtn: $('#resultHomeBtn'), resultCard: $('.result-card'),
    resultIcon: $('#resultIcon'), resultKicker: $('#resultKicker'), resultName: $('#resultName'), resultLine: $('#resultLine'),
    resultMission: $('#resultMission'), resultMissionText: $('#resultMissionText'),
    toast: $('#toast'), footerYear: $('#footerYear')
  };

  /* ------------------------------------------------------------------------
     Tiện ích chung
     ------------------------------------------------------------------------ */
  function esc(value) {
    return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function randomInt(max) { return Math.floor(Math.random() * max); }
  function pick(list) { return list[randomInt(list.length)]; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function pad2(num) { return String(num).padStart(2, '0'); }
  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  function sample(list, count) { return shuffle(list).slice(0, count); }
  function initials(name) {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    const first = Array.from(parts[0])[0] || '?';
    if (parts.length === 1) return (Array.from(parts[0]).slice(0, 2).join('') || '?').toUpperCase();
    const last = Array.from(parts[parts.length - 1])[0] || '';
    return (first + last).toUpperCase();
  }
  function avatarColor(name) {
    let hash = 0;
    for (const ch of String(name)) hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
    return AVATAR_COLORS[hash % AVATAR_COLORS.length];
  }
  function formatHistoryTime(ts) {
    const d = new Date(ts);
    const now = new Date();
    const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    if (d.toDateString() === now.toDateString()) return 'Hôm nay, ' + time;
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) + ', ' + time;
  }

  /* ------------------------------------------------------------------------
     Trạng thái & lưu trữ
     ------------------------------------------------------------------------ */
  let state = {
    roster: DEFAULT_ROSTER.slice(),
    history: [],
    roundCalled: [],
    fair: true,
    sound: true,
    voice: true
  };

  function loadState() {
    const fallback = { roster: DEFAULT_ROSTER.slice(), history: [], roundCalled: [], fair: true, sound: true, voice: true };
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return fallback;
      let roster = Array.isArray(saved.roster) ? sanitizeNames(saved.roster) : [];
      if (!roster.length) roster = DEFAULT_ROSTER.slice();
      roster = roster.slice(0, MAX_ROSTER);
      const history = Array.isArray(saved.history)
        ? saved.history.filter(item => item && typeof item.name === 'string' && GAME_META[item.game])
            .slice(0, MAX_HISTORY)
            .map(item => ({ id: String(item.id || uid()), name: item.name, game: item.game, ts: Number(item.ts) || Date.now() }))
        : [];
      const roundCalled = Array.isArray(saved.roundCalled) ? saved.roundCalled.filter(n => roster.includes(n)) : [];
      return {
        roster,
        history,
        roundCalled: Array.from(new Set(roundCalled)),
        fair: saved.fair !== false,
        sound: saved.sound !== false,
        voice: saved.voice !== false
      };
    } catch (err) {
      return fallback;
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        roster: state.roster, history: state.history, roundCalled: state.roundCalled,
        fair: state.fair, sound: state.sound, voice: state.voice
      }));
    } catch (err) { /* Bộ nhớ trình duyệt bị chặn: vẫn chơi được trong phiên hiện tại. */ }
  }

  function sanitizeNames(list) {
    const out = [];
    const seen = new Set();
    for (const item of list) {
      const name = String(item == null ? '' : item).replace(/\s+/g, ' ').trim();
      if (!name) continue;
      const key = name.toLocaleLowerCase('vi');
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(name);
    }
    return out;
  }

  function parseRosterText(text) {
    const rawLines = String(text || '').split(/\r?\n/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const names = sanitizeNames(rawLines);
    return { names, rawCount: rawLines.length, duplicates: rawLines.length - names.length };
  }

  /* ------------------------------------------------------------------------
     Đọc danh sách từ ảnh (OCR chạy hoàn toàn trong trình duyệt)
     ------------------------------------------------------------------------ */
  const OCR_PATHS = {
    lib: 'assets/js/tesseract.min.js',
    worker: 'assets/js/ocr/worker.min.js',
    coreDir: 'assets/js/ocr/',
    langDir: 'assets/ocr/lang/'
  };
  const OCR_MAX_FILE = 20 * 1024 * 1024;
  let ocrLibPromise = null;
  let ocrWorker = null;
  let ocrBusy = false;
  let ocrLastFile = null;
  let ocrPreviewUrl = '';

  function absUrl(path) { return new URL(path, document.baseURI).href; }

  function stripDiacritics(text) {
    return String(text || '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D');
  }

  function ocrNormalize(raw) {
    return String(raw == null ? '' : raw).normalize('NFC')
      .replace(/[\u2018\u2019\u201B\u2032]/g, "'")
      .replace(/[\u201C\u201D\u2033]/g, '"')
      .replace(/\u00A0/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  function ocrLibLoaded() { return !!(window.Tesseract && typeof window.Tesseract.createWorker === 'function'); }

  function loadOcrLib() {
    if (ocrLibLoaded()) return Promise.resolve(window.Tesseract);
    if (!ocrLibPromise) {
      ocrLibPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = absUrl(OCR_PATHS.lib);
        script.async = true;
        script.onload = () => ocrLibLoaded() ? resolve(window.Tesseract) : reject(new Error('Không khởi tạo được bộ đọc ảnh'));
        script.onerror = () => reject(new Error('Không tải được bộ đọc ảnh'));
        document.head.appendChild(script);
      }).catch(err => { ocrLibPromise = null; throw err; });
    }
    return ocrLibPromise;
  }

  function ocrLogger(message) {
    if (!message || !ocrBusy) return;
    const status = String(message.status || '');
    const progress = Number(message.progress);
    const p = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
    if (status === 'loading tesseract core') { ocrSetProgress(0.03 + p * 0.12); ocrSetStatus('Đang tải bộ đọc ảnh…', 'busy'); }
    else if (status === 'initializing tesseract') { ocrSetProgress(0.16); ocrSetStatus('Đang khởi động bộ đọc ảnh…', 'busy'); }
    else if (status === 'loading language traineddata') { ocrSetProgress(0.18 + p * 0.22); ocrSetStatus('Đang tải gói tiếng Việt…', 'busy'); }
    else if (status === 'initializing api') { ocrSetProgress(0.42 + p * 0.06); ocrSetStatus('Đang chuẩn bị đọc ảnh…', 'busy'); }
    else if (status === 'recognizing text') { ocrSetProgress(0.48 + p * 0.5); ocrSetStatus('Đang đọc ảnh… ' + Math.round(p * 100) + '%', 'busy'); }
  }

  function ocrSetProgress(ratio) {
    const pct = Math.round(Math.max(0, Math.min(1, ratio)) * 100);
    if (els.ocrProgressFill) els.ocrProgressFill.style.width = pct + '%';
  }

  function ocrSetStatus(text, state) {
    if (!els.ocrProgress || !els.ocrStatus) return;
    els.ocrProgress.hidden = false;
    els.ocrProgress.classList.toggle('is-busy', state === 'busy');
    els.ocrProgress.classList.toggle('is-done', state === 'done');
    els.ocrProgress.classList.toggle('is-error', state === 'error');
    els.ocrStatus.classList.toggle('is-error', state === 'error');
    els.ocrStatus.classList.toggle('is-done', state === 'done');
    els.ocrStatus.textContent = text;
  }

  function ocrCleanName(raw) {
    let s = ocrNormalize(raw);
    if (!s) return '';
    s = s.replace(/^[\s|¦_~•·*#,;:\-–—=+.()[\]{}<>"“”]+/, '')
      .replace(/[\s|¦_~•·*#,;:\-–—=+.()[\]{}<>"“”]+$/, '');
    s = s.replace(/^(?:STT|TT|Số|So)?\s*\d{1,3}\s*[.):\-–—/]\s*/i, '');
    s = s.replace(/[^\p{L}\p{N}\s'.-]/gu, ' ');
    s = s.replace(/\s+/g, ' ').trim();
    s = s.replace(/^(?:[-–—.]\s*)+/, '').replace(/(?:\s*[-–—.])+$/, '').trim();
    s = s.replace(/\s*'\s*/g, "'");
    if (!s) return '';
    const letters = (s.match(/\p{L}/gu) || []).length;
    const digits = (s.match(/\p{N}/gu) || []).length;
    if (letters < 2 || digits > letters * 0.5 + 1 || s.length > 48) return '';
    const words = s.split(/\s+/).filter(Boolean);
    if (words.length > 7) return '';
    const lower = s.toLocaleLowerCase('vi');
    // tiêu đề, nhãn bảng, chữ rác thường gặp trên sơ đồ chỗ ngồi / ảnh chụp danh sách
    if (/(^|\s)(sơ đồ|chỗ ngồi|so do|cho ngoi|danh sách|danh sach|họ và tên|ho va ten|họ tên|ho ten|học sinh|hoc sinh|lớp|lop|trường|truong|giáo viên|giao vien|gvcn|ghi chú|ghi chu|năm học|nam hoc|học kỳ|hoc ky|phòng|phong|stt|tt|tkb)(\s|$)/.test(lower)) return '';
    if (/(^|\s)(bàn|to|tổ|nhóm|dãy|ghế)\s*\d/.test(lower) || /^\d/.test(lower)) return '';
    if (words.length <= 2 && /(^|\s)(bàn|tổ|nhóm|dãy|ghế|bảng)(\s|$)/.test(lower)) return '';
    if (words.length === 1 && /^(gv|hs|cn|tkb|stt|tt)$/i.test(stripDiacritics(lower))) return '';
    // viết hoa chữ đầu mỗi từ cho đúng dạng tên riêng
    s = s.replace(/(^|[\s'.-])(\p{Ll})/gu, (m, pre, ch) => pre + ch.toLocaleUpperCase('vi'));
    return s;
  }

  function ocrChunks(data) {
    const chunks = [];
    const blocks = data && Array.isArray(data.blocks) ? data.blocks : [];
    blocks.forEach(block => {
      (block.paragraphs || []).forEach(par => {
        (par.lines || []).forEach(line => {
          const words = (line.words || []).map(w => ({
            text: ocrNormalize(w.text),
            bbox: w.bbox || {},
            conf: Number(w.confidence) || 0
          })).filter(w => w.text && w.bbox && isFinite(w.bbox.x0) && isFinite(w.bbox.y1) && /[\p{L}\p{N}]/u.test(w.text));
          if (!words.length) return;
          words.sort((a, b) => a.bbox.x0 - b.bbox.x0);
          const heights = words.map(w => Math.max(1, (w.bbox.y1 || 0) - (w.bbox.y0 || 0))).sort((a, b) => a - b);
          const h = heights[Math.floor(heights.length / 2)] || 24;
          let cur = [];
          let prevX1 = null;
          const flush = () => {
            if (!cur.length) return;
            const text = cur.map(w => w.text).join(' ').replace(/\s+/g, ' ').trim();
            if (text) {
              chunks.push({
                text,
                x0: Math.min.apply(null, cur.map(w => w.bbox.x0)),
                x1: Math.max.apply(null, cur.map(w => w.bbox.x1)),
                y0: Math.min.apply(null, cur.map(w => w.bbox.y0)),
                y1: Math.max.apply(null, cur.map(w => w.bbox.y1)),
                h
              });
            }
            cur = [];
            prevX1 = null;
          };
          words.forEach(w => {
            if (prevX1 !== null && (w.bbox.x0 - prevX1) > Math.max(h * 1.0, 12)) flush();
            cur.push(w);
            prevX1 = prevX1 === null ? w.bbox.x1 : Math.max(prevX1, w.bbox.x1);
          });
          flush();
        });
      });
    });
    if (chunks.length) return chunks;
    // Dự phòng: không có toạ độ từ (blocks) thì tách theo dòng và dấu "|" của bảng
    String((data && data.text) || '').split(/\r?\n/).forEach(line => {
      line.split('|').forEach(part => {
        const text = ocrNormalize(part);
        if (text) chunks.push({ text, x0: 0, x1: 0, y0: chunks.length * 100, y1: chunks.length * 100, h: 30 });
      });
    });
    return chunks;
  }

  function ocrExtractNames(data) {
    const chunks = ocrChunks(data);
    if (!chunks.length) return { names: [], skipped: 0, overflow: 0 };
    // gom các mẩu chữ theo hàng ngang, đọc từ trên xuống và trái sang phải
    const sorted = chunks.slice().sort((a, b) => ((a.y0 + a.y1) / 2) - ((b.y0 + b.y1) / 2));
    const rows = [];
    sorted.forEach(c => {
      const yc = (c.y0 + c.y1) / 2;
      const tol = Math.max(10, (c.h || 24) * 0.7);
      const row = rows.find(r => Math.abs(r.yc - yc) <= tol);
      if (row) { row.items.push(c); row.yc = (row.yc * (row.items.length - 1) + yc) / row.items.length; }
      else rows.push({ yc, items: [c] });
    });
    rows.sort((a, b) => a.yc - b.yc);
    const names = [];
    const seen = new Set();
    let skipped = 0;
    let overflow = 0;
    rows.forEach(row => {
      row.items.sort((a, b) => a.x0 - b.x0).forEach(c => {
        const name = ocrCleanName(c.text);
        if (!name) { skipped++; return; }
        const key = name.toLocaleLowerCase('vi');
        if (seen.has(key)) return;
        seen.add(key);
        if (names.length >= MAX_ROSTER) { overflow++; return; }
        names.push(name);
      });
    });
    return { names, skipped, overflow };
  }

  function ocrSetBusy(busy) {
    ocrBusy = busy;
    if (els.ocrPickBtn) els.ocrPickBtn.disabled = busy;
    if (els.ocrRunBtn) els.ocrRunBtn.disabled = busy;
    if (els.ocrBox) els.ocrBox.classList.toggle('is-busy', busy);
  }

  function ocrResetUi() {
    if (ocrBusy) return;
    if (ocrPreviewUrl) { URL.revokeObjectURL(ocrPreviewUrl); ocrPreviewUrl = ''; }
    ocrLastFile = null;
    if (els.ocrPreview) { els.ocrPreview.hidden = true; els.ocrPreviewImg.removeAttribute('src'); els.ocrPreviewName.textContent = ''; }
    if (els.ocrRunBtn) els.ocrRunBtn.hidden = true;
    if (els.ocrProgress) {
      els.ocrProgress.hidden = true;
      els.ocrProgress.classList.remove('is-busy', 'is-done', 'is-error');
    }
    if (els.ocrStatus) { els.ocrStatus.textContent = ''; els.ocrStatus.classList.remove('is-error', 'is-done'); }
    if (els.ocrProgressFill) els.ocrProgressFill.style.width = '0%';
  }

  function showOcrPreview(file) {
    if (ocrPreviewUrl) URL.revokeObjectURL(ocrPreviewUrl);
    ocrPreviewUrl = URL.createObjectURL(file);
    els.ocrPreview.hidden = false;
    els.ocrPreviewImg.src = ocrPreviewUrl;
    els.ocrPreviewName.textContent = file.name ? file.name : 'Ảnh dán từ bộ nhớ tạm';
    els.ocrRunBtn.hidden = false;
  }

  function ocrImageToCanvas(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const w0 = img.naturalWidth || img.width || 0;
          const h0 = img.naturalHeight || img.height || 0;
          if (!w0 || !h0) throw new Error('Ảnh rỗng');
          const longSide = Math.max(w0, h0);
          const scale = longSide < 900 ? Math.min(2.5, 1400 / longSide) : Math.min(1, 2200 / longSide);
          const w = Math.max(1, Math.round(w0 * scale));
          const h = Math.max(1, Math.round(h0 * scale));
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          const g = cv.getContext('2d');
          g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
          g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
          g.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          resolve(cv);
        } catch (err) { URL.revokeObjectURL(url); reject(err); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Không mở được ảnh')); };
      img.src = url;
    });
  }

  async function runOcr() {
    const file = ocrLastFile;
    if (!file || ocrBusy) return;
    ocrSetBusy(true);
    ocrSetStatus('Đang chuẩn bị ảnh…', 'busy');
    ocrSetProgress(0.02);
    try {
      const canvas = await ocrImageToCanvas(file);
      ocrSetProgress(0.03);
      const TesseractLib = await loadOcrLib();
      if (!ocrWorker) {
        ocrWorker = await TesseractLib.createWorker('vie', 1, {
          workerPath: absUrl(OCR_PATHS.worker),
          corePath: absUrl(OCR_PATHS.coreDir),
          langPath: absUrl(OCR_PATHS.langDir),
          logger: ocrLogger,
          errorHandler: err => { console.warn('LB OCR worker:', err); }
        });
      }
      ocrLogger({ status: 'recognizing text', progress: 0 });
      const result = await ocrWorker.recognize(canvas, {}, { text: true, blocks: true });
      const data = result && result.data ? result.data : result;
      const parsed = ocrExtractNames(data);
      if (!parsed.names.length) {
        ocrSetProgress(1);
        ocrSetStatus('Chưa đọc được tên nào từ ảnh này. Thử ảnh rõ hơn, chụp thẳng sơ đồ chỗ ngồi — hoặc tự nhập danh sách bên dưới nhé.', 'error');
        return;
      }
      els.rosterInput.value = parsed.names.join('\n');
      updateRosterCounter();
      ocrSetProgress(1);
      let status = 'Đã nhận diện ' + parsed.names.length + ' tên';
      if (parsed.skipped) status += ' (bỏ qua ' + parsed.skipped + ' dòng không phải tên)';
      if (parsed.overflow) status += ' · còn ' + parsed.overflow + ' tên vượt quá ' + MAX_ROSTER + ' bạn nên bị bỏ';
      status += '. Kiểm tra/sửa lại trong ô bên dưới rồi bấm “Lưu danh sách” nhé!';
      ocrSetStatus(status, 'done');
      showToast('📷 Đã đọc ' + parsed.names.length + ' tên từ ảnh — kiểm tra rồi bấm “Lưu danh sách” nha!', { duration: 3600 });
      sfx('pop');
    } catch (err) {
      console.warn('LB OCR failed:', err);
      if (ocrWorker) {
        try { await ocrWorker.terminate(); } catch (e) { /* bỏ qua */ }
        ocrWorker = null;
      }
      ocrSetProgress(1);
      ocrSetStatus(location.protocol === 'file:'
        ? 'Không đọc được ảnh khi mở trực tiếp từ tệp. Hãy dùng bản trên web, hoặc tự nhập danh sách bên dưới nhé!'
        : 'Không đọc được ảnh lúc này. Bạn vẫn có thể tự nhập danh sách bên dưới nhé — hoặc thử lại với ảnh rõ hơn.', 'error');
    } finally {
      ocrSetBusy(false);
    }
  }

  function handleOcrFile(file) {
    if (!file) return;
    if (ocrBusy) { showToast('Đang đọc ảnh trước… chờ xíu nha!'); return; }
    const looksImage = /^image\//i.test(file.type || '') || /\.(png|jpe?g|webp|bmp|gif|heic|heif)$/i.test(file.name || '');
    if (!looksImage) {
      ocrSetProgress(0);
      ocrSetStatus('Tệp này không phải ảnh. Hãy chọn ảnh PNG/JPG/WebP của sơ đồ chỗ ngồi nhé!', 'error');
      return;
    }
    if (file.size > OCR_MAX_FILE) {
      ocrSetProgress(0);
      ocrSetStatus('Ảnh hơi lớn (' + (file.size / 1048576).toFixed(1) + ' MB). Chọn ảnh dưới 20 MB thôi nha!', 'error');
      return;
    }
    ocrLastFile = file;
    showOcrPreview(file);
    runOcr();
  }

  function handleOcrPaste(event) {
    if (activeDrawer !== 'roster') return;
    const cd = event.clipboardData;
    if (!cd) return;
    let file = null;
    const items = cd.items ? Array.from(cd.items) : [];
    for (const item of items) {
      if (item.kind === 'file' && /^image\//i.test(item.type || '')) { file = item.getAsFile(); if (file) break; }
    }
    if (!file && cd.files && cd.files.length) {
      for (const f of Array.from(cd.files)) { if (/^image\//i.test(f.type || '')) { file = f; break; } }
    }
    if (!file) return;
    event.preventDefault();
    handleOcrFile(file);
  }

  function remainingNames() {
    return state.roster.filter(name => !state.roundCalled.includes(name));
  }
  function remainingCount() { return remainingNames().length; }

  /* ------------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------------ */
  let toastTimer = 0;
  function showToast(message, options) {
    const opts = options || {};
    const duration = opts.duration || 2800;
    els.toast.textContent = message;
    els.toast.classList.add('is-show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove('is-show'), duration);
  }

  /* ------------------------------------------------------------------------
     Âm thanh tổng hợp bằng Web Audio API (không cần tệp âm thanh)
     ------------------------------------------------------------------------ */
  const Sound = (function () {
    let ctx = null;

    function getCtx() {
      if (!state.sound) return null;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!ctx) ctx = new AC();
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        return ctx;
      } catch (err) { return null; }
    }

    function tone(freq, start, dur, type, vol, endFreq, rtl) {
      const c = getCtx();
      if (!c) return;
      try {
        const t0 = c.currentTime + Math.max(0, start || 0);
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
        if (rtl) gain.gain.setValueAtTime(Math.max(0.0001, vol * 0.0001), t0);
        else gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), t0 + (rtl ? dur * 0.35 : 0.012));
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.04);
      } catch (err) { /* bỏ qua lỗi âm thanh */ }
    }

    function noise(start, dur, vol, fromFreq, toFreq) {
      const c = getCtx();
      if (!c) return;
      try {
        const t0 = c.currentTime + Math.max(0, start || 0);
        const len = Math.max(1, Math.floor(c.sampleRate * dur));
        const buffer = c.createBuffer(1, len, c.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
        const src = c.createBufferSource();
        src.buffer = buffer;
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(fromFreq || 1500, t0);
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq || 100), t0 + dur);
        const gain = c.createGain();
        gain.gain.setValueAtTime(vol, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(filter); filter.connect(gain); gain.connect(c.destination);
        src.start(t0); src.stop(t0 + dur + 0.02);
      } catch (err) { /* bỏ qua */ }
    }

    function play(name) {
      if (!state.sound) return;
      if (!getCtx()) return;
      switch (name) {
        case 'click':
          tone(420, 0, 0.06, 'triangle', 0.055, 630); break;
        case 'pop':
          tone(330, 0, 0.09, 'sine', 0.065, 560); break;
        case 'tick':
          tone(860, 0, 0.028, 'triangle', 0.032, 720); break;
        case 'spin':
          tone(170, 0, 0.55, 'sawtooth', 0.025, 520);
          tone(300, 0.04, 0.4, 'triangle', 0.04, 900); break;
        case 'fuse':
          tone(140, 0, 0.45, 'sawtooth', 0.03, 360);
          noise(0, 0.25, 0.035, 2600, 500); break;
        case 'win':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            tone(f, i * 0.085, 0.26, 'triangle', 0.065);
            tone(f / 2, i * 0.085, 0.24, 'sine', 0.035);
          });
          tone(1318.5, 0.36, 0.36, 'triangle', 0.05); break;
        case 'reveal':
          tone(660, 0, 0.12, 'triangle', 0.065);
          tone(990, 0.09, 0.2, 'triangle', 0.065); break;
        case 'lock':
          tone(392, 0, 0.07, 'triangle', 0.06);
          tone(523.25, 0.06, 0.12, 'triangle', 0.06); break;
        case 'duelDone':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.08, 0.24, 'triangle', 0.065));
          tone(130.81, 0, 0.3, 'sawtooth', 0.035); break;
        case 'door':
          tone(170, 0, 0.22, 'sawtooth', 0.04, 290);
          noise(0, 0.14, 0.04, 600, 180);
          tone(520, 0.16, 0.08, 'triangle', 0.045, 680); break;
        case 'boom':
          noise(0, 1.05, 0.55, 1900, 70);
          noise(0.03, 0.35, 0.26, 5200, 450);
          tone(120, 0, 0.75, 'sine', 0.42, 32);
          tone(64, 0.04, 0.55, 'triangle', 0.25, 28); break;
        case 'error':
          tone(210, 0, 0.13, 'square', 0.035, 150);
          tone(160, 0.11, 0.18, 'square', 0.032, 110); break;
        default: break;
      }
    }

    return { play, unlock: getCtx };
  })();
  function sfx(name) { Sound.play(name); }

  let voicesCache = [];
  function refreshVoices() {
    try { voicesCache = window.speechSynthesis ? window.speechSynthesis.getVoices() : []; } catch (err) { voicesCache = []; }
  }
  if ('speechSynthesis' in window) {
    refreshVoices();
    try { window.speechSynthesis.addEventListener('voiceschanged', refreshVoices); } catch (err) { /* Safari cũ */ }
  }
  function stopSpeech() {
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (err) { /* bỏ qua */ }
  }
  function speakCall(name) {
    if (!state.sound || !state.voice) return;
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') return;
    try {
      stopSpeech();
      if (!voicesCache.length) refreshVoices();
      const utter = new window.SpeechSynthesisUtterance('Mời bạn ' + name + ' lên bảng!');
      utter.lang = 'vi-VN';
      utter.rate = 0.92;
      utter.pitch = 1;
      const viVoice = voicesCache.find(v => (v.lang || '').toLowerCase().indexOf('vi') === 0);
      if (viVoice) utter.voice = viVoice;
      window.speechSynthesis.speak(utter);
    } catch (err) { /* Trình duyệt không hỗ trợ đọc tiếng Việt. */ }
  }

  /* ------------------------------------------------------------------------
     Hiệu ứng pháo giấy (canvas)
     ------------------------------------------------------------------------ */
  const Fx = (function () {
    const canvas = $('#fxCanvas');
    const ctx = canvas.getContext('2d');
    let dpr = 1, width = 0, height = 0, parts = [], raf = 0, last = 0;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function addBurst(x, y, opts) {
      const o = opts || {};
      const count = o.count || 60, colors = o.colors || ['#FFD23F', '#FF8585', '#6FE0D3', '#B3A0FF'];
      const angle = (o.angle == null ? -90 : o.angle) * Math.PI / 180;
      const spread = (o.spread == null ? 120 : o.spread) * Math.PI / 180;
      const power = o.power || 16, gravity = o.gravity == null ? 0.45 : o.gravity;
      const minSize = (o.size && o.size[0]) || 6, maxSize = (o.size && o.size[1]) || 12;
      const minLife = (o.life && o.life[0]) || 55, maxLife = (o.life && o.life[1]) || 95;
      for (let i = 0; i < count; i++) {
        const a = angle + (Math.random() - 0.5) * spread;
        const speed = power * (0.32 + Math.random() * 0.78);
        const size = minSize + Math.random() * (maxSize - minSize);
        const life = minLife + Math.random() * (maxLife - minLife);
        parts.push({
          x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
          g: gravity, size, color: colors[randomInt(colors.length)],
          rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.38,
          life, maxLife: life, shape: Math.random() < 0.34 ? 'circle' : (Math.random() < 0.22 ? 'tape' : 'rect')
        });
      }
    }

    function step(now) {
      const dt = Math.min(Math.max((now - last) / 16.667, 0.25), 2.5);
      last = now;
      ctx.clearRect(0, 0, width, height);
      for (const p of parts) {
        p.life -= dt;
        p.vy += p.g * dt;
        p.vx *= 0.991;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        const alpha = Math.min(1, p.life / 20);
        if (p.life <= 0 || p.y > height + 60 || p.x < -80 || p.x > width + 80) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath(); ctx.arc(0, 0, p.size * 0.52, 0, Math.PI * 2); ctx.fill();
        } else if (p.shape === 'tape') {
          ctx.fillRect(-p.size * 0.35, -p.size * 1.15, p.size * 0.7, p.size * 2.3);
        } else {
          ctx.fillRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6);
        }
        ctx.restore();
      }
      parts = parts.filter(p => p.life > 0 && p.y < height + 60 && p.x > -80 && p.x < width + 80);
      if (parts.length) raf = window.requestAnimationFrame(step);
      else { raf = 0; ctx.clearRect(0, 0, width, height); }
    }

    function confetti(style, opts) {
      if (reduced) return;
      const options = opts || {};
      if (!width || !height) resize();
      const rainbow = ['#FFD23F', '#FF6B6B', '#2EC4B6', '#8B6BFF', '#FF9F1C', '#7FD1FF', '#FF9EC4', '#9BE290'];
      if (style === 'duel') {
        addBurst(width * 0.27, height * 0.8, { count: 55, colors: rainbow, angle: -64, spread: 72, power: 21, gravity: 0.48, size: [7, 13], life: [55, 95] });
        addBurst(width * 0.73, height * 0.8, { count: 55, colors: rainbow, angle: -116, spread: 72, power: 21, gravity: 0.48, size: [7, 13], life: [55, 95] });
        addBurst(width * 0.5, height * 0.34, { count: 42, colors: rainbow, angle: -90, spread: 160, power: 14, gravity: 0.4, size: [6, 11], life: [50, 85] });
      } else if (style === 'boom') {
        const colors = ['#FFD23F', '#FF9F1C', '#FF6B6B', '#FFE9A8', '#1E183F'];
        const c = options.center || { x: width * 0.35, y: height * 0.42 };
        addBurst(c.x, c.y, { count: 95, colors, angle: -90, spread: 360, power: 17, gravity: 0.55, size: [7, 14], life: [45, 85] });
        addBurst(width * 0.5, height * 0.84, { count: 45, colors: ['#FFD23F', '#FF9F1C', '#FF6B6B'], angle: -90, spread: 130, power: 15, gravity: 0.5, size: [6, 11], life: [45, 75] });
      } else {
        addBurst(width * 0.5, height * 0.36, { count: 85, colors: rainbow, angle: -90, spread: 150, power: 18, gravity: 0.45, size: [7, 13], life: [60, 105] });
        addBurst(width * 0.05, height * 0.72, { count: 45, colors: rainbow, angle: -62, spread: 55, power: 22, gravity: 0.46, size: [6, 12], life: [55, 95] });
        addBurst(width * 0.95, height * 0.72, { count: 45, colors: rainbow, angle: -118, spread: 55, power: 22, gravity: 0.46, size: [6, 12], life: [55, 95] });
      }
      if (!raf) {
        last = performance.now();
        raf = window.requestAnimationFrame(step);
      }
    }

    function stop() {
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0; parts = [];
      try { ctx.clearRect(0, 0, width, height); } catch (err) { /* bỏ qua */ }
    }

    window.addEventListener('resize', () => { resize(); });
    return { confetti, stop, resize };
  })();


  /* ------------------------------------------------------------------------
     Cập nhật giao diện trang chủ
     ------------------------------------------------------------------------ */
  function syncSettingsInputs() {
    els.fairToggleDrawer.checked = state.fair;
    els.soundToggleDrawer.checked = state.sound;
    els.voiceToggleDrawer.checked = state.voice;
    els.fairToggleHero.setAttribute('aria-checked', String(state.fair));
  }

  function updateSoundButton() {
    els.soundBtn.setAttribute('aria-pressed', String(state.sound));
    const label = state.sound ? 'Tắt âm thanh' : 'Bật âm thanh';
    els.soundBtn.setAttribute('aria-label', label);
    els.soundBtn.title = label;
  }

  function refreshHome() {
    const total = state.roster.length;
    const remaining = remainingCount();
    els.rosterCountTop.textContent = String(total);
    els.historyCountTop.textContent = String(state.history.length);
    els.statRoster.textContent = String(total);
    els.statCalled.textContent = String(state.history.length);
    els.statLeft.textContent = state.fair ? String(remaining) : '—';
    els.statLeftLabel.textContent = state.fair ? 'chưa được gọi' : 'đang tắt công bằng';
    els.statLeft.parentElement.title = state.fair ? 'Số bạn chưa được gọi trong vòng hiện tại' : 'Bật Công bằng để đếm số bạn chưa được gọi';
    syncSettingsInputs();
    updateSoundButton();
    if (scenes.hero) scenes.hero.setPool(state.roster.slice(0, 8));
  }

  function updateRoundSummary() {
    const total = state.roster.length;
    const calledInRound = state.roster.filter(name => state.roundCalled.includes(name)).length;
    if (!total) {
      els.roundSummary.textContent = 'Chưa có ai trong danh sách.';
    } else if (state.fair) {
      els.roundSummary.textContent = 'Đã gọi ' + calledInRound + '/' + total + ' bạn trong vòng này · còn ' + (total - calledInRound) + ' bạn.';
    } else {
      els.roundSummary.textContent = 'Chế độ công bằng đang tắt — vòng này không giới hạn lượt gọi.';
    }
  }

  function refreshAll() {
    refreshHome();
    updateRoundSummary();
    if (activeDrawer === 'roster') {
      updateRosterCounter();
      syncSettingsInputs();
    }
    if (activeDrawer === 'history') renderHistory();
    if (currentGame) updateGameHeader();
  }

  function syncPageInert() {
    const inert = Boolean(activeDrawer) || Boolean(currentGame);
    [els.main, els.topbar, els.footer].forEach(el => { if (el) el.inert = inert; });
  }

  /* ------------------------------------------------------------------------
     Danh sách lớp
     ------------------------------------------------------------------------ */
  function updateRosterCounter() {
    const parsed = parseRosterText(els.rosterInput.value);
    let text = parsed.names.length + ' tên';
    if (parsed.duplicates > 0) text += ' · ' + parsed.duplicates + ' trùng';
    if (parsed.names.length > MAX_ROSTER) text += ' · vượt ' + (parsed.names.length - MAX_ROSTER);
    els.rosterLineCount.textContent = text;
    els.rosterLineCount.classList.toggle('is-over', parsed.names.length > MAX_ROSTER);
  }

  function saveRosterFromText() {
    const parsed = parseRosterText(els.rosterInput.value);
    if (parsed.names.length === 0) {
      showToast('Cần ít nhất một cái tên mới gọi được chứ! Nhập một tên rồi lưu nhé.');
      sfx('error');
      els.rosterInput.focus();
      return;
    }
    if (parsed.names.length > MAX_ROSTER) {
      showToast('Tối đa ' + MAX_ROSTER + ' tên thôi nha — lớp đông quá vòng quay sẽ chóng mặt mất!');
      sfx('error');
      return;
    }
    state.roster = parsed.names;
    state.roundCalled = state.roundCalled.filter(name => state.roster.includes(name));
    saveState();
    els.rosterInput.value = state.roster.join('\n');
    updateRosterCounter();
    refreshAll();
    sfx('reveal');
    let message = 'Đã lưu ' + parsed.names.length + ' chiến binh!';
    if (parsed.duplicates > 0) message += ' (Đã bỏ ' + parsed.duplicates + ' tên trùng.)';
    showToast(message + ' Sẵn sàng gọi tên!');
  }

  function restoreSampleRoster() {
    state.roster = DEFAULT_ROSTER.slice();
    state.roundCalled = [];
    saveState();
    els.rosterInput.value = state.roster.join('\n');
    updateRosterCounter();
    refreshAll();
    sfx('pop');
    showToast('Đã khôi phục danh sách mẫu ' + DEFAULT_ROSTER.length + ' bạn. Đổi tên thoải mái nhé!');
  }

  function setFair(value) {
    const next = Boolean(value);
    if (state.fair === next) return;
    state.fair = next;
    state.roundCalled = [];
    saveState();
    refreshAll();
    sfx('click');
    showToast(state.fair
      ? 'Đã bật Công bằng: mỗi bạn tối đa 1 lần trong một vòng.'
      : 'Đã tắt Công bằng: có thể “tái xuất” bất cứ lúc nào. Chúc may mắn!');
  }

  function setSound(value) {
    state.sound = Boolean(value);
    if (!state.sound) stopSpeech();
    saveState();
    syncSettingsInputs();
    updateSoundButton();
    if (state.sound) sfx('reveal');
    showToast(state.sound ? 'Đã bật âm thanh. Âm thanh đã sẵn sàng phục vụ!' : 'Đã tắt âm thanh. Cả lớp im lặng… đến đáng sợ.');
  }

  function setVoice(value) {
    state.voice = Boolean(value);
    if (!state.voice) stopSpeech();
    saveState();
    syncSettingsInputs();
    sfx('click');
    showToast(state.voice
      ? 'Đã bật đọc tên. Chuẩn bị nghe “Mời bạn… lên bảng!” nhé.'
      : 'Đã tắt đọc tên. Mời bạn tự đọc tên mình trong tâm nhé!');
  }

  function resetRound() {
    state.roundCalled = [];
    saveState();
    refreshAll();
    sfx('reveal');
    showToast('Đã mở vòng mới! Cả lớp lại về vạch xuất phát.');
  }

  /* ------------------------------------------------------------------------
     Drawer
     ------------------------------------------------------------------------ */
  let activeDrawer = null;
  let lastFocusBeforeDrawer = null;
  let clearArmTimer = 0;
  let clearArmed = false;

  function resetClearButton() {
    clearArmed = false;
    window.clearTimeout(clearArmTimer);
    els.clearHistoryBtn.textContent = 'Xóa sổ đầu bài';
    els.clearHistoryBtn.classList.remove('is-armed');
  }

  function openDrawer(name) {
    const target = name === 'roster' ? els.rosterDrawer : els.historyDrawer;
    if (activeDrawer === name) return;
    if (activeDrawer) closeDrawer({ restoreFocus: false, silent: true });
    lastFocusBeforeDrawer = document.activeElement;
    activeDrawer = name;

    if (name === 'roster') {
      ocrResetUi();
      els.rosterInput.value = state.roster.join('\n');
      updateRosterCounter();
      syncSettingsInputs();
      updateRoundSummary();
    } else {
      resetClearButton();
      renderHistory();
    }

    target.inert = false;
    target.setAttribute('aria-hidden', 'false');
    els.drawerBackdrop.hidden = false;
    void els.drawerBackdrop.offsetWidth;
    els.drawerBackdrop.classList.add('is-show');
    target.classList.add('is-open');
    document.body.classList.add('drawer-open');
    syncPageInert();
    sfx('pop');

    window.setTimeout(() => {
      if (activeDrawer !== name) return;
      if (name === 'roster') {
        els.rosterInput.focus({ preventScroll: true });
        els.rosterInput.scrollTop = 0;
      } else {
        const closeBtn = $('[data-close-drawer]', target);
        if (closeBtn) closeBtn.focus({ preventScroll: true });
      }
    }, 80);
  }

  function closeDrawer(options) {
    const opts = options || {};
    if (!activeDrawer) return;
    const name = activeDrawer;
    const target = name === 'roster' ? els.rosterDrawer : els.historyDrawer;
    activeDrawer = null;
    resetClearButton();

    target.classList.remove('is-open');
    target.setAttribute('aria-hidden', 'true');
    target.inert = true;
    els.drawerBackdrop.classList.remove('is-show');
    document.body.classList.remove('drawer-open');
    syncPageInert();

    window.setTimeout(() => {
      if (!activeDrawer) els.drawerBackdrop.hidden = true;
    }, 280);

    if (opts.restoreFocus !== false && lastFocusBeforeDrawer && document.contains(lastFocusBeforeDrawer)) {
      lastFocusBeforeDrawer.focus({ preventScroll: true });
    }
    if (!opts.silent) sfx('click');
  }

  /* ------------------------------------------------------------------------
     Sổ đầu bài
     ------------------------------------------------------------------------ */
  function renderHistory() {
    const total = state.history.length;
    const uniqueCount = new Set(state.history.map(entry => entry.name)).size;
    els.historySummary.textContent = total
      ? 'Tổng ' + total + ' lượt gọi · ' + uniqueCount + ' bạn đã từng “ra ánh sáng”.'
      : 'Chưa có lượt gọi nào.';

    if (!total) {
      els.historyList.innerHTML = '<div class="history-empty"><b aria-hidden="true">📭</b>Chưa có ai lên bảng.<br>Bảng đang thấy hơi trống trải…</div>';
      resetClearButton();
      return;
    }

    const counts = new Map();
    const oldestFirst = state.history.slice().reverse();
    const rows = oldestFirst.map(entry => {
      const ordinal = (counts.get(entry.name) || 0) + 1;
      counts.set(entry.name, ordinal);
      return { entry, ordinal };
    }).reverse();

    els.historyList.innerHTML = rows.map(row => {
      const entry = row.entry;
      const meta = GAME_META[entry.game] || GAME_META.wheel;
      const times = row.ordinal === 1 ? 'Lần đầu lên bảng' : 'Lần thứ ' + row.ordinal + ' lên bảng';
      return '<div class="history-item">' +
        '<span class="history-item__avatar" style="--av-color:' + avatarColor(entry.name) + '" aria-hidden="true">' + esc(initials(entry.name)) + '</span>' +
        '<div class="history-item__main">' +
          '<div class="history-item__name">' + esc(entry.name) + '</div>' +
          '<div class="history-item__meta">' + meta.icon + ' ' + esc(meta.short) + ' · ' + esc(formatHistoryTime(entry.ts)) + '</div>' +
        '</div>' +
        '<span class="history-item__rank" title="' + esc(times) + '">' + (row.ordinal === 1 ? 'Lần 1' : 'Lần ' + row.ordinal) + '</span>' +
      '</div>';
    }).join('');
    resetClearButton();
  }

  function handleClearHistory() {
    if (!state.history.length) return;
    if (!clearArmed) {
      clearArmed = true;
      els.clearHistoryBtn.textContent = 'Bấm lần nữa để xóa hết!';
      els.clearHistoryBtn.classList.add('is-armed');
      sfx('click');
      clearArmTimer = window.setTimeout(resetClearButton, 3200);
      return;
    }
    resetClearButton();
    state.history = [];
    state.roundCalled = [];
    saveState();
    refreshAll();
    sfx('pop');
    showToast('Đã xóa sổ đầu bài. Cả lớp lại trong sạch như chưa từng có gì!');
  }

  /* ------------------------------------------------------------------------
     Chọn tên công bằng
     ------------------------------------------------------------------------ */
  function eligiblePool(required, options) {
    const opts = options || {};
    const need = required || 1;
    const roster = state.roster;
    if (!roster.length) return [];
    if (!state.fair) return shuffle(roster);
    let pool = roster.filter(name => !state.roundCalled.includes(name));
    if (pool.length < need) {
      state.roundCalled = [];
      saveState();
      pool = roster.slice();
      if (opts.announce !== false) {
        showToast('Cả lớp đã được gọi hết một vòng — tự động mở vòng mới nhé!');
      }
    }
    return shuffle(pool);
  }


  /* ------------------------------------------------------------------------
     Quản lý màn chơi & kết quả
     ------------------------------------------------------------------------ */
  let currentGame = null;
  let lastFocusedBeforeGame = null;
  let resultOpen = false;
  let resultAgainHandler = null;
  let resultCloseHandler = null;
  const timers = { open: 0, result: 0, door: 0 };

  function clearTimers() {
    window.clearTimeout(timers.open);
    window.clearTimeout(timers.result);
    window.clearTimeout(timers.door);
    timers.open = 0; timers.result = 0; timers.door = 0;
  }

  function primaryButtonFor(game) {
    if (game === 'wheel') return els.wheelSpinBtn;
    if (game === 'bomb') return els.bombStartBtn;
    if (game === 'duel') return els.duelDrawBtn;
    if (game === 'doors') {
      const next = els.doorsBoard.querySelector('.door-card:not(.is-open):not(:disabled)');
      return next || els.doorsShuffleBtn;
    }
    return null;
  }

  function updateGameHeader() {
    if (!currentGame) return;
    const total = state.roster.length;
    const remaining = remainingCount();
    let info;
    if (currentGame === 'duel') {
      if (state.fair) info = remaining >= 2 ? remaining + ' bạn chưa lên bảng' : 'Sắp mở vòng mới';
      else info = total + ' bạn tham gia';
    } else if (state.fair) {
      info = remaining > 0 ? 'Còn ' + remaining + '/' + total + ' bạn chưa gọi' : 'Hết vòng — sắp mở vòng mới';
    } else {
      info = total + ' bạn tham gia';
    }
    els.gamePoolInfo.textContent = info;
    els.gameFairInfo.textContent = state.fair ? 'Công bằng: bật' : 'Công bằng: tắt';
  }

  function recordCall(name, game) {
    if (!state.roster.includes(name)) return null;
    if (state.fair && !state.roundCalled.includes(name)) state.roundCalled.push(name);
    const entry = { id: uid(), name: name, game: game, ts: Date.now() };
    state.history.unshift(entry);
    if (state.history.length > MAX_HISTORY) state.history.length = MAX_HISTORY;
    saveState();
    refreshHome();
    updateGameHeader();
    return entry;
  }

  function showResult(options) {
    const opts = options || {};
    els.resultCard.style.setProperty('--accent', opts.accent || '#FFD23F');
    els.resultKicker.textContent = opts.kicker || 'Kết quả';
    els.resultIcon.textContent = opts.icon || '🎉';
    els.resultName.textContent = opts.name || '';
    els.resultLine.textContent = opts.line || '';
    if (opts.mission) {
      els.resultMission.hidden = false;
      els.resultMissionText.textContent = opts.mission;
    } else {
      els.resultMission.hidden = true;
      els.resultMissionText.textContent = '';
    }
    els.resultAgainBtn.textContent = opts.againLabel || 'Chơi tiếp';
    resultAgainHandler = typeof opts.onAgain === 'function' ? opts.onAgain : null;
    resultCloseHandler = typeof opts.onClose === 'function' ? opts.onClose : null;

    els.gameStage.inert = true;
    els.gameTopbar.inert = true;
    els.resultModal.hidden = false;
    els.resultModal.setAttribute('aria-hidden', 'false');
    els.resultCard.style.animation = 'none';
    void els.resultCard.offsetWidth;
    els.resultCard.style.animation = '';
    resultOpen = true;
    els.resultAgainBtn.focus({ preventScroll: true });
    sfx('win');
    speakCall(opts.name);
  }

  function hideResult(options) {
    const opts = options || {};
    if (!resultOpen) return;
    resultOpen = false;
    els.resultModal.hidden = true;
    els.resultModal.setAttribute('aria-hidden', 'true');
    els.gameStage.inert = false;
    els.gameTopbar.inert = false;
    const closeFn = resultCloseHandler;
    resultAgainHandler = null;
    resultCloseHandler = null;
    stopSpeech();
    if (opts.runClose !== false && typeof closeFn === 'function') closeFn();
    if (opts.restoreFocus !== false && currentGame) {
      const primary = primaryButtonFor(currentGame);
      if (primary && !primary.disabled) primary.focus({ preventScroll: true });
    }
  }

  function handleResultAgain() {
    if (!resultOpen) return;
    const again = resultAgainHandler;
    sfx('click');
    hideResult({ runClose: true, restoreFocus: false });
    if (typeof again === 'function') again();
  }

  function openGame(id, options) {
    const opts = options || {};
    if (!GAME_META[id] || currentGame) return;
    if (activeDrawer) closeDrawer({ restoreFocus: false, silent: true });
    if (!state.roster.length) {
      sfx('error');
      showToast('Danh sách lớp đang trống. Nhập ít nhất một cái tên trước đã nhé!');
      openDrawer('roster');
      return;
    }
    if (id === 'duel' && state.roster.length < 2) {
      sfx('error');
      showToast('Song đấu cần ít nhất 2 đấu sĩ. Thêm một bạn nữa rồi “tỷ thí” nhé!');
      return;
    }

    lastFocusedBeforeGame = document.activeElement;
    currentGame = id;
    clearTimers();
    Fx.stop();
    stopSpeech();

    const meta = GAME_META[id];
    els.gameTopIcon.textContent = meta.icon;
    els.gameTitle.textContent = meta.title;
    [els.panelWheel, els.panelBomb, els.panelDoors, els.panelDuel].forEach(panel => {
      panel.hidden = panel.dataset.panel !== id;
    });
    els.gameStage.inert = false;
    els.gameTopbar.inert = false;
    els.gameStage.scrollTop = 0;
    els.gameView.hidden = false;
    els.gameView.setAttribute('aria-hidden', 'false');
    document.body.classList.add('game-open');
    syncPageInert();

    if (scenes.hero) scenes.hero.setActive(false);
    if (scenes.wheel) scenes.wheel.setActive(id === 'wheel');
    if (scenes.bomb) scenes.bomb.setActive(id === 'bomb');
    if (scenes.duel) scenes.duel.setActive(id === 'duel');

    if (id === 'wheel') prepareWheel();
    else if (id === 'bomb') prepareBomb();
    else if (id === 'doors') prepareDoors();
    else if (id === 'duel') prepareDuel();

    sfx('pop');
    window.setTimeout(() => {
      if (currentGame !== id || resultOpen) return;
      const primary = primaryButtonFor(id);
      if (primary && !primary.disabled) primary.focus({ preventScroll: true });
    }, 280);

    if (id === 'wheel' && opts.autoStart) {
      timers.open = window.setTimeout(() => {
        if (currentGame === 'wheel' && !resultOpen) spinWheel();
      }, 520);
    }
  }

  function closeGame() {
    if (!currentGame && els.gameView.hidden) return;
    clearTimers();
    hideResult({ runClose: false, restoreFocus: false });
    stopWheel();
    stopBomb();
    stopDoors();
    stopDuel();
    Fx.stop();
    stopSpeech();
    els.gameStage.inert = false;
    els.gameTopbar.inert = false;
    currentGame = null;
    els.gameView.hidden = true;
    els.gameView.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('game-open');
    syncPageInert();
    if (scenes.wheel) scenes.wheel.setActive(false);
    if (scenes.bomb) scenes.bomb.setActive(false);
    if (scenes.duel) scenes.duel.setActive(false);
    if (scenes.hero) scenes.hero.setActive(true);
    refreshAll();
    if (lastFocusedBeforeGame && document.contains(lastFocusedBeforeGame)) {
      lastFocusedBeforeGame.focus({ preventScroll: true });
    }
    lastFocusedBeforeGame = null;
  }

  /* ------------------------------------------------------------------------
     MINI-GAME 01 — VÒNG QUAY VẬN MỆNH
     ------------------------------------------------------------------------ */
  const wheelState = { pool: [], rotation: 0, spinning: false, raf: 0 };

  function applyWheelRotation(deg) {
    els.wheelSvg.style.transform = 'rotate(' + deg + 'deg)';
    if (scenes.wheel) scenes.wheel.setRotation(deg);
  }

  function updateWheelSide() {
    const pool = wheelState.pool;
    els.wheelPoolLabel.textContent = state.fair ? 'Còn trong vòng này' : 'Cả lớp tham gia';
    els.wheelPoolCount.textContent = pool.length + ' bạn';
    if (!pool.length) {
      els.wheelPoolPreview.innerHTML = '';
      return;
    }
    const shown = pool.slice(0, 6).map(name =>
      '<span class="avatar" style="--av-color:' + avatarColor(name) + '" title="' + esc(name) + '">' + esc(initials(name)) + '</span>'
    ).join('');
    const more = pool.length > 6
      ? '<span class="avatar avatar--more" title="Còn ' + (pool.length - 6) + ' bạn nữa">+' + (pool.length - 6) + '</span>'
      : '';
    els.wheelPoolPreview.innerHTML = shown + more;
  }

  function buildWheel(pool) {
    wheelState.pool = pool.slice();
    if (scenes.wheel) scenes.wheel.setPool(pool);
    const n = pool.length;
    let svg = '<circle cx="300" cy="300" r="294" fill="#1e183f"/>' +
              '<circle cx="300" cy="300" r="285" fill="#fffdf8"/>';

    if (!n) {
      svg += '<circle cx="300" cy="300" r="270" fill="#fff2bf"/>';
      els.wheelSvg.innerHTML = svg;
      applyWheelRotation(wheelState.rotation);
      updateWheelSide();
      return;
    }

    const seg = 360 / n;
    const R = 270;
    const base = n <= 8 ? 23 : n <= 12 ? 20 : n <= 16 ? 18 : n <= 24 ? 16 : n <= 32 ? 14 : n <= 45 ? 12.5 : 11;
    const rad = deg => deg * Math.PI / 180;

    for (let i = 0; i < n; i++) {
      let colorIdx = i % WHEEL_COLORS.length;
      if (n > 1 && i === n - 1 && i % WHEEL_COLORS.length === 0) colorIdx = 2;
      const color = WHEEL_COLORS[colorIdx];
      const startDeg = -90 + i * seg;
      const endDeg = startDeg + seg;
      const centerDeg = startDeg + seg / 2;
      const name = pool[i];

      if (n === 1) {
        svg += '<circle cx="300" cy="300" r="' + R + '" fill="' + color + '" stroke="#1e183f" stroke-width="2.5"/>';
      } else {
        const x1 = (300 + R * Math.cos(rad(startDeg))).toFixed(2);
        const y1 = (300 + R * Math.sin(rad(startDeg))).toFixed(2);
        const x2 = (300 + R * Math.cos(rad(endDeg))).toFixed(2);
        const y2 = (300 + R * Math.sin(rad(endDeg))).toFixed(2);
        svg += '<path d="M300 300 L' + x1 + ' ' + y1 + ' A' + R + ' ' + R + ' 0 0 1 ' + x2 + ' ' + y2 + ' Z" fill="' + color + '" stroke="#1e183f" stroke-width="2.4" stroke-linejoin="round"/>';
      }

      let fontSize = base;
      if (name.length > 10) fontSize = Math.max(7.2, base * Math.max(0.56, 10 / name.length));
      svg += '<g transform="rotate(' + centerDeg.toFixed(3) + ' 300 300)">' +
             '<text class="wheel-label" x="' + (300 + R - 17) + '" y="300" text-anchor="end" dominant-baseline="central" font-size="' + fontSize.toFixed(2) + '">' + esc(name) + '</text>' +
             '</g>';
    }

    for (let i = 0; i < n; i++) {
      const a = rad(-90 + i * seg);
      const sx = (300 + 289.5 * Math.cos(a)).toFixed(2);
      const sy = (300 + 289.5 * Math.sin(a)).toFixed(2);
      svg += '<circle cx="' + sx + '" cy="' + sy + '" r="2.8" fill="#fffdf8" opacity=".9"/>';
    }
    svg += '<circle cx="300" cy="300" r="74" fill="#fffdf8" stroke="#1e183f" stroke-width="5"/>';

    els.wheelSvg.innerHTML = svg;
    applyWheelRotation(wheelState.rotation);
    updateWheelSide();
  }

  function prepareWheel() {
    if (wheelState.raf) window.cancelAnimationFrame(wheelState.raf);
    wheelState.raf = 0;
    wheelState.spinning = false;
    els.wheelZone.classList.remove('is-spinning');
    if (scenes.wheel) scenes.wheel.setSpinning(false);
    const pool = eligiblePool(1);
    buildWheel(pool);
    els.wheelSpinBtn.disabled = pool.length === 0;
    els.wheelSpinLabel.textContent = 'Quay vòng quay!';
    els.wheelTip.textContent = pick(WHEEL_TIPS);
    updateGameHeader();
  }

  function stopWheel() {
    if (wheelState.raf) window.cancelAnimationFrame(wheelState.raf);
    wheelState.raf = 0;
    wheelState.spinning = false;
    els.wheelZone.classList.remove('is-spinning');
    if (scenes.wheel) scenes.wheel.setSpinning(false);
  }

  function spinWheel() {
    if (currentGame !== 'wheel' || wheelState.spinning || resultOpen) return;
    // Nếu danh sách trên vòng quay đã cũ (có tên vừa được gọi) hoặc trống: dựng lại theo chế độ công bằng.
    if (!wheelState.pool.length || (state.fair && wheelState.pool.some(name => state.roundCalled.includes(name)))) {
      prepareWheel();
    }
    const activePool = wheelState.pool;
    const count = activePool.length;
    if (!count) return;

    wheelState.spinning = true;
    els.wheelSpinBtn.disabled = true;
    els.wheelSpinLabel.textContent = 'Đang quay...';
    els.wheelZone.classList.add('is-spinning');
    if (scenes.wheel) scenes.wheel.setSpinning(true);
    sfx('spin');

    const idx = randomInt(count);
    const seg = 360 / count;
    const jitter = (Math.random() * 0.56 - 0.28) * seg;
    const finalNorm = ((360 - (idx + 0.5) * seg + jitter) % 360 + 360) % 360;
    const from = wheelState.rotation;
    const delta = 360 * (6 + randomInt(3)) + ((finalNorm - (from % 360) + 360) % 360);
    const to = from + delta;
    const start = performance.now();
    const duration = 5400 + randomInt(900);
    let lastTickIndex = -1;

    const frame = now => {
      if (currentGame !== 'wheel') { wheelState.spinning = false; return; }
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      const rot = from + (to - from) * eased;
      applyWheelRotation(rot);

      const rel = (((360 - (rot % 360)) % 360) + 360) % 360;
      const pointerIdx = Math.floor(rel / seg) % count;
      if (pointerIdx !== lastTickIndex) {
        lastTickIndex = pointerIdx;
        if (t < 0.985) sfx('tick');
      }

      if (t < 1) {
        wheelState.raf = window.requestAnimationFrame(frame);
      } else {
        finishWheel(idx, activePool, to);
      }
    };
    wheelState.raf = window.requestAnimationFrame(frame);
  }

  function finishWheel(index, pool, finalAbs) {
    wheelState.spinning = false;
    wheelState.raf = 0;
    wheelState.rotation = ((finalAbs % 360) + 360) % 360;
    applyWheelRotation(wheelState.rotation);
    els.wheelZone.classList.remove('is-spinning');
    if (scenes.wheel) { scenes.wheel.setSpinning(false); scenes.wheel.celebrate(); }

    const winner = pool[index];
    recordCall(winner, 'wheel');
    showResult({
      kicker: 'Vòng quay đã chọn',
      icon: '🎡',
      name: winner,
      line: pick(ROAST_LINES),
      accent: '#FFD23F',
      againLabel: 'Quay tiếp',
      onAgain: function () {
        timers.result = window.setTimeout(() => { if (currentGame === 'wheel') spinWheel(); }, 190);
      },
      onClose: function () { if (currentGame === 'wheel') prepareWheel(); }
    });
  }

  /* ------------------------------------------------------------------------
     MINI-GAME 02 — BOM NỔ CHẬM
     ------------------------------------------------------------------------ */
  const bombState = { pool: [], running: false, exploding: false, raf: 0, winner: null, chips: [], duration: 0, startTs: 0, lastHot: -1, lastHotTime: 0, lastTick: 0, lastCaption: -1 };

  function prepareBomb() {
    if (bombState.raf) window.cancelAnimationFrame(bombState.raf);
    bombState.raf = 0;
    bombState.running = false;
    bombState.exploding = false;
    bombState.winner = null;
    bombState.lastHot = -1;
    bombState.lastHotTime = 0;
    bombState.lastTick = 0;
    bombState.lastCaption = -1;

    const pool = eligiblePool(1).slice(0, 24);
    bombState.pool = pool;
    els.bombZone.classList.remove('is-live', 'is-exploded');
    els.bombNames.classList.remove('is-static');
    els.bombNames.innerHTML = pool.map((name, i) =>
      '<span class="name-chip" data-i="' + i + '" title="' + esc(name) + '">' + esc(name) + '</span>'
    ).join('');
    bombState.chips = $$('.name-chip', els.bombNames);
    els.bombTimer.textContent = '--';
    els.fuseBar.style.transform = 'scaleX(0)';
    els.bombPoolCount.textContent = pool.length + ' gương mặt';
    els.bombStartBtn.disabled = pool.length === 0;
    els.bombStartLabel.textContent = 'Châm ngòi!';
    els.bombCaption.textContent = pick(BOMB_IDLE_CAPTIONS);
    if (scenes.bomb) { scenes.bomb.setLive(false); scenes.bomb.reset(); }
    updateGameHeader();
  }

  function startBomb() {
    if (currentGame !== 'bomb' || bombState.running || bombState.exploding || resultOpen) return;
    // Bàn tên đã cũ (có người vừa bị gọi) thì bốc lại từ những bạn chưa lên bảng.
    if (!bombState.pool.length || (state.fair && bombState.pool.some(name => state.roundCalled.includes(name)))) {
      prepareBomb();
    }
    const n = bombState.pool.length;
    if (!n) return;

    bombState.running = true;
    bombState.exploding = false;
    bombState.winner = bombState.pool[randomInt(n)];
    bombState.duration = 6200 + randomInt(4600);
    bombState.startTs = performance.now();
    bombState.lastHot = -1;
    bombState.lastHotTime = bombState.startTs - 500;
    bombState.lastTick = bombState.startTs;
    bombState.lastCaption = -1;

    els.bombZone.classList.remove('is-exploded');
    els.bombZone.classList.add('is-live');
    els.bombNames.classList.remove('is-static');
    bombState.chips.forEach(chip => chip.classList.remove('is-hot', 'is-winner'));
    els.bombStartBtn.disabled = true;
    els.bombStartLabel.textContent = 'Bom đang cháy...';
    if (scenes.bomb) { scenes.bomb.reset(); scenes.bomb.setLive(true); }
    sfx('fuse');

    const frame = now => {
      if (currentGame !== 'bomb' || !bombState.running) return;
      const elapsed = now - bombState.startTs;
      const remaining = Math.max(0, bombState.duration - elapsed);
      if (remaining <= 0) { explodeBomb(); return; }
      const ratio = remaining / bombState.duration;

      const secs = pad2(Math.ceil(remaining / 1000));
      if (els.bombTimer.textContent !== secs) els.bombTimer.textContent = secs;
      els.fuseBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';

      if (now - bombState.lastHotTime >= 85) {
        bombState.lastHotTime = now;
        let idx = randomInt(n);
        if (n > 1 && idx === bombState.lastHot) idx = (idx + 1) % n;
        if (bombState.chips[bombState.lastHot]) bombState.chips[bombState.lastHot].classList.remove('is-hot');
        if (bombState.chips[idx]) bombState.chips[idx].classList.add('is-hot');
        bombState.lastHot = idx;
      }

      const tickGap = remaining < 1800 ? 190 : remaining < 3600 ? 280 : 370;
      if (now - bombState.lastTick >= tickGap) {
        bombState.lastTick = now;
        sfx('tick');
      }

      const capIdx = Math.floor(elapsed / 1700) % BOMB_LIVE_CAPTIONS.length;
      if (capIdx !== bombState.lastCaption) {
        bombState.lastCaption = capIdx;
        els.bombCaption.textContent = BOMB_LIVE_CAPTIONS[capIdx];
      }

      bombState.raf = window.requestAnimationFrame(frame);
    };
    bombState.raf = window.requestAnimationFrame(frame);
  }

  function explodeBomb() {
    if (bombState.raf) window.cancelAnimationFrame(bombState.raf);
    bombState.raf = 0;
    bombState.running = false;
    bombState.exploding = true;
    const winner = bombState.winner;
    if (!winner) return;

    els.bombZone.classList.remove('is-live');
    els.bombZone.classList.add('is-exploded');
    if (scenes.bomb) { scenes.bomb.setLive(false); scenes.bomb.explode(); }
    els.bombTimer.textContent = '00';
    els.fuseBar.style.transform = 'scaleX(0)';
    els.bombNames.classList.add('is-static');
    bombState.chips.forEach(chip => chip.classList.remove('is-hot'));
    const winIdx = bombState.pool.indexOf(winner);
    if (bombState.chips[winIdx]) bombState.chips[winIdx].classList.add('is-hot', 'is-winner');

    sfx('boom');
    const rect = els.bombZone.getBoundingClientRect();
    Fx.confetti('boom', { center: { x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.45 } });
    recordCall(winner, 'bomb');

    const line = pick(ROAST_LINES);
    const kicker = pick(['Bom đã nổ!', 'BÙM! Trúng rồi!', 'Quả bom chọn bạn rồi!']);
    window.clearTimeout(timers.result);
    timers.result = window.setTimeout(() => {
      if (currentGame !== 'bomb' || !bombState.exploding) return;
      showResult({
        kicker: kicker,
        icon: '💥',
        name: winner,
        line: line,
        accent: '#FF9F1C',
        againLabel: 'Chơi lại',
        onAgain: function () {
          timers.result = window.setTimeout(() => { if (currentGame === 'bomb') startBomb(); }, 230);
        },
        onClose: function () { if (currentGame === 'bomb') prepareBomb(); }
      });
    }, 330);
  }

  function stopBomb() {
    if (bombState.raf) window.cancelAnimationFrame(bombState.raf);
    bombState.raf = 0;
    bombState.running = false;
    bombState.exploding = false;
    if (scenes.bomb) scenes.bomb.setLive(false);
  }


  /* ------------------------------------------------------------------------
     MINI-GAME 03 — Ô CỬA BÍ MẬT
     ------------------------------------------------------------------------ */
  const doorsState = { cards: [], busy: false };

  function renderDoors() {
    els.doorsBoard.innerHTML = doorsState.cards.map((card, i) => {
      const palette = DOOR_COLORS[i % DOOR_COLORS.length];
      const num = pad2(i + 1);
      return '<button class="door-card" type="button" data-door="' + i + '" ' +
        'style="--door-color:' + palette.bg + ';--door-window:' + palette.win + '" ' +
        'aria-label="Ô cửa số ' + num + ' — bấm để mở">' +
          '<span class="door-card__inner">' +
            '<span class="door-card__face door-card__face--front">' +
              '<span class="door-card__num">' + num + '</span>' +
              '<span class="door-card__hint">Bấm để mở</span>' +
            '</span>' +
            '<span class="door-card__face door-card__face--back">' +
              '<span class="door-card__badge">Đã lộ diện</span>' +
              '<span class="door-card__name">' + esc(card.name) + '</span>' +
              '<span class="door-card__sub">Nhiệm vụ bí mật đang chờ!</span>' +
            '</span>' +
          '</span>' +
        '</button>';
    }).join('');
  }

  function prepareDoors() {
    window.clearTimeout(timers.door);
    timers.door = 0;
    doorsState.busy = false;
    const pool = eligiblePool(1);
    const count = Math.min(8, pool.length);
    const missions = sample(DOOR_MISSIONS, count);
    doorsState.cards = pool.slice(0, count).map((name, i) => ({
      name: name,
      mission: missions[i] || pick(DOOR_MISSIONS),
      opened: false
    }));
    renderDoors();
    updateGameHeader();
  }

  function stopDoors() {
    window.clearTimeout(timers.door);
    timers.door = 0;
    doorsState.busy = false;
  }

  function openDoor(index) {
    if (currentGame !== 'doors' || doorsState.busy || resultOpen) return;
    const card = doorsState.cards[index];
    const button = els.doorsBoard.querySelector('[data-door="' + index + '"]');
    if (!card || !button || card.opened) return;

    doorsState.busy = true;
    button.disabled = true;
    button.classList.add('is-open');
    button.setAttribute('aria-label', 'Ô cửa số ' + pad2(index + 1) + ' đã mở: ' + card.name);
    sfx('door');

    timers.door = window.setTimeout(() => {
      if (currentGame !== 'doors') return;
      card.opened = true;
      recordCall(card.name, 'doors');
      sfx('reveal');
      const allOpened = doorsState.cards.every(item => item.opened);
      const palette = DOOR_COLORS[index % DOOR_COLORS.length];
      showResult({
        kicker: 'Ô cửa số ' + pad2(index + 1) + ' đã mở',
        icon: '🚪',
        name: card.name,
        line: pick(DOOR_LINES),
        mission: card.mission,
        accent: palette.bg,
        againLabel: allOpened ? 'Ván mới' : 'Mở ô khác',
        onAgain: function () {
          if (currentGame !== 'doors') return;
          if (doorsState.cards.every(item => item.opened)) {
            doorsState.busy = false;
            prepareDoors();
          } else {
            doorsState.busy = false;
            const next = els.doorsBoard.querySelector('.door-card:not(.is-open):not(:disabled)');
            if (next) next.focus({ preventScroll: true });
          }
        },
        onClose: function () { doorsState.busy = false; }
      });
    }, 680);
  }

  /* ------------------------------------------------------------------------
     MINI-GAME 04 — SONG ĐẤU 1v1
     ------------------------------------------------------------------------ */
  const duelState = { busy: false, phase: 'idle', raf: 0, left: null, right: null };

  function prepareDuel() {
    if (duelState.raf) window.cancelAnimationFrame(duelState.raf);
    duelState.raf = 0;
    duelState.busy = false;
    duelState.phase = 'idle';
    duelState.left = null;
    duelState.right = null;

    els.duelArena.classList.remove('is-cycling', 'is-revealed');
    els.duelSideL.classList.remove('is-locked');
    els.duelSideR.classList.remove('is-locked');
    els.duelAvatarL.textContent = '?';
    els.duelAvatarR.textContent = '?';
    els.duelAvatarL.style.background = '';
    els.duelAvatarR.style.background = '';
    els.duelNameL.textContent = 'Chưa bốc';
    els.duelNameR.textContent = 'Chưa bốc';
    els.duelQuoteL.textContent = 'Đang chờ đối thủ…';
    els.duelQuoteR.textContent = '…và một người nữa.';
    els.duelVerdict.innerHTML = 'Bấm <strong>Bốc cặp đấu</strong> để xem ai phải lên bảng cùng ai nhé!';
    els.duelDrawBtn.disabled = false;
    els.duelDrawLabel.textContent = 'Bốc cặp đấu!';
    if (scenes.duel) scenes.duel.reset();
    updateGameHeader();
  }

  function stopDuel() {
    if (duelState.raf) window.cancelAnimationFrame(duelState.raf);
    duelState.raf = 0;
    duelState.busy = false;
  }

  function drawDuel() {
    if (currentGame !== 'duel' || duelState.busy || resultOpen) return;
    const pool = eligiblePool(2);
    if (pool.length < 2) {
      sfx('error');
      showToast('Cần ít nhất 2 đấu sĩ để song đấu. Thêm bạn nữa rồi thử lại nhé!');
      return;
    }
    window.clearTimeout(timers.open);
    window.clearTimeout(timers.result);

    const left = pool[0];
    const right = pool[1];
    const cyclePool = pool.slice(0, Math.min(pool.length, 20));
    duelState.busy = true;
    duelState.phase = 'cycling';
    duelState.left = left;
    duelState.right = right;

    els.duelArena.classList.remove('is-revealed');
    els.duelArena.classList.add('is-cycling');
    els.duelSideL.classList.remove('is-locked');
    els.duelSideR.classList.remove('is-locked');
    els.duelAvatarL.textContent = '?';
    els.duelAvatarR.textContent = '?';
    els.duelAvatarL.style.background = '';
    els.duelAvatarR.style.background = '';
    els.duelNameL.textContent = cyclePool[randomInt(cyclePool.length)];
    els.duelNameR.textContent = cyclePool[randomInt(cyclePool.length)];
    els.duelQuoteL.textContent = 'Đang xóc tên…';
    els.duelQuoteR.textContent = 'Đang xóc tên…';
    els.duelVerdict.textContent = 'Đang xóc tên… ai sắp “trúng thưởng” đây?';
    els.duelDrawBtn.disabled = true;
    els.duelDrawLabel.textContent = 'Đang bốc...';
    if (scenes.duel) scenes.duel.startCycle();
    updateGameHeader();
    sfx('spin');

    const start = performance.now();
    let lastSwap = start - 100;
    let lastLeftIdx = -1;
    let lastRightIdx = -1;
    let lockedL = false;
    let lockedR = false;

    const frame = now => {
      if (currentGame !== 'duel') return;
      const elapsed = now - start;

      if (elapsed < 980) {
        if (now - lastSwap >= 55) {
          lastSwap = now;
          let li = randomInt(cyclePool.length);
          if (cyclePool.length > 1 && li === lastLeftIdx) li = (li + 1) % cyclePool.length;
          lastLeftIdx = li;
          els.duelNameL.textContent = cyclePool[li];
          let ri = randomInt(cyclePool.length);
          if (cyclePool.length > 1 && ri === lastRightIdx) ri = (ri + 1) % cyclePool.length;
          lastRightIdx = ri;
          els.duelNameR.textContent = cyclePool[ri];
        }
        duelState.raf = window.requestAnimationFrame(frame);
        return;
      }

      if (!lockedL) {
        lockedL = true;
        els.duelNameL.textContent = left;
        els.duelSideL.classList.add('is-locked');
        if (scenes.duel) scenes.duel.lockLeft(left);
        sfx('lock');
      }
      if (elapsed < 1400) {
        duelState.raf = window.requestAnimationFrame(frame);
        return;
      }

      if (!lockedR) {
        lockedR = true;
        els.duelNameR.textContent = right;
        els.duelSideR.classList.add('is-locked');
        if (scenes.duel) scenes.duel.lockRight(right);
        sfx('reveal');
      }
      if (elapsed < 1660) {
        duelState.raf = window.requestAnimationFrame(frame);
        return;
      }
      finishDuel(left, right);
    };
    duelState.raf = window.requestAnimationFrame(frame);
  }

  function finishDuel(left, right) {
    if (currentGame !== 'duel') return;
    duelState.raf = 0;
    duelState.busy = false;
    duelState.phase = 'done';
    duelState.left = left;
    duelState.right = right;

    els.duelArena.classList.remove('is-cycling');
    els.duelArena.classList.add('is-revealed');
    if (scenes.duel) scenes.duel.finish(left, right);
    els.duelNameL.textContent = left;
    els.duelNameR.textContent = right;
    els.duelAvatarL.textContent = initials(left);
    els.duelAvatarR.textContent = initials(right);
    els.duelAvatarL.style.background = avatarColor(left);
    els.duelAvatarR.style.background = avatarColor(right);
    els.duelQuoteL.textContent = pick(DUEL_QUOTES_A);
    els.duelQuoteR.textContent = pick(DUEL_QUOTES_B);
    els.duelVerdict.textContent = pick(DUEL_LINES);
    els.duelDrawBtn.disabled = false;
    els.duelDrawLabel.textContent = 'Bốc cặp khác!';

    recordCall(left, 'duel');
    recordCall(right, 'duel');
    updateGameHeader();
    sfx('duelDone');
    Fx.confetti('duel');
  }


  /* ------------------------------------------------------------------------
     Toàn màn hình
     ------------------------------------------------------------------------ */
  function updateFullscreenButton() {
    const active = Boolean(document.fullscreenElement);
    const label = active ? 'Thoát toàn màn hình' : 'Bật toàn màn hình';
    els.fullscreenBtn.setAttribute('aria-label', label);
    els.fullscreenBtn.title = label;
    els.fullscreenBtn.setAttribute('aria-pressed', String(active));
  }

  function toggleFullscreen() {
    const doc = document;
    const root = doc.documentElement;
    if (!doc.fullscreenElement) {
      if (typeof root.requestFullscreen === 'function') {
        const result = root.requestFullscreen();
        if (result && typeof result.catch === 'function') {
          result.catch(() => showToast('Trình duyệt chưa cho bật toàn màn hình. Bạn có thể nhấn F11 nhé!'));
        }
      } else {
        showToast('Trình duyệt này chưa hỗ trợ toàn màn hình. Thử nhấn F11 nhé!');
      }
    } else if (typeof doc.exitFullscreen === 'function') {
      const result = doc.exitFullscreen();
      if (result && typeof result.catch === 'function') result.catch(() => {});
    }
  }

  /* ------------------------------------------------------------------------
     Gắn sự kiện
     ------------------------------------------------------------------------ */
  function bindEvents() {
    document.addEventListener('pointerdown', () => { Sound.unlock(); }, { once: true, passive: true });

    // Trang chủ
    $$('.game-card__btn').forEach(btn => {
      btn.addEventListener('click', () => openGame(btn.dataset.game));
    });
    els.heroRandomBtn.addEventListener('click', () => {
      sfx('click');
      openGame('wheel', { autoStart: true });
    });
    els.heroRosterBtn.addEventListener('click', () => openDrawer('roster'));
    els.openRosterBtn.addEventListener('click', () => openDrawer('roster'));
    els.openHistoryBtn.addEventListener('click', () => openDrawer('history'));
    els.fairToggleHero.addEventListener('click', () => setFair(!state.fair));
    els.soundBtn.addEventListener('click', () => setSound(!state.sound));
    els.fullscreenBtn.addEventListener('click', toggleFullscreen);
    document.addEventListener('fullscreenchange', updateFullscreenButton);

    // Drawer
    els.drawerBackdrop.addEventListener('click', () => closeDrawer());
    $$('[data-close-drawer]').forEach(btn => btn.addEventListener('click', () => closeDrawer()));
    els.rosterInput.addEventListener('input', updateRosterCounter);
    els.saveRosterBtn.addEventListener('click', saveRosterFromText);
    els.resetRosterBtn.addEventListener('click', restoreSampleRoster);

    // Đọc danh sách từ ảnh (OCR)
    els.ocrPickBtn.addEventListener('click', () => els.ocrFileInput.click());
    els.ocrFileInput.addEventListener('change', () => {
      const file = els.ocrFileInput.files && els.ocrFileInput.files[0];
      els.ocrFileInput.value = '';
      if (file) handleOcrFile(file);
    });
    els.ocrRunBtn.addEventListener('click', () => { if (ocrLastFile && !ocrBusy) runOcr(); });
    ['dragenter', 'dragover'].forEach(type => els.ocrBox.addEventListener(type, event => {
      event.preventDefault();
      event.stopPropagation();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
      els.ocrBox.classList.add('is-drag');
    }));
    els.ocrBox.addEventListener('dragleave', event => {
      if (event.target && els.ocrBox.contains(event.relatedTarget)) return;
      els.ocrBox.classList.remove('is-drag');
    });
    els.ocrBox.addEventListener('drop', event => {
      event.preventDefault();
      event.stopPropagation();
      els.ocrBox.classList.remove('is-drag');
      const dt = event.dataTransfer;
      if (!dt) return;
      let file = null;
      if (dt.files && dt.files.length) {
        for (const f of Array.from(dt.files)) { if (/^image\//i.test(f.type || '') || /\.(png|jpe?g|webp|bmp|gif|heic|heif)$/i.test(f.name || '')) { file = f; break; } }
      }
      if (!file && dt.items) {
        for (const item of Array.from(dt.items)) {
          if (item.kind === 'file' && /^image\//i.test(item.type || '')) { file = item.getAsFile(); break; }
        }
      }
      if (!file && dt.files && dt.files.length) file = dt.files[0];
      if (file) handleOcrFile(file);
    });
    document.addEventListener('paste', handleOcrPaste);
    els.fairToggleDrawer.addEventListener('change', () => setFair(els.fairToggleDrawer.checked));
    els.soundToggleDrawer.addEventListener('change', () => setSound(els.soundToggleDrawer.checked));
    els.voiceToggleDrawer.addEventListener('change', () => setVoice(els.voiceToggleDrawer.checked));
    els.resetRoundBtn.addEventListener('click', resetRound);
    els.clearHistoryBtn.addEventListener('click', handleClearHistory);

    // Màn chơi
    els.gameBackBtn.addEventListener('click', closeGame);
    els.wheelSpinBtn.addEventListener('click', spinWheel);
    els.bombStartBtn.addEventListener('click', startBomb);
    els.doorsBoard.addEventListener('click', event => {
      const button = event.target.closest ? event.target.closest('.door-card') : null;
      if (!button || button.disabled) return;
      openDoor(Number(button.dataset.door));
    });
    els.doorsShuffleBtn.addEventListener('click', () => {
      if (currentGame !== 'doors' || doorsState.busy || resultOpen) return;
      sfx('pop');
      prepareDoors();
    });
    els.duelDrawBtn.addEventListener('click', drawDuel);

    // Kết quả
    els.resultAgainBtn.addEventListener('click', handleResultAgain);
    els.resultCloseBtn.addEventListener('click', () => { sfx('click'); hideResult(); });
    els.resultBackdrop.addEventListener('click', () => { sfx('click'); hideResult(); });
    els.resultHomeBtn.addEventListener('click', () => {
      sfx('click');
      stopSpeech();
      hideResult({ runClose: false, restoreFocus: false });
      closeGame();
    });

    // Bàn phím
    document.addEventListener('keydown', event => {
      if (event.defaultPrevented) return;
      const key = event.key;
      if (key === 'Escape') {
        if (resultOpen) { event.preventDefault(); hideResult(); return; }
        if (activeDrawer) { event.preventDefault(); closeDrawer(); return; }
        if (currentGame) { event.preventDefault(); closeGame(); return; }
        return;
      }

      const target = event.target;
      const isTyping = target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.isContentEditable);
      if (isTyping) return;

      if (resultOpen) {
        const isActionKey = key === ' ' || key === 'Spacebar' || key === 'Enter';
        const onModalButton = target === els.resultAgainBtn || target === els.resultHomeBtn || target === els.resultCloseBtn;
        if (isActionKey && !onModalButton) {
          event.preventDefault();
          els.resultAgainBtn.click();
        }
        return;
      }

      if (!currentGame) return;
      const isActionKey = key === ' ' || key === 'Spacebar' || key === 'Enter';
      if (!isActionKey) return;
      if (target && target.closest && target.closest('button, a, input, textarea, select, [role="button"]')) return;
      const primary = primaryButtonFor(currentGame);
      if (primary && !primary.disabled) {
        event.preventDefault();
        primary.click();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Cảnh 3D (WebGL) — tự động rơi về SVG/CSS 2D nếu máy không hỗ trợ
     ------------------------------------------------------------------------ */
  const scenes = { hero: null, wheel: null, bomb: null, duel: null };

  function init3D() {
    if (!window.LB3D || !window.LB3D.supported) return;
    try {
      const heroHost = $('.mini-wheel');
      if (heroHost) {
        scenes.hero = LB3D.mountHeroWheel(heroHost);
        if (scenes.hero) scenes.hero.setActive(true);
      }
      scenes.wheel = LB3D.mountWheel(els.wheelZone);
      scenes.bomb = LB3D.mountBomb(els.bombZone);
      scenes.duel = LB3D.mountDuel(els.duelArena);
    } catch (err) {
      scenes.hero = scenes.wheel = scenes.bomb = scenes.duel = null;
    }
  }

  /* ------------------------------------------------------------------------
     Khởi động
     ------------------------------------------------------------------------ */
  function init() {
    state = loadState();
    els.footerYear.textContent = String(new Date().getFullYear());
    els.rosterDrawer.inert = true;
    els.historyDrawer.inert = true;
    bindEvents();
    init3D();
    refreshAll();
    updateFullscreenButton();
  }

  init();
})();

