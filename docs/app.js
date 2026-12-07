// 한라봉 사이트 v2: 언어·문의 단추, 시연 무대 크기 맞추기, 진짜 앱 화면을 따라 그린 시연들.
// 시연은 화면에 보일 때만 돌고, 안 보이면 멈춘다. 페이지에 없는 시연은 건너뛴다.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- 언어 ----------
  const saved = (() => { try { return localStorage.getItem('de-lang'); } catch { return null; } })();
  let lang = saved || ((navigator.language || 'ko').startsWith('ko') ? 'ko' : 'en');
  const langListeners = [];
  function setLang(next) {
    lang = next; document.documentElement.lang = next;
    $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === next));
    try { localStorage.setItem('de-lang', next); } catch {}
    langListeners.forEach(f => f());
  }
  $$('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  const T = (ko, en) => lang === 'ko' ? ko : en;
  const tt = t => Array.isArray(t) ? T(t[0], t[1]) : t;

  // ---------- 문의 ----------
  (() => {
    const btn = $('.contactbtn'), pop = $('#contactpop');
    if (!btn || !pop) return;
    const mail = pop.querySelector('.cmail');
    if (mail) { const a = mail.dataset.u + '@' + mail.dataset.d; mail.href = 'mailto:' + a; mail.querySelector('.addr').textContent = a; }
    const open = on => { pop.classList.toggle('on', on); btn.setAttribute('aria-expanded', on); };
    btn.addEventListener('click', e => { e.stopPropagation(); open(!pop.classList.contains('on')); });
    document.addEventListener('click', e => { if (!pop.contains(e.target)) open(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
  })();

  // ---------- 무대 크기: 고정 크기로 그린 시연을 폭에 맞춰 줄인다 ----------
  function fitAll() {
    $$('.fit').forEach(f => {
      const w = +f.dataset.w, h = +f.dataset.h, s = Math.min(1, f.clientWidth / w);
      const st = f.firstElementChild; st.style.width = w + 'px'; st.style.height = h + 'px'; st.style.transform = `scale(${s})`;
      f.style.height = (h * s) + 'px';
    });
  }
  addEventListener('resize', fitAll);

  // ---------- 보일 때만 도는 시연 ----------
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  class Stop extends Error {}
  function runWhenVisible(el, scene) {
    let token = 0, running = false;
    const go = async () => {
      if (running) return; running = true; const my = ++token;
      const alive = () => my === token;
      const w = async ms => { await sleep(ms); if (!alive()) throw new Stop(); };
      try { for (;;) await scene(w, alive); } catch (e) { if (!(e instanceof Stop)) console.error(e); }
      running = false;
    };
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) go(); else if (!/[?&]all\b/.test(location.search)) { token++; }
    }), { threshold: .25 });
    io.observe(el);
    if (/[?&]all\b/.test(location.search)) go(); // 확인용: 안 보여도 바로 돌리기
    langListeners.push(() => { token++; setTimeout(() => { if (isVisible(el)) go(); }, 30); });
  }
  function isVisible(el) { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; }

  // 커서 옮기기(무대 좌표)
  function moveCur(cur, x, y, ms) { cur.style.transitionDuration = ms + 'ms'; cur.style.transform = `translate(${x - 3}px, ${y - 2}px)`; cur._x = x; cur._y = y; }
  const CURSOR = '<svg viewBox="0 0 24 24"><path d="M5 2.5v16.2l4.1-3.9 2.6 6.1 2.6-1.1-2.6-6h5.8z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  function key(el, keys, on = true) { el.innerHTML = keys.map(k => `<kbd>${k}</kbd>`).join(''); el.classList.toggle('on', on); }
  async function typeText(el, text, w, speed = 34) { el.classList.add('typed'); for (let i = 1; i <= text.length; i++) { el.textContent = text.slice(0, i); await w(speed); } }

  // ---------- 아이콘(SF Symbols를 닮은 선) ----------
  const IC = {
    photo: 'M4 6h16v12H4z M4 15l4-4 4 4 3-3 5 5 M15.5 9.5h.01', doc: 'M7 3h7l4 4v14H7z M14 3v4h4', text: 'M5 7h14 M5 12h14 M5 17h9',
    format: 'M4 9h13l-3-3 M20 15H7l3 3', film: 'M4 5h16v14H4z M8 5v14 M16 5v14 M4 9h4 M4 15h4 M16 9h4 M16 15h4',
    music: 'M9 18V6l10-2v12 M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z M19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
    gif: 'M4 6h16v12H4z M9 10v4 M12 10h3 M12 12h2', crop: 'M7 3v14h14 M3 7h14v14', rotate: 'M20 12a8 8 0 1 1-3-6.3 M20 4v5h-5',
    flip: 'M12 3v18 M9 7 4 17h5z M15 7l5 10h-5z', shrink: 'M4 14h6v6 M20 10h-6V4 M14 10l6-6 M4 20l6-6',
    scissors: 'M6 7a2 2 0 1 0 0-.01 M6 17a2 2 0 1 0 0-.01 M8 8l12 10 M8 16 20 6', mute: 'M4 9v6h4l5 4V5L8 9z M17 9l4 6 M21 9l-4 6',
    sparkles: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z', airdrop: 'M12 13a1 1 0 1 0 0-.01 M8.5 16.5a5 5 0 1 1 7 0 M5.6 19.4a9 9 0 1 1 12.8 0',
    pin: 'M9 3h6l-1 6 3 3H7l3-3z M12 12v9', copy: 'M8 8h11v13H8z M5 16V3h11', folder: 'M3 6h6l2 2h10v11H3z',
    link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', terminal: 'M4 5h16v14H4z M7 10l3 2-3 2 M12 15h5',
    question: 'M5 5h14v10h-7l-4 4v-4H5z M10 9a2 2 0 1 1 2.5 1.9c-.5.2-.5.6-.5 1.1 M12 13.5h.01', book: 'M5 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H5z M19 4h-6 M19 4v14h-6',
    globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18', person: 'M5 4h14v16H5z M12 11a2.5 2.5 0 1 0 0-.01 M8 17c1-2 2.4-3 4-3s3 1 4 3',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', vector: 'M4 18c4-10 12-10 16 0 M4 18h.01 M20 18h.01 M12 8h.01',
    table: 'M4 5h16v14H4z M4 10h16 M4 15h16 M10 5v14', slides: 'M4 5h16v11H4z M12 16v4 M8 20h8', file: 'M7 3h7l4 4v14H7z', more: 'M6 12h.01 M12 12h.01 M18 12h.01 M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    aperture: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M9 3.5 15 12 M20.5 9 11 9 M18 19 12 12 M6 19.5 9.5 12 M3.5 12 12 15', filters: 'M9 9a5 5 0 1 0 0 .01 M15 9a5 5 0 1 0 0 .01 M12 15a5 5 0 1 0 0 .01',
    sliders: 'M4 7h10 M18 7h2 M4 17h4 M12 17h8 M16 5v4 M10 15v4', richtext: 'M7 3h7l4 4v14H7z M10 11h5 M10 14h5 M10 17h3', textadd: 'M7 3h7l4 4v14H7z M10 13h5 M12.5 10.5v5',
    pages: 'M8 8h11v13H8z M5 16V3h11', merge: 'M4 4h10v6H4z M10 14h10v6H10z M14 7h3v4 M7 10v4h3', bw: 'M12 3a9 9 0 1 0 0 18z M12 3a9 9 0 0 1 0 18',
    list: 'M8 6h12 M8 12h12 M8 18h12 M4 6h.01 M4 12h.01 M4 18h.01', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M16 16l4 4', plus: 'M12 5v14 M5 12h14', minus: 'M5 12h14',
    expand: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5', align: 'M4 6h16 M4 10h10 M4 14h16 M4 18h10', bullet: 'M9 6h11 M9 12h11 M9 18h11 M4 6h.01 M4 12h.01 M4 18h.01',
    upper: 'M4 18 8 6l4 12 M5.5 14h5 M14 18V6h4a3 3 0 0 1 0 6h-4 M14 12h4.5a3 3 0 0 1 0 6H14', lower: 'M6 11a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M9 11v6 M14 6v11 M14 14a3 3 0 1 0 0-.01',
    join: 'M4 8h16 M4 16h16 M12 8v8', tidy: 'M4 7h16 M4 12h10 M4 17h16 M18 12h2', arrowup: 'M12 19V5 M6 11l6-6 6 6', sign: 'M3 17c3-1 4-6 6-6s1 5 3 5 3-4 5-4 2 2 4 2 M3 20h18',
  };
  const icon = (k, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}"><path d="${IC[k] || IC.file}"/></svg>`;

  // ---------- 파일 아이콘(파인더 모양) ----------
  const EXT = { docx: ['#2f6bd8', 'DOCX'], hwp: ['#2a8bd8', 'HWP'], hwpx: ['#2a8bd8', 'HWPX'], pdf: ['#d23a2f', 'PDF'], pptx: ['#e2662a', 'PPTX'], txt: ['#8a8a8e', 'TXT'], md: ['#555', 'MD'], mp4: ['#3b3b42', 'MP4'], zip: ['#8a8a8e', 'ZIP'] };
  function fileSVG(ext) {
    if (/^(jpg|jpeg|heic|png)$/i.test(ext)) {
      return `<svg viewBox="0 0 52 64"><rect x="1" y="9" width="50" height="40" rx="2" fill="#fff"/><rect x="3" y="11" width="46" height="36" fill="url(#sky)"/>
        <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7b267"/><stop offset=".6" stop-color="#f79d65"/><stop offset="1" stop-color="#4a6fa5"/></linearGradient></defs>
        <circle cx="34" cy="24" r="5" fill="#fff3c4"/><path d="M3 40l12-10 9 7 8-6 17 10v6H3z" fill="#2e4a62"/></svg>`;
    }
    const [c, label] = EXT[ext] || ['#8a8a8e', ext.toUpperCase()];
    return `<svg viewBox="0 0 52 64"><path d="M4 1h30l15 15v45a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2z" fill="#fff" stroke="#d6d6da"/><path d="M34 1v13a2 2 0 0 0 2 2h13" fill="#f1f1f3" stroke="#d6d6da"/>
      <rect x="9" y="22" width="26" height="2.4" rx="1.2" fill="#dcdce0"/><rect x="9" y="28" width="32" height="2.4" rx="1.2" fill="#dcdce0"/><rect x="9" y="34" width="22" height="2.4" rx="1.2" fill="#dcdce0"/>
      <rect x="6" y="44" width="40" height="13" rx="3" fill="${c}"/><text x="26" y="53.6" text-anchor="middle" font-size="8.5" font-weight="700" fill="#fff" font-family="-apple-system,sans-serif">${label}</text></svg>`;
  }
  function makeFile(name, x, y) {
    const ext = name.split('.').pop().toLowerCase();
    const d = document.createElement('div'); d.className = 'fileicon';
    d.innerHTML = `<div class="pg">${fileSVG(ext)}</div><div class="nm">${name}</div>`;
    d.style.left = x + 'px'; d.style.top = y + 'px'; return d;
  }

  // ---------- 휠 데이터(앱의 WheelLayout·WheelConfig 기본값) ----------
  const K = (t, ic, sub, extra) => Object.assign({ t, ic, sub }, extra || {});
  const W = {
    photo: {
      convert: [
        K('JPG', 'photo', null, { kids: [K(['웹용', 'Web'], 'globe', ['웹에 올리기 좋은 크기', 'Sized for the web']), K(['클라이언트 샘플', 'Client sample'], 'person'), K(['미리보기', 'Preview'], 'eye')] }),
        K('PDF', 'doc', null, { kids: [K(['그냥 PDF', 'Plain PDF'], 'doc'), K(['글자 넣은 PDF', 'Searchable PDF'], 'text', ['사진 속 글자를 찾을 수 있게', 'Text you can search']), K(['벡터 PDF', 'Vector PDF'], 'vector', ['로고·선화', 'Logos · line art']), K(['벡터 SVG', 'Vector SVG'], 'vector', ['로고·선화', 'Logos · line art'])] }),
        K('TXT', 'text', null, { kids: [K(['OCR 텍스트', 'OCR text'], 'text', ['사진 속 글자만 뽑기', 'Pull out the text']), K(['AI 오타수정', 'AI typo fix'], 'sparkles', ['뽑은 글의 오타를 AI가 고쳐요', 'AI fixes OCR mistakes'])] }),
        K(['형식', 'Format'], 'format', null, { kids: ['PNG', 'HEIC', 'AVIF', 'TIFF', 'PSD'].map(f => K(f, 'photo')) }),
      ],
      tools: [
        K(['편집', 'Edit'], 'crop', ['자르기·회전·보정', 'Crop · rotate · adjust']),
        K(['현상', 'Develop'], 'aperture', null, { link: 'developing.html', kids: [K(['자연스럽게', 'Natural'], 'filters'), K(['따뜻한 필름', 'Warm Film'], 'filters'), K(['흑백', 'B&W'], 'bw'), K('…', 'sliders', ['Hanlabong Developing에서 슬라이더로', 'Fine-tune in Hanlabong Developing'])] }),
        K(['회전', 'Rotate'], 'rotate', null, { kids: [K(['시계 90°', 'Right 90°'], 'rotate'), K(['반시계 90°', 'Left 90°'], 'rotate'), K('180°', 'rotate')] }),
        K(['반전', 'Flip'], 'flip', null, { kids: [K(['좌우', 'Horizontal'], 'flip'), K(['상하', 'Vertical'], 'flip')] }),
        K(['용량 줄이기', 'Shrink'], 'shrink', null, { kids: [K(['크기 그대로', 'Same size'], 'shrink'), K(['2MB 이하', '< 2 MB'], 'shrink'), K(['500KB 이하', '< 500 KB'], 'shrink')] }),
      ],
    },
    pdf: {
      convert: [K('Word', 'doc'), K(['텍스트', 'Text'], 'text', null, { kids: [K('TXT', 'text'), K('Markdown', 'text')] }), K(['이미지', 'Image'], 'photo', null, { kids: [K('JPG', 'photo'), K('PNG', 'photo')] }),
        K('PPT', 'slides'), K('Excel', 'table'), K('EPUB', 'book'), K(['기타', 'More'], 'more', null, { kids: [K('HTML', 'globe'), K('RTF', 'doc'), K('ODT', 'doc')] }), K(['한글', 'Hangul'], 'doc', ['표·쪽 나눔을 살려서 HWPX로', 'To HWPX, tables and pages kept'])],
      tools: [K(['편집', 'Edit'], 'pages', ['쪽 순서·돌리기·빼기·추가', 'Reorder · rotate · remove · add pages']), K(['글자 넣기', 'Add text'], 'textadd', ['스캔 PDF를 검색되게', 'Make a scan searchable']),
        K('WordPro', 'richtext', ['PDF·워드·한글 문서 보기와 편집', 'View and edit PDF, Word, Hangul'], { link: 'wordpro.html' }), K('What is it?', 'question', ['AI가 읽고 요약해요', 'AI reads and summarizes'], { link: 'index.html#ai' })],
    },
    doc: {
      convert: [K('PDF', 'doc'), K('Word', 'doc'), K(['텍스트', 'Text'], 'text', null, { kids: [K('TXT', 'text'), K('Markdown', 'text')] }), K('HTML', 'globe'), K('EPUB', 'book'), K(['기타', 'More'], 'more', null, { kids: [K(['한글', 'Hangul'], 'doc'), K('RTF', 'doc'), K('ODT', 'doc')] })],
      tools: [K('What is it?', 'question', ['AI가 읽고 요약해요', 'AI reads and summarizes'], { link: 'index.html#ai' }), K('WordPro', 'richtext', ['PDF·워드·한글 문서 보기와 편집', 'View and edit PDF, Word, Hangul'], { link: 'wordpro.html' })],
    },
    video: {
      convert: [K('MP4', 'film', null, { kids: ['1080p', 'HEVC', '720p', '480p'].map(f => K(f, 'film')) }), K('MOV', 'film'), K('MKV', 'film'), K('WebM', 'film'), K('AVI', 'film'), K('WMV', 'film'), K('GIF', 'gif'),
        K(['소리', 'Audio'], 'music', null, { kids: [K('MP3', 'music'), K('M4A', 'music')] })],
      tools: [K(['편집', 'Edit'], 'scissors', ['구간 자르기·소리 끄기', 'Trim · mute']), K(['소리 끄기', 'Mute'], 'mute'), K(['용량 줄이기', 'Shrink'], 'shrink')],
    },
  };
  const ACTIONS = [K('AirDrop', 'airdrop', ['근처 애플 기기로 보내요', 'Send to a nearby Apple device']), K(['띄워두기', 'Float'], 'pin', ['화면 위에 띄워두고 나중에 끌어 쓰기', 'Keep it on screen, drag it out later']),
    K(['복사', 'Copy'], 'copy', null, { kids: [K(['다운로드', 'Downloads'], 'folder', ['~/Downloads']), K(['폴더 고르기…', 'Choose folder…'], 'folder')] }),
    K(['이동', 'Move'], 'folder', null, { kids: [K(['데스크탑', 'Desktop'], 'folder', ['~/Desktop']), K(['폴더 고르기…', 'Choose folder…'], 'folder')] }),
    K(['경로 복사', 'Copy path'], 'link', ['파일 위치를 글자로 복사해요', 'Copies the file location as text']), K(['터미널', 'Terminal'], 'terminal', ['이 폴더에서 터미널을 열어요', 'Opens Terminal in this folder'])];
  const KIND_TITLE = { photo: ['사진 휠', 'Photo wheel'], pdf: ['PDF 휠', 'PDF wheel'], doc: ['글 휠', 'Text wheel'], video: ['영상 휠', 'Video wheel'] };
  const MODE = { convert: { key: '⇧', t: ['변환', 'Convert'] }, tools: { key: '⌘', t: ['도구', 'Tools'] }, actions: { key: '⌃', t: ['동작', 'Actions'] } };
  function layoutOf(kind, mode) { const s = mode === 'actions' ? ACTIONS : W[kind][mode]; const a = Array(8).fill(null); s.forEach((x, i) => a[i] = x); return a; }

  // ---------- 휠 그리기(앱의 WheelGeometry 값 그대로: 칸 8개, 안 50·밖 140, 2단계 150~222) ----------
  const G = { C: 242, ri: 50, ro: 140, gap: 5, slot: 45, cri: 150, cro: 222, cw: 38, cg: 5 };
  const P = (r, d) => { const a = d * Math.PI / 180; return [G.C + r * Math.sin(a), G.C - r * Math.cos(a)]; };
  function petal(ri, ro, s, e, cr = 11) {
    const sweep = (e - s) * Math.PI / 180, r = Math.max(0, Math.min(cr, (ro - ri) / 2 - 1, ri * sweep / 2 - 1));
    const dO = r / ro * 180 / Math.PI, dI = r / ri * 180 / Math.PI, f = p => p.map(n => n.toFixed(1)).join(' ');
    const arc = (rad, a, b) => { let o = ''; const n = Math.max(2, Math.ceil(Math.abs(b - a) / 1.5)); for (let i = 1; i <= n; i++) o += ' L' + f(P(rad, a + (b - a) * i / n)); return o; };
    return `M${f(P(ro, s + dO))}${arc(ro, s + dO, e - dO)} Q${f(P(ro, e))} ${f(P(ro - r, e))} L${f(P(ri + r, e))} Q${f(P(ri, e))} ${f(P(ri, e - dI))}${arc(ri, e - dI, s + dI)} Q${f(P(ri, s))} ${f(P(ri + r, s))} L${f(P(ro - r, s))} Q${f(P(ro, s))} ${f(P(ro, s + dO))}Z`;
  }
  const slotAngles = i => [i * G.slot - G.slot / 2 + G.gap / 2, i * G.slot + G.slot / 2 - G.gap / 2];
  function childAngles(parent, i, n) { const pitch = G.cw + G.cg, span = (n - 1) * pitch, mid = parent * G.slot - span / 2 + i * pitch; return [mid - G.cw / 2, mid + G.cw / 2]; }
  function label(item, deg, r, small) {
    const [x, y] = P(r, deg), sz = small ? 16 : 18, s = sz / 24;
    return `<g class="lb${small ? ' small' : ''}"><g transform="translate(${(x - sz / 2).toFixed(1)} ${(y - sz + 1).toFixed(1)}) scale(${s})"><path d="${IC[item.ic] || IC.file}"/></g><text x="${x.toFixed(1)}" y="${(y + 15).toFixed(1)}">${tt(item.t)}</text></g>`;
  }
  // st: { mode, kind, hover:{slot,child}, expanded, center:'idle'|'done' }
  function wheelSVG(slots, st) {
    let out = '';
    slots.forEach((it, i) => {
      const [s, e] = slotAngles(i), d = petal(G.ri, G.ro, s, e);
      const hov = st.hover && st.hover.slot === i && st.hover.child == null;
      let hi = 0; if (it) { if (!it.kids) hi = hov ? .42 : 0; else hi = (hov || st.expanded === i) ? .26 : 0; }
      if (st.committed && st.committed.slot === i && st.committed.child == null) hi = .42;
      out += `<path class="pet${it ? '' : ' empty'}" d="${d}" data-slot="${i}"/>`;
      if (hi) out += `<path class="hi" d="${d}" style="opacity:${hi / .42}"/>`;
      if (it) out += label(it, i * G.slot, (G.ri + G.ro) / 2);
    });
    // 2단계 링
    let ring = '';
    const ex = st.expanded, par = ex != null ? slots[ex] : null;
    if (par && par.kids) par.kids.forEach((k, j) => {
      const [s, e] = childAngles(ex, j, par.kids.length), d = petal(G.cri, G.cro, s, e);
      const on = st.hover && st.hover.slot === ex && st.hover.child === j;
      ring += `<path class="pet" d="${d}" data-slot="${ex}" data-child="${j}"/>${on ? `<path class="hi" d="${d}"/>` : ''}${label(k, (s + e) / 2, (G.cri + G.cro) / 2, true)}`;
    });
    // 가운데
    let c = `<circle class="ctr" cx="${G.C}" cy="${G.C}" r="${G.ri - 6}"/>`;
    const hovItem = st.hover ? (st.hover.child != null ? slots[st.hover.slot]?.kids?.[st.hover.child] : slots[st.hover.slot]) : null;
    if (st.center === 'done') c += `<path d="M228 240l9 9 18-20" fill="none" stroke="#1d1d1f" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 -6)"/><text class="ct s" x="${G.C}" y="${G.C + 20}">${T('1개', '1 done')}</text>`;
    else if (hovItem) {
      c += `<text class="ct" x="${G.C}" y="${G.C + (hovItem.sub ? -2 : 4)}" style="font-size:12px">${tt(hovItem.t)}</text>`;
      if (hovItem.sub) wrap(tt(hovItem.sub), 11).slice(0, 3).forEach((ln, i) => { c += `<text class="ct s" x="${G.C}" y="${G.C + 11 + i * 10}">${ln}</text>`; });
    } else {
      c += `<text class="ct" x="${G.C}" y="${G.C - 8}">${tt(MODE[st.mode].t)}</text>`;
      c += ['⇧', '⌘', '⌃'].map((k, i) => `<text class="ct k${k === MODE[st.mode].key ? ' b' : ''}" x="${G.C - 16 + i * 16}" y="${G.C + 8}">${k}</text>`).join('');
      c += `<text class="ct s" x="${G.C}" y="${G.C + 22}">${T('칸에 놓기', 'Drop on a slot')}</text>`;
    }
    return `${out}<g class="ring2${ring ? '' : ' off'}">${ring}</g>${c}`;
  }
  function wrap(s, n) { const out = []; let line = ''; for (const w of s.split(' ')) { if ((line + ' ' + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); } if (line) out.push(line); return out; }
  function wheelEl() { const d = document.createElement('div'); d.className = 'hbwheel'; d.innerHTML = '<div class="disk"></div><svg viewBox="0 0 484 484"></svg>'; return d; }
  // 휠 위의 점 → 칸
  function hit(slots, x, y, expanded) {
    const dx = x - G.C, dy = y - G.C, r = Math.hypot(dx, dy); let deg = Math.atan2(dx, -dy) * 180 / Math.PI; if (deg < 0) deg += 360;
    const dist = (a, b) => { const d = Math.abs(((a - b) % 360 + 540) % 360 - 180); return d; };
    if (expanded != null && slots[expanded]?.kids && r >= G.cri && r <= G.cro) {
      const n = slots[expanded].kids.length;
      for (let j = 0; j < n; j++) { const [s, e] = childAngles(expanded, j, n); if (dist(deg, (s + e) / 2) <= G.cw / 2) return { slot: expanded, child: j }; }
    }
    if (r >= G.ri && r <= G.ro) { const i = Math.round(deg / G.slot) % 8; if (dist(deg, i * G.slot) <= G.slot / 2 - G.gap / 2) return { slot: i }; }
    return null;
  }

  // ---------- 장면 1: 파인더에서 휠(메인·휠 페이지) ----------
  // 무대 940×540, 파인더 내용 칸은 (184, 52)부터
  function finder(root, folder) {
    root.innerHTML = `<div class="mac finder">
      <div class="lights"><i></i><i></i><i></i></div>
      <div class="side"><h6 data-ko>즐겨찾기</h6><h6 data-en>Favorites</h6>
        <div>${icon('airdrop')}AirDrop</div><div>${icon('folder')}<span data-ko>응용 프로그램</span><span data-en>Applications</span></div>
        <div>${icon('folder')}<span data-ko>데스크탑</span><span data-en>Desktop</span></div><div class="on">${icon('folder')}<span data-ko>다운로드</span><span data-en>Downloads</span></div>
        <div>${icon('folder')}<span data-ko>문서</span><span data-en>Documents</span></div><h6 data-ko>위치</h6><h6 data-en>Locations</h6><div>${icon('folder')}iCloud Drive</div></div>
      <div class="head"><span class="nav">‹ ›</span>${folder}</div>
      <div class="area"></div></div>
      <div class="cur">${CURSOR}</div><div class="keycap"></div><div class="toast2"></div>`;
  }
  // rounds: [{ file, key, mode, kind, slot, child, out }]
  function wheelScene(box, cfg) {
    const stage = box.querySelector('.stage');
    finder(stage, tt(cfg.folder || ['다운로드', 'Downloads']));
    const area = stage.querySelector('.area'), cur = stage.querySelector('.cur'), cap = stage.querySelector('.keycap'), toast = stage.querySelector('.toast2');
    const steps = box.querySelector('.steps');
    const AX = 184, AY = 52;
    const files = {};
    const place = () => { area.innerHTML = ''; cfg.files.forEach(([n, x, y]) => { const f = makeFile(n, x, y); area.append(f); files[n] = f; }); };
    let wheel = wheelEl(); stage.append(wheel);
    moveCur(cur, 700, 120, 0);
    runWhenVisible(box, async w => {
      place();
      for (let ri = 0; ri < cfg.rounds.length; ri++) {
        const r = cfg.rounds[ri];
        if (steps) [...steps.children].forEach((s, k) => s.classList.toggle('on', k === ri));
        const f = files[r.file], fx = AX + parseFloat(f.style.left) + 48, fy = AY + parseFloat(f.style.top) + 32;
        moveCur(cur, fx, fy, 700); await w(800);
        $$('.fileicon', area).forEach(e => e.classList.remove('sel')); f.classList.add('sel'); await w(250);
        // 끌기 시작: 반투명 아이콘이 커서를 따라온다
        const g = makeFile(r.file, 0, 0); g.classList.add('ghost'); stage.append(g); f.classList.add('lift');
        // 잡은 점(파일 아이콘 안의 커서 위치)을 그대로 유지해서, 원래 아이콘 자리에서 출발해 커서와 같이 움직인다
        const gx = fx - (AX + parseFloat(f.style.left)), gy = fy - (AY + parseFloat(f.style.top));
        const follow = ms => { g.style.transition = ms ? `left ${ms}ms cubic-bezier(.45,.05,.3,1), top ${ms}ms cubic-bezier(.45,.05,.3,1)` : 'none'; g.style.left = (cur._x - gx) + 'px'; g.style.top = (cur._y - gy) + 'px'; };
        follow(0); g.offsetWidth; // 출발점을 먼저 그리게 해야 순간이동하지 않는다
        const cx = r.at ? r.at[0] : 560, cy = r.at ? r.at[1] : 292;
        moveCur(cur, cx, cy, 900); follow(900); await w(1000);
        // 키 → 휠
        key(cap, [r.key]); await w(250);
        const slots = layoutOf(r.kind, r.mode), st = { mode: r.mode, kind: r.kind, hover: null, expanded: null, center: 'idle' };
        const svg = wheel.querySelector('svg'), draw = () => { svg.innerHTML = wheelSVG(slots, st); };
        wheel.style.left = cx + 'px'; wheel.style.top = cy + 'px'; draw(); wheel.classList.add('on'); await w(700);
        // 칸으로
        const [px, py] = P((G.ri + G.ro) / 2, r.slot * G.slot);
        moveCur(cur, cx + px - G.C, cy + py - G.C, 650); follow(650); await w(380);
        st.hover = { slot: r.slot }; if (slots[r.slot].kids) st.expanded = r.slot; draw(); await w(700);
        if (r.child != null) {
          const n = slots[r.slot].kids.length, [s, e] = childAngles(r.slot, r.child, n), [qx, qy] = P((G.cri + G.cro) / 2, (s + e) / 2);
          moveCur(cur, cx + qx - G.C, cy + qy - G.C, 600); follow(600); await w(420);
          st.hover = { slot: r.slot, child: r.child }; draw(); await w(700);
        }
        // 놓기
        key(cap, [r.key], false); g.remove(); f.classList.remove('lift');
        st.committed = st.hover; st.center = 'done'; draw(); await w(750);
        wheel.classList.remove('on'); await w(250);
        st.committed = null;
        if (r.out) { const [n, x, y] = r.out; const nf = makeFile(n, x, y); nf.classList.add('new'); area.append(nf); files[n] = nf; $$('.fileicon', area).forEach(e => e.classList.remove('sel')); nf.classList.add('sel'); }
        if (r.remove) { f.style.opacity = '0'; }
        if (r.toast) { toast.textContent = tt(r.toast); toast.classList.add('on'); }
        moveCur(cur, cur._x + 40, cur._y + 60, 600);
        await w(1700); toast.classList.remove('on'); await w(300);
      }
      await w(600);
    });
  }

  // ---------- 장면 2: 휠 살펴보기(직접) ----------
  function explorer(box) {
    const board = box.querySelector('.board'), info = box.querySelector('.info');
    const wheel = wheelEl(); board.append(wheel); const svg = wheel.querySelector('svg');
    const fixedMode = box.dataset.mode;
    let kind = box.dataset.kind || 'photo', mode = fixedMode || 'convert';
    const st = { mode, hover: null, expanded: null, center: 'idle' };
    const kinds = box.querySelector('.kinds');
    const slots = () => layoutOf(kind, mode);
    function draw() { st.mode = mode; svg.innerHTML = wheelSVG(slots(), st); describe(); }
    function describe() {
      const s = slots(), h = st.hover; const it = h ? (h.child != null ? s[h.slot].kids[h.child] : s[h.slot]) : null;
      if (it) {
        const more = it.link ? ` <a href="${it.link}">${T('더 알아보기 →', 'Learn more →')}</a>` : '';
        info.innerHTML = `<b>${tt(it.t)}</b>${it.sub ? tt(it.sub) : (it.kids ? T('위에 올리면 바깥에 칸이 더 펼쳐져요.', 'Hover to open more slots outside.') : T('이 칸에 놓으면 원본 옆에 새 파일이 생겨요.', 'Drop here and the new file appears beside the original.'))}${more}` +
          (it.kids ? `<ul>${it.kids.map(k => `<li>${tt(k.t)}${k.sub ? ' · ' + tt(k.sub) : ''}</li>`).join('')}</ul>` : '');
      } else {
        const title = mode === 'actions' ? T('동작 휠', 'Actions wheel') : tt(KIND_TITLE[kind]) + ' · ' + tt(MODE[mode].t);
        info.innerHTML = `<b>${title}</b>${T('칸 위에 마우스를 올려 봐요. 휴대폰이면 눌러 봐요.', 'Hover a slot. On a phone, tap it.')}<ul>${s.filter(Boolean).map(x => `<li>${tt(x.t)}${x.kids ? ' (' + x.kids.length + ')' : ''}</li>`).join('')}</ul>`;
      }
    }
    if (kinds) kinds.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k; $$('button', kinds).forEach(x => x.setAttribute('aria-pressed', x === b)); st.hover = null; st.expanded = null; draw(); });
    const pt = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 484, (e.clientY - r.top) / r.height * 484]; };
    function onMove(e) {
      const [x, y] = pt(e), h = hit(slots(), x, y, st.expanded);
      const s = slots();
      if (h && !s[h.slot]) { st.hover = null; }
      else if (h) { st.hover = h; if (h.child == null) st.expanded = s[h.slot].kids ? h.slot : null; }
      else if (Math.hypot(x - G.C, y - G.C) < G.ri) { st.hover = null; st.expanded = null; }
      else if (!(st.expanded != null && Math.hypot(x - G.C, y - G.C) > G.ro)) st.hover = null;
      draw();
    }
    svg.addEventListener('pointermove', onMove);
    svg.addEventListener('pointerdown', onMove);
    board.addEventListener('pointerleave', () => { st.hover = null; st.expanded = null; draw(); });
    langListeners.push(draw);
    draw();
  }

  // ---------- 장면 3: 글자 팝업(드래그에딧) ----------
  const SKILLS = [['문장마다 줄바꿈', 'Line break per sentence', 'tidy'], ['한 줄로 합치기', 'Join into one line', 'join'], ['공백·빈 줄 정리', 'Tidy spaces & blank lines', 'tidy'],
    ['줄마다 글머리표', 'Bullet every line', 'bullet'], ['대문자로', 'UPPERCASE', 'upper'], ['소문자로', 'lowercase', 'lower']];
  function popHTML() {
    return `<div class="hpop"><div class="pin"><span class="chip"><i></i>gemma4</span><span class="q"></span><span class="ai">⏎ AI</span></div><div class="pv"></div>
      <div class="list">${SKILLS.map((s, i) => `<div>${icon(s[2])}<span>${T(s[0], s[1])}</span><kbd>⌘${i + 1}</kbd></div>`).join('')}</div>
      <div class="think"><span class="orb"></span><div><b class="tw"></b><span>${T('잠깐만…', 'One moment…')}</span></div></div></div>`;
  }
  function popScene(box, kind) {
    const stage = box.querySelector('.stage'), steps = box.querySelector('.steps');
    const stepOn = i => steps && [...steps.children].forEach((s, k) => s.classList.toggle('on', k === i));
    runWhenVisible(box, async w => {
      const D = kind === 'ocr' ? OCR() : MAIL();
      stage.innerHTML = D.html + `<div class="cur">${CURSOR}</div><div class="keycap"></div><div class="toast2"></div>` + popHTML();
      const cur = $('.cur', stage), cap = $('.keycap', stage), pop = $('.hpop', stage), q = $('.q', pop), pv = $('.pv', pop), rows = $$('.list > div', pop);
      const doc = $('.doc', stage), sel = $('.sel', stage);
      q.textContent = T('요청하거나 “…스킬 만들어줘”', 'Ask anything, or “make a skill that…”');
      stepOn(0);
      // 글자 고르기
      const r0 = sel.getClientRects(), sr = stage.getBoundingClientRect(), sc = sr.width / stage.offsetWidth;
      const first = r0[0], last = r0[r0.length - 1];
      const X = v => (v - sr.left) / sc, Y = v => (v - sr.top) / sc;
      moveCur(cur, X(first.left) + 1, Y(first.top) + 6, 0); await w(700);
      moveCur(cur, X(last.right), Y(last.bottom) - 6, 1100); await w(200);
      sel.classList.add('on'); await w(1100);
      stepOn(1); key(cap, ['⌥', 'Space']); await w(500);
      pv.textContent = sel.textContent.replace(/\n/g, ' ');
      pop.style.left = Math.min(X(first.left) - 8, 940 - 380) + 'px'; pop.style.top = Math.min(Y(last.bottom) + 10, 650 - 400) + 'px';
      pop.classList.add('on'); key(cap, ['⌥', 'Space'], false); await w(900);
      if (kind === 'ocr') {
        stepOn(2);
        let hot = 0; rows[hot].classList.add('hot'); await w(500);
        key(cap, ['↓']); hot = 1; rows.forEach((r, i) => r.classList.toggle('hot', i === hot)); await w(600); key(cap, ['↓'], false); await w(300);
        key(cap, ['⏎']); await w(400); key(cap, ['⏎'], false);
        pop.classList.remove('on'); await w(250);
        sel.classList.remove('on'); sel.textContent = D.after; sel.classList.add('done'); stepOn(3); await w(500);
      } else {
        stepOn(2); q.innerHTML = ''; await w(300);
        await typeText(q, T('맞춤법 고치고 교수님께 보내게 정중하게', 'Fix spelling and make it polite for my professor'), w, 55);
        await w(400); key(cap, ['⏎']); await w(300); key(cap, ['⏎'], false);
        pop.classList.add('busy'); $('.tw', pop).textContent = T('gemma4가 쓰는 중', 'gemma4 is writing'); await w(1800);
        pop.classList.remove('on'); await w(200); pop.classList.remove('busy');
        stepOn(3); sel.classList.remove('on'); sel.classList.add('done'); sel.textContent = '';
        for (let i = 1; i <= D.after.length; i++) { sel.textContent = D.after.slice(0, i); await w(22); }
        await w(400);
      }
      moveCur(cur, cur._x + 30, cur._y + 40, 500);
      await w(2600);
    });
  }
  function OCR() {
    const before = T('인지 부조화 이론은 사람이 자신의\n믿음과 행동이 서로 맞지 않을 때\n불편함을 느끼고, 이를 줄이기 위해\n믿음이나 행동 중 하나를 바꾸려\n한다는 이론이다.',
      'Cognitive dissonance theory says that\nwhen our beliefs and actions do not\nmatch, we feel uncomfortable and try\nto change either the belief or the\naction to reduce it.');
    const after = before.replace(/\n/g, ' ');
    return { after, html: `<div class="mac notes"><div class="lights"><i></i><i></i><i></i></div>
      <div class="side"><div class="on"><b>${T('사회심리학 3주차', 'Social Psych · Week 3')}</b>${T('스캔한 교재에서 복사', 'Copied from a scanned book')}</div><div><b>${T('통계 과제 메모', 'Stats notes')}</b>${T('어제', 'Yesterday')}</div><div><b>${T('장학금 서류 목록', 'Scholarship checklist')}</b>${T('월요일', 'Monday')}</div></div>
      <div class="doc"><h4>${T('사회심리학 3주차', 'Social Psych · Week 3')}</h4><span class="sel">${before}</span>\n\n${T('→ 기말 서술형에 나옴 (교재 52쪽)', '→ On the final (textbook p.52)')}</div></div>` };
  }
  function MAIL() {
    const before = T('교수님 안녕하세요 저 심리학과 20학번 김한라 인데요\n과제 재출 기한이 언제 까지인지 궁굼해서 연락드려요\n혹시 하루만 늦게 내도 되나요??',
      'hi professor its Hanla from psych, class of 20\ni was wondering when the asignment is due\ncan i turn it in one day late??');
    const after = T('교수님, 안녕하세요. 심리학과 20학번 김한라입니다.\n과제 제출 기한이 언제까지인지 여쭙고자 연락드립니다.\n혹시 하루 늦게 제출해도 괜찮을지 조심스럽게 여쭤봅니다.\n감사합니다.',
      'Dear Professor Kim,\nThis is Hanla Kim from Psychology (class of 2020).\nCould you let me know when the assignment is due?\nIf possible, may I submit it one day late?\nThank you.');
    return { after, html: `<div class="mac mail"><div class="hd"><div class="lights"><i></i><i></i><i></i></div><div class="send"><svg viewBox="0 0 24 24"><path d="${IC.arrowup}"/></svg></div></div>
      <div class="row" style="top:60px">${T('받는 사람:', 'To:')} <span class="to">${T('김교수님', 'Prof. Kim')}</span></div>
      <div class="row" style="top:96px">${T('제목:', 'Subject:')} <b>${T('과제 제출 기한 문의', 'Question about the assignment')}</b></div>
      <div class="doc"><span class="sel">${before}</span></div></div>` };
  }

  // ---------- 장면 4: WordPro 보기(목차·말로 이동) ----------
  function railHTML() { return `<div class="rail"><i data-r="toc">${icon('list')}</i><i>${icon('search')}</i><hr><i>${icon('plus')}</i><i>${icon('minus')}</i><hr><i>${icon('expand')}</i></div>`; }
  function wpViewer(box) {
    const stage = box.querySelector('.stage'), steps = box.querySelector('.steps');
    const stepOn = i => steps && [...steps.children].forEach((s, k) => s.classList.toggle('on', k === i));
    const TOC = () => [[T('01 실천 윤리', '01 Applied ethics'), 4], [T('› 기본 문제', '› Basics'), 6, 1], [T('› 실전 문제', '› Practice'), 18, 1], [T('02 생명 윤리', '02 Bioethics'), 32], [T('03 사회 윤리', '03 Social ethics'), 58],
      [T('…', '…'), ''], [T('09 사회 정의와 윤리', '09 Social justice'), 176], [T('해설 · 01~09단원', 'Answers · Units 1–9'), 200], [T('› 09단원 해설', '› Unit 9 answers'), 212, 1]];
    function page(title, meta, no, ans) {
      const qs = ans ? [1, 2, 3, 4].map(n => `<div class="q"><b>${n + 8}.</b>${T('정답', 'Answer')} ③ · <span style="color:#777">${T('롤스는 최소 수혜자에게 가장 큰 이익이 돌아가야 한다고 본다…', 'Rawls holds that the least advantaged should benefit most…')}</span></div><div class="ln" style="width:92%"></div><div class="ln" style="width:70%"></div>`).join('')
        : [1, 2, 3].map(n => `<div class="q"><b>${n}.</b>${T('다음 사상가의 입장으로 옳은 것은?', 'Which statement matches this thinker?')}</div><div class="box"><div class="ln" style="width:94%"></div><div class="ln" style="width:80%"></div></div><div class="ln" style="width:60%"></div><div class="ln" style="width:66%"></div>`).join('');
      return `<h5>${title}</h5><div class="meta">${meta}</div>${qs}<div class="pno">${no}</div>`;
    }
    runWhenVisible(box, async w => {
      stage.innerHTML = `<div class="mac dark wp"><div class="lights"><i></i><i></i><i></i></div><div class="canvas"><div class="paper"></div></div>${railHTML()}
        <div class="badge">PDF · 4 / 248</div><div class="backbtn"></div>
        <div class="toc"><h6>${T('목차', 'Contents')}</h6><div class="st"><span class="orb" style="width:14px;height:14px"></span><span class="sx"></span></div><div class="bar"><i></i></div><div class="its"></div></div>
        <div class="areply"></div>
        <div class="abar"><span class="orb"></span><span class="tx"></span><span class="snd"><svg viewBox="0 0 24 24"><path d="${IC.arrowup}"/></svg></span></div></div>
        <div class="cur">${CURSOR}</div><div class="keycap"></div>`;
      const paper = $('.paper', stage), cur = $('.cur', stage), toc = $('.toc', stage), its = $('.its', toc), bar = $('.bar i', toc), sx = $('.sx', toc);
      const tx = $('.tx', stage), abar = $('.abar', stage), badge = $('.badge', stage), back = $('.backbtn', stage), reply = $('.areply', stage), railToc = $('[data-r="toc"]', stage);
      paper.innerHTML = page(T('01 실천 윤리 · 기본 문제', '01 Applied ethics · Basics'), T('생활과 윤리 문제집', 'Ethics workbook'), 4);
      tx.textContent = T('AI에게 부탁하기 · 예: 이 쪽 요약해줘, 해설로 가줘', 'Ask AI · e.g. summarize this page, go to the answers');
      moveCur(cur, 640, 420, 0);
      stepOn(0); await w(1600);
      // 목차
      stepOn(1); moveCur(cur, 896, 66, 900); await w(1000); railToc.classList.add('on'); toc.classList.add('on');
      sx.textContent = T('AI가 읽는 중…', 'AI is reading…'); bar.style.width = '0';
      for (let p = 0; p <= 100; p += 10) { bar.style.width = p + '%'; await w(110); }
      sx.textContent = T('AI가 나눈 파트', 'Parts (AI)');
      its.innerHTML = TOC().map(([t, p, sub]) => `<div class="it${sub ? ' sub' : ''}"><span>${t}</span><em>${p ? T(p + '쪽', 'p.' + p) : ''}</em></div>`).join('');
      for (const it of $$('.it', its)) { it.classList.add('in'); await w(140); }
      await w(1400); toc.classList.remove('on'); railToc.classList.remove('on');
      // 말로 이동
      stepOn(2); moveCur(cur, 470, 488, 800); await w(900); tx.textContent = '';
      await typeText(tx, T('9단원 해설로 가줘', 'Go to the Unit 9 answers'), w, 70); await w(400);
      abar.classList.add('busy'); tx.classList.remove('typed'); tx.textContent = T('AI가 읽는 중…', 'AI is reading…'); await w(1300);
      paper.style.transform = 'translateY(-30px)'; paper.style.opacity = '0'; await w(380);
      paper.innerHTML = page(T('09 사회 정의와 윤리 · 해설', '09 Social justice · Answers'), T('생활과 윤리 문제집 · 해설', 'Ethics workbook · Answers'), 212, true);
      paper.style.transition = 'none'; paper.style.transform = 'translateY(30px)'; paper.offsetHeight; paper.style.transition = ''; paper.style.transform = ''; paper.style.opacity = '1';
      abar.classList.remove('busy'); tx.textContent = T('AI에게 부탁하기 · 예: 이 쪽 요약해줘, 해설로 가줘', 'Ask AI · e.g. summarize this page, go to the answers');
      badge.textContent = 'PDF · 212 / 248'; back.textContent = '← ' + T('4쪽으로', 'Back to p.4'); back.classList.add('on');
      reply.textContent = T('9단원 해설(212쪽)로 옮겼어요. 풀던 4쪽은 위 단추나 ⌘[ 로 돌아가요.', 'Moved to the Unit 9 answers (p.212). Use the button above or ⌘[ to go back to p.4.'); reply.classList.add('on');
      await w(3400); reply.classList.remove('on'); back.classList.remove('on'); await w(400);
      paper.style.opacity = '0'; await w(400); paper.style.opacity = '1';
    });
  }

  // ---------- 장면 5: WordPro ⌘E 편집(신청서 채우기) ----------
  function wpEditor(box) {
    const stage = box.querySelector('.stage'), steps = box.querySelector('.steps');
    const stepOn = i => steps && [...steps.children].forEach((s, k) => s.classList.toggle('on', k === i));
    const FIELDS = () => [[T('성명', 'Name'), T('김한라', 'Hanla Kim')], [T('학번', 'Student ID'), '20201234'], [T('학과', 'Major'), T('심리학과', 'Psychology')], [T('연락처', 'Phone'), '010-1234-5678'], [T('주소', 'Address'), T('제주시 아라동 대학로 102', '102 Daehak-ro, Jeju')]];
    runWhenVisible(box, async w => {
      stage.innerHTML = `<div class="mac dark wp"><div class="lights"><i></i><i></i><i></i></div>
        <div class="top"><span>${T('2026 장학금 신청서.hwp', '2026 Scholarship form.hwp')}</span><span class="dot"></span></div>
        <div class="tools"><span class="dd">${T('함초롬바탕', 'Hamchorom Batang')}</span><span class="dd">10</span><span class="sp"></span><span class="ib">B</span><span class="ib" style="font-style:italic">I</span><span class="ib" style="color:#ffb347">A</span><span class="sp"></span><span class="ib">${icon('align')}</span><span class="ib">${icon('bullet')}</span><span class="ib">${icon('table')}</span><span class="sp"></span><span class="dd">${T('넣기', 'Insert')}</span><span class="dd">${T('빈칸 채우기 · 내 정보', 'Fill in · my info')}</span></div>
        <div class="sidep"><h6>${T('목차', 'Contents')}</h6><div class="on">${T('1. 신청인 정보', '1. Applicant')}</div><div>${T('2. 신청 사유', '2. Reason')}</div><div>${T('3. 서약', '3. Pledge')}</div></div>
        <div class="canvas"><div class="paper"><h5 style="text-align:center">${T('2026학년도 1학기 교내 장학금 신청서', '2026 Spring Scholarship Application')}</h5><div class="meta" style="text-align:center">${T('학생지원팀', 'Student Affairs')}</div>
          <table class="form">${FIELDS().map(([l]) => `<tr><td class="l">${l}</td><td class="f blank"><span class="fill"></span></td></tr>`).join('')}
          <tr><td class="l">${T('신청 사유', 'Reason')}</td><td style="height:54px;color:#555">${T('가계 곤란으로 학업 지속에 어려움이 있어 신청합니다.', 'Applying due to financial hardship.')}</td></tr>
          <tr><td class="l">${T('서명', 'Signature')}</td><td class="f"><svg class="sign" viewBox="0 0 160 30"><path d="M6 22c8-14 14-14 12-2s10-12 16-10-4 12 6 10 8-14 14-12 2 10 10 8 14-6 20-4 10 4 22 2"/></svg></td></tr></table>
          <div class="pno">1 / 2</div></div></div>${railHTML()}<div class="badge">${T('한글', 'Hangul')} · 1 / 2</div>
        <div class="abar"><span class="orb"></span><span class="tx"></span><span class="snd"><svg viewBox="0 0 24 24"><path d="${IC.arrowup}"/></svg></span></div>
        <div class="status"><span>${T('문단 18 · 표 1', '18 paragraphs · 1 table')}</span><span>1 / 2${T('쪽', '')}</span></div></div>
        <div class="cur">${CURSOR}</div><div class="keycap"></div><div class="toast2"></div>`;
      const mac = $('.wp', stage), cur = $('.cur', stage), cap = $('.keycap', stage), tx = $('.tx', stage), abar = $('.abar', stage), toast = $('.toast2', stage);
      const ph = T('물어보거나 고쳐 달라고 해 보세요', 'Ask or request an edit');
      tx.textContent = ph; moveCur(cur, 620, 300, 0);
      stepOn(0); await w(1500);
      key(cap, ['⌘', 'E']); await w(350); mac.classList.add('detailed'); key(cap, ['⌘', 'E'], false); stepOn(1); await w(1700);
      // 요청
      stepOn(2); moveCur(cur, 560, 488, 700); await w(800); tx.textContent = '';
      await typeText(tx, T('내 정보로 빈칸 채워 줘', 'Fill the blanks with my info'), w, 70); await w(400);
      abar.classList.add('busy'); tx.classList.remove('typed'); tx.textContent = T('AI가 읽는 중…', 'AI is reading…');
      const blanks = $$('.f.blank', stage); for (const b of blanks) { b.classList.add('mark'); await w(160); }
      await w(500); tx.textContent = T('AI가 쓰는 중…', 'AI is writing…');
      const vals = FIELDS();
      for (let i = 0; i < blanks.length; i++) { const s = $('.fill', blanks[i]); for (let k = 1; k <= vals[i][1].length; k++) { s.textContent = vals[i][1].slice(0, k); await w(40); } blanks[i].classList.remove('mark'); }
      $('.sign', stage).classList.add('on'); $('.dot', stage).classList.add('on'); await w(1700);
      abar.classList.remove('busy'); tx.textContent = ph;
      stepOn(3); key(cap, ['⌘', 'S']); await w(450); key(cap, ['⌘', 'S'], false); $('.dot', stage).classList.remove('on');
      toast.textContent = T('2026 장학금 신청서_edit.hwpx 저장했어요 · 원본은 그대로', 'Saved 2026 Scholarship form_edit.hwpx · original untouched'); toast.classList.add('on');
      await w(3000); toast.classList.remove('on'); await w(300);
    });
  }

  // ---------- 장면 6: Developing ----------
  const PHOTO = `<svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b7aa6"/><stop offset=".55" stop-color="#e9a27a"/><stop offset=".72" stop-color="#f6c98f"/></linearGradient>
    <linearGradient id="dsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c98d72"/><stop offset="1" stop-color="#2f4058"/></linearGradient></defs>
    <rect width="600" height="290" fill="url(#dsky)"/><circle cx="410" cy="250" r="34" fill="#fff1c9" opacity=".95"/><rect y="270" width="600" height="130" fill="url(#dsea)"/>
    <path d="M0 270c60-40 120-70 190-58 50 9 70 34 120 40 40 5 70-6 100 18H0z" fill="#3b4a3f"/><path d="M380 300c40-24 90-36 150-26 30 5 50 14 70 22v104H340z" fill="#24302a"/>
    <path d="M60 330c30-6 60-4 90 4" stroke="#f6d7a8" stroke-width="2" opacity=".5"/><rect x="395" y="285" width="30" height="80" fill="#fff1c9" opacity=".25"/>
    <path d="M470 120c10-6 20-6 30 0M500 104c8-4 16-4 24 0" stroke="#2f2f3a" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;
  function developing(box) {
    const stage = box.querySelector('.stage'), steps = box.querySelector('.steps');
    const stepOn = i => steps && [...steps.children].forEach((s, k) => s.classList.toggle('on', k === i));
    const SL = () => [['ex', T('노출', 'Exposure')], ['co', T('대비', 'Contrast')], ['hi', T('하이라이트', 'Highlights')], ['sh', T('섀도', 'Shadows')], ['te', T('색온도', 'Temp')], ['vi', T('생동감', 'Vibrance')], ['cl', T('선명도', 'Clarity')], ['vg', T('비네트', 'Vignette')]];
    runWhenVisible(box, async w => {
      stage.innerHTML = `<div class="mac dark dv"><div class="lights"><i></i><i></i><i></i></div>
        <div class="ph"><div class="shot">${PHOTO}<div class="vig"></div><div class="orig">${T('원본', 'Before')}</div></div></div>
        <div class="panel"><h6>Hanlabong Developing</h6><div class="fn">IMG_2041.HEIC</div>
          <div class="presets"><span>${T('자연스럽게', 'Natural')}</span><span>${T('따뜻한 필름', 'Warm Film')}</span><span>${T('흑백', 'B&W')}</span></div>
          <div class="sec">${T('빛', 'Light')}</div>${SL().slice(0, 4).map(([k, t]) => `<div class="sl" data-k="${k}"><span>${t}</span><span class="tr"><i class="kn"></i></span><span class="v">0</span></div>`).join('')}
          <div class="sec">${T('색', 'Color')}</div>${SL().slice(4, 6).map(([k, t]) => `<div class="sl" data-k="${k}"><span>${t}</span><span class="tr"><i class="kn"></i></span><span class="v">0</span></div>`).join('')}
          <div class="sec">${T('톤 커브', 'Tone curve')}</div><div class="curve"><svg viewBox="0 0 280 96" preserveAspectRatio="none"><path d="M0 90C40 70 70 56 100 52s80-14 180-40V96H0z" fill="rgba(255,255,255,.08)"/><path class="c" d="M0 96 C93 64 187 32 280 0"/></svg></div>
          <div class="sec">${T('효과', 'Effects')}</div>${SL().slice(6).map(([k, t]) => `<div class="sl" data-k="${k}"><span>${t}</span><span class="tr"><i class="kn"></i></span><span class="v">0</span></div>`).join('')}
          <div class="foot"><span>${T('초기화', 'Reset')}</span><span class="save">${T('저장', 'Save')} ⌄</span></div></div></div>
        <div class="cur">${CURSOR}</div><div class="toast2"></div>`;
      const shot = $('.shot', stage), vig = $('.vig', stage), cur = $('.cur', stage), toast = $('.toast2', stage), orig = $('.orig', stage);
      const v = { ex: 0, co: 0, hi: 0, sh: 0, te: 0, vi: 0, cl: 0, vg: 0 };
      const base = 'brightness(.86) contrast(.84) saturate(.72)';
      const apply = () => {
        shot.style.filter = `brightness(${.86 + v.ex * .2 + v.sh * .0012}) contrast(${.84 + v.co * .006 + v.cl * .002}) saturate(${.72 + v.vi * .012}) sepia(${Math.max(0, v.te) * .006})`;
        vig.style.opacity = Math.max(0, v.vg) / 40;
      };
      const set = (k, val, fmt) => { v[k] = val; const row = $(`.sl[data-k="${k}"]`, stage); const range = k === 'ex' ? 5 : 100; $('.kn', row).style.left = (50 + val / range * 50) + '%'; $('.v', row).textContent = fmt ? fmt(val) : (val > 0 ? '+' + val : val); apply(); };
      shot.style.filter = base; moveCur(cur, 300, 300, 0);
      stepOn(0); await w(1300);
      const knob = k => { const r = $(`.sl[data-k="${k}"] .kn`, stage).getBoundingClientRect(), s = stage.getBoundingClientRect(), sc = s.width / stage.offsetWidth; return [(r.left + r.width / 2 - s.left) / sc, (r.top + r.height / 2 - s.top) / sc]; };
      stepOn(1);
      for (const [k, val, fmt] of [['ex', .45, x => '+' + x.toFixed(2)], ['co', 18], ['hi', -32], ['sh', 26], ['te', 14], ['vi', 24]]) {
        const [x, y] = knob(k); moveCur(cur, x, y, 500); await w(560);
        set(k, val, fmt); const [x2, y2] = knob(k); moveCur(cur, x2, y2, 500); await w(700);
      }
      // 톤 커브 S자
      const c = $('.curve path.c', stage); const cr = $('.curve', stage).getBoundingClientRect(), s = stage.getBoundingClientRect(), sc = s.width / stage.offsetWidth;
      moveCur(cur, (cr.left + cr.width * .3 - s.left) / sc, (cr.top + cr.height * .68 - s.top) / sc, 600); await w(700);
      c.setAttribute('d', 'M0 96 C70 92 90 70 140 48 S220 6 280 0'); set('co', 26); await w(900);
      stepOn(2); moveCur(cur, 260, 230, 700); await w(800); orig.style.opacity = 1; shot.style.filter = base; await w(1300); orig.style.opacity = 0; apply(); await w(1000);
      stepOn(3); const sv = $('.save', stage).getBoundingClientRect(); moveCur(cur, (sv.left + 20 - s.left) / sc, (sv.top + 12 - s.top) / sc, 800); await w(900);
      toast.textContent = T('IMG_2041_dev.jpg 저장했어요 · 원본은 그대로', 'Saved IMG_2041_dev.jpg · original untouched'); toast.classList.add('on');
      await w(2800); toast.classList.remove('on');
      for (const k of Object.keys(v)) set(k, 0, k === 'ex' ? x => '0' : null); c.setAttribute('d', 'M0 96 C93 64 187 32 280 0'); shot.style.filter = base; await w(800);
    });
  }

  // ---------- 장면 7: What is it? ----------
  function whatIs(box) {
    const stage = box.querySelector('.stage');
    runWhenVisible(box, async w => {
      stage.innerHTML = `<div class="mac finder" style="background:#fff"><div class="lights"><i></i><i></i><i></i></div><div class="area" style="left:0;top:0"></div></div>
        <div class="wipan" style="left:120px;top:40px"><div class="h">${icon('question', '')} What is it? <em>${T('자취방 임대차 계약서.pdf', 'Lease agreement.pdf')}</em></div>
        <div class="seg"><span class="on">${T('요약', 'Summary')}</span><span>${T('심층 분석', 'Deep dive')}</span></div>
        <div class="meta">${T('12,480자 · 읽는 데 약 25분', '12,480 characters · about 25 min read')}</div><div class="out"></div><div class="hint"></div></div>`;
      $('.wipan .h svg', stage).style.cssText = 'width:18px;height:18px;fill:none;stroke:#1d1d1f;stroke-width:1.7';
      const pan = $('.wipan', stage), out = $('.out', stage), hint = $('.hint', stage), segs = $$('.seg span', stage);
      await w(400); pan.classList.add('on'); hint.textContent = T('글을 읽는 중…', 'Reading…'); await w(1500);
      const sum = T('• 보증금 500만 원, 월세 45만 원, 2027년 2월까지 1년 계약\n• 관리비 7만 원은 따로, 인터넷 포함\n• 중도에 나가면 새 세입자를 구할 때까지 월세를 내야 함\n• 주의: 원상복구에 도배·장판까지 들어가 있어요',
        '• ₩5M deposit, ₩450k a month, one year until Feb 2027\n• ₩70k maintenance on top, internet included\n• Leave early and you pay rent until a new tenant moves in\n• Watch out: restoration includes wallpaper and flooring');
      hint.textContent = '';
      for (let i = 1; i <= sum.length; i++) { out.textContent = sum.slice(0, i); await w(18); }
      hint.textContent = T('Tab을 눌러 심층 분석을 만들어요', 'Press Tab for a deep dive'); await w(2200);
      segs[0].classList.remove('on'); segs[1].classList.add('on'); out.textContent = ''; hint.textContent = T('깊이 분석하는 중…', 'Analyzing in depth…'); await w(1200); hint.textContent = '';
      const deep = T('특약 3조는 "퇴거 시 도배·장판 전체 교체 비용을 임차인이 부담"이라고 적혀 있어요. 보통은 일부러 망가뜨린 부분만 물어 주는 게 일반적이라, 계약 전에 "통상적인 사용으로 낡은 것은 제외"라는 문구를 넣어 달라고 하는 게 좋아요.',
        'Clause 3 says the tenant pays to replace all wallpaper and flooring on move-out. Usually you only pay for damage you caused, so ask to add "normal wear and tear excluded" before signing.');
      for (let i = 1; i <= deep.length; i++) { out.textContent = deep.slice(0, i); await w(16); }
      await w(3200); pan.classList.remove('on'); segs[1].classList.remove('on'); segs[0].classList.add('on'); out.textContent = ''; await w(500);
    });
  }

  // ---------- 장면 8: AI 오타수정(검토 창) ----------
  function typoFix(box) {
    const stage = box.querySelector('.stage');
    runWhenVisible(box, async w => {
      const fixes = T([['광합성', '광함성', true], ['은 빛 에너지를 이용해 ', '', false], ['이산화탄소', '이산화탄소', false], ['와 물로 ', '', false], ['포도당', '포두당', true], ['을 만드는 과정이다. ', '', false], ['엽록체', '옆록체', true], ['의 ', '', false], ['틸라코이드', '틸라코이드', false], ['에서 명반응이 일어난다.', '', false]],
        [['Photosynthesis', 'Photosynthesls', true], [' uses light energy to turn ', '', false], ['carbon', 'carbon', false], [' dioxide and water into ', '', false], ['glucose', 'glucoso', true], ['. The light reactions happen in the ', '', false], ['thylakoids', 'thylakolds', true], [' of the ', '', false], ['chloroplast', 'chloroplast', false], ['.', '', false]]);
      const note = fixes.map(([good, bad, wrong]) => wrong ? bad : good).join('');
      const html = fixes.map(([good, bad, wrong]) => wrong ? `<del>${bad}</del><ins>${good}</ins>` : good).join('');
      stage.innerHTML = `<div class="mac"><div class="lights"><i></i><i></i><i></i></div><div class="ttl">${T('AI 오타수정 · 검토', 'AI typo fix · Review')}</div>
        <div class="review"><div class="l"><div class="note">${note}</div></div><div class="r"><h6>${T('사진 속 글자 → 텍스트', 'Text from the photo')}</h6><div class="txt">${html}</div><div class="cnt"></div><div class="apply">${T('적용', 'Apply')}</div></div></div></div>
        <div class="toast2"></div>`;
      const txt = $('.txt', stage), cnt = $('.cnt', stage), ap = $('.apply', stage), toast = $('.toast2', stage);
      cnt.textContent = T('AI가 확인 중…', 'AI checking…'); await w(1600);
      txt.classList.add('on'); cnt.textContent = T('고친 곳 3개', '3 fixes'); await w(2400);
      ap.classList.add('press'); await w(180); ap.classList.remove('press');
      toast.textContent = T('노트.txt 만들었어요', 'Created note.txt'); toast.classList.add('on'); await w(2400); toast.classList.remove('on'); await w(400);
    });
  }

  // ---------- 장면 9: AI PDF 변환(PDF → 한글) ----------
  function pdfConvert(box) {
    const stage = box.querySelector('.stage');
    runWhenVisible(box, async w => {
      const rows = T([['측정', '1회', '2회', '평균'], ['온도(℃)', '24.1', '24.5', '24.3'], ['pH', '6.8', '7.0', '6.9'], ['용존 산소', '8.2', '8.0', '8.1']],
        [['Measure', 'Run 1', 'Run 2', 'Mean'], ['Temp (°C)', '24.1', '24.5', '24.3'], ['pH', '6.8', '7.0', '6.9'], ['Dissolved O₂', '8.2', '8.0', '8.1']]);
      const tbl = `<table>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
      const body = `<h5>${T('수질 측정 실험 보고서', 'Water Quality Lab Report')}</h5><div style="text-align:center;color:#888">${T('환경공학과 2조', 'Env. Eng. · Team 2')}</div><p style="margin:8px 0 4px"><b>${T('1. 결과', '1. Results')}</b></p>${tbl}<p style="margin:6px 0">${T('세 항목 모두 기준치 안에 있었다. 2회 측정에서 pH가 조금 높게 나온 것은…', 'All three values were within limits. The slightly higher pH in run 2…')}</p>`;
      stage.innerHTML = `<div class="mac"><div class="conv"><div class="pg"><span class="tag" style="background:#d23a2f">PDF</span>${body}</div><div class="ar">→<small>⇧ › ${T('한글', 'Hangul')}</small></div><div class="pg right"><span class="tag" style="background:#2a8bd8">HWPX</span>${body.replace('<table>', '<table class="t2">')}</div></div></div>`;
      const right = $('.pg.right', stage);
      await w(1200); right.classList.add('on'); await w(900);
      const cells = $$('.pg.right td', stage);
      for (const c of cells.slice(0, 4)) { c.classList.add('hl'); await w(150); }
      await w(2600); cells.forEach(c => c.classList.remove('hl')); right.classList.remove('on'); await w(800);
    });
  }

  // ---------- 탭 ----------
  $$('.hbtabs').forEach(tabs => {
    const panels = $$('.hbpanel', tabs.parentElement);
    tabs.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', tabs).forEach(x => x.setAttribute('aria-selected', x === b));
      panels.forEach(p => p.classList.toggle('on', p.id === b.dataset.p));
      fitAll();
    });
  });

  // ---------- 시작 ----------
  WHEEL_CFG = cfgs();
  $$('[data-photo]').forEach(e => { e.innerHTML = PHOTO; });
  setLang(lang);
  fitAll();
  $$('[data-scene]').forEach(box => {
    const k = box.dataset.scene;
    if (k === 'wheel') wheelScene(box, WHEEL_CFG[box.dataset.cfg]());
    else if (k === 'explore') explorer(box);
    else if (k === 'ocr' || k === 'mail') popScene(box, k);
    else if (k === 'wpview') wpViewer(box);
    else if (k === 'wpedit') wpEditor(box);
    else if (k === 'develop') developing(box);
    else if (k === 'whatis') whatIs(box);
    else if (k === 'typo') typoFix(box);
    else if (k === 'conv') pdfConvert(box);
  });
  langListeners.push(() => $$('[data-scene="wheel"]').forEach(box => { const s = box.querySelector('.stage'); const f = s.querySelector('.head'); if (f) f.lastChild.textContent = tt(WHEEL_CFG[box.dataset.cfg]().folder || ['다운로드', 'Downloads']); }));

  // 시연별 파일과 차례
  var WHEEL_CFG;
  function cfgs() {
    return {
      main: () => ({ folder: ['과제', 'Assignments'], files: [['과제.docx', 36, 40], ['조교공지.hwp', 156, 40], ['IMG_2041.HEIC', 276, 40], ['발표.pptx', 396, 40]], rounds: [
        { file: '과제.docx', key: '⇧', mode: 'convert', kind: 'doc', slot: 0, out: ['과제.pdf', 36, 150] },
        { file: 'IMG_2041.HEIC', key: '⇧', mode: 'convert', kind: 'photo', slot: 0, child: 0, out: ['IMG_2041_web.jpg', 276, 150] },
        { file: '조교공지.hwp', key: '⌘', mode: 'tools', kind: 'doc', slot: 1, toast: ['Hanlabong WordPro에서 열어요', 'Opening in Hanlabong WordPro'] },
      ] }),
      shift: () => ({ folder: ['과제', 'Assignments'], files: [['보고서.hwp', 36, 40], ['스캔_노트.jpg', 156, 40], ['발표영상.mov', 276, 40]], rounds: [
        { file: '보고서.hwp', key: '⇧', mode: 'convert', kind: 'doc', slot: 0, out: ['보고서.pdf', 36, 150] },
        { file: '스캔_노트.jpg', key: '⇧', mode: 'convert', kind: 'photo', slot: 2, child: 1, out: ['스캔_노트.txt', 156, 150], toast: ['AI가 오타까지 고쳐서 텍스트로', 'Text, with typos fixed by AI'] },
        { file: '발표영상.mov', key: '⇧', mode: 'convert', kind: 'video', slot: 0, child: 2, out: ['발표영상_720p.mp4', 276, 150] },
      ] }),
      cmd: () => ({ folder: ['사진', 'Photos'], files: [['IMG_2041.HEIC', 36, 40], ['IMG_2042.HEIC', 156, 40], ['계약서.pdf', 276, 40]], rounds: [
        { file: 'IMG_2041.HEIC', key: '⌘', mode: 'tools', kind: 'photo', slot: 1, child: 1, out: ['IMG_2041_dev.jpg', 36, 150] },
        { file: 'IMG_2042.HEIC', key: '⌘', mode: 'tools', kind: 'photo', slot: 4, child: 1, out: ['IMG_2042_small.jpg', 156, 150] },
        { file: '계약서.pdf', key: '⌘', mode: 'tools', kind: 'pdf', slot: 3, toast: ['What is it? 요약 창이 떠요', 'The What is it? summary opens'] },
      ] }),
      dev: () => ({ folder: ['사진', 'Photos'], files: [['IMG_2041.HEIC', 36, 40], ['IMG_2042.HEIC', 156, 40], ['IMG_2043.HEIC', 276, 40]], rounds: [
        { file: 'IMG_2041.HEIC', key: '⌘', mode: 'tools', kind: 'photo', slot: 1, child: 1, out: ['IMG_2041_dev.jpg', 36, 150] },
        { file: 'IMG_2042.HEIC', key: '⌘', mode: 'tools', kind: 'photo', slot: 1, child: 2, out: ['IMG_2042_dev.jpg', 156, 150] },
        { file: 'IMG_2043.HEIC', key: '⌘', mode: 'tools', kind: 'photo', slot: 1, child: 3, toast: ['Hanlabong Developing이 열려요', 'Opens Hanlabong Developing'] },
      ] }),
      ctrl: () => ({ folder: ['다운로드', 'Downloads'], files: [['강의자료.pdf', 36, 40], ['과제.zip', 156, 40]], rounds: [
        { file: '강의자료.pdf', key: '⌃', mode: 'actions', kind: 'pdf', slot: 3, child: 0, remove: true, toast: ['데스크탑으로 옮겼어요', 'Moved to Desktop'] },
        { file: '과제.zip', key: '⌃', mode: 'actions', kind: 'pdf', slot: 1, toast: ['화면 옆에 띄워 뒀어요', 'Floating on screen'] },
      ] }),
    };
  }
})();
