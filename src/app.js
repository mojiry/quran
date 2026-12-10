"use strict";
/* Mushaf app — shared by the web (PWA) build and the single-file standalone build.
   Data comes from window.QURAN_INLINE (standalone) or from data/*.json (web). */
const INLINE = window.QURAN_INLINE || null;
const IS_WEB = !INLINE;
let D, CAT;                      // quran data, catalog of translations/reciters
const NP = 604; let PW = 620, C = 18, PH = 930;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const toEn = s => String(s).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632);

async function loadJSON(path) {
  if (INLINE) { if (path in INLINE.files) return INLINE.files[path]; throw new Error('not bundled: ' + path); }
  const r = await fetch(path); if (!r.ok) throw new Error(r.status + ' ' + path); return r.json();
}

/* ---------- state ---------- */
const KEY = 'mushaf-osman-taha-v1';
const DEF = { page: 1, last: null, tags: [], marks: [], theme: 'auto', view: 'auto', mode: 'auto', fz: 0, trans: '', lang: '', reciter: '', repeat: false };
let S; try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = Object.assign({}, DEF); }
if (S.trans === true) S.trans = 'fa.fooladvand'; if (S.trans === false) S.trans = '';   // settings from the first version
if (!S.lang) { // first run: Persian for Persian browsers / Iran & Afghanistan time zones, otherwise English
  const nl = navigator.language || '', tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
  S.lang = /^fa\b/i.test(nl) || /Tehran|Kabul|Dushanbe/.test(tz) ? 'fa' : 'en';
  if (/^(ms|id)\b/i.test(nl) && !localStorage.getItem(KEY)) S.trans = 'ms.basmeih';
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
const COLORS = ['#d64545', '#e08a1e', '#d4b106', '#3b9c5a', '#2a8fa8', '#3e64d6', '#8a4fd1', '#c2459b'];
const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------- language ---------- */
const L = () => I18N[S.lang] || I18N.fa;
const t = (k, vars) => { let s = L()[k] ?? I18N.fa[k] ?? k; if (vars) for (const x in vars) s = s.split('{' + x + '}').join(vars[x]); return s; };
const N = n => S.lang === 'fa' ? String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(n);
const surName = s => D.sur[s - 1][0];                                   // Arabic name (Quran font)
const surLabel = s => S.lang === 'fa' ? D.sur[s - 1][0] : D.sur[s - 1][3]; // name in UI language
const nm = o => (o && (o[S.lang] || o.fa || o.en)) || '';
function applyLang() {
  document.documentElement.lang = S.lang; document.documentElement.dir = L().dir;
  $$('[data-i18n]').forEach(e => e.innerHTML = t(e.dataset.i18n));
  $$('[data-i18n-title]').forEach(e => e.title = t(e.dataset.i18nTitle));
  $$('[data-i18n-ph]').forEach(e => e.placeholder = t(e.dataset.i18nPh));
  document.title = t('appName');
}

/* ---------- theme ---------- */
function applyTheme() { const th = S.theme === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : S.theme; document.documentElement.dataset.theme = th; }
applyTheme();

/* ---------- derived data (filled in init) ---------- */
let NV, VT, surStart, juzStart, pageFirst, BASMALA;
const gOf = (s, a) => surStart[s] + a - 1;
function derive() {
  NV = D.v.length; VT = new Array(NV).fill('');
  D.pages.forEach(pg => pg.forEach(ln => { if (Array.isArray(ln)) ln.forEach(([g, tx]) => { VT[g] += (VT[g] ? ' ' : '') + tx; }); }));
  surStart = []; juzStart = []; pageFirst = [];
  D.v.forEach((v, g) => { if (v[1] === 1) surStart[v[0]] = g; if (juzStart[v[3]] === undefined) juzStart[v[3]] = g; if (pageFirst[v[2]] === undefined) pageFirst[v[2]] = g; });
  for (let g = 0; g < NV; g++) VT[g] = VT[g].replace(/۞\s*/g, '').trim();   // quarter-hizb sign not shown (copy, search results, lists)
  BASMALA = VT[0].replace(/\s*[٠-٩]+$/, '');
}
const wordPos = (g, i) => D.wp && D.wp[g] ? D.wp[g][i] : i + 1;   // quran.com word position of the i-th displayed token

/* ---------- device & mode ---------- */
const isPhone = () => Math.min(screen.width || 1e4, screen.height || 1e4) < 600 || Math.min(innerWidth, innerHeight) < 500;  // some webviews report screen 0×0
// A phone browser in "Desktop site" mode (or similar) lays the page out ~980 px wide and shrinks it onto the screen,
// so everything looks tiny. K = page pixels per real phone pixel; sizes on phones are multiplied by K.
let K = 1;
function pxK() {
  const sw = screen.width || 0, sh = screen.height || 0; if (!sw || !sh) return 1;
  const physW = innerWidth > innerHeight ? Math.max(sw, sh) : Math.min(sw, sh);
  return Math.max(1, Math.min(4, innerWidth / physW));
}
// UI size grows with the screen; phones get a bottom tool bar
function applyUI() {
  const mob = isPhone(); document.body.classList.toggle('mob', mob);
  K = mob ? pxK() : 1;
  const tools = $('#tools');   // phones: bottom bar (must live outside the header, whose blur makes it a containing block)
  if (mob && tools.parentElement !== document.body) document.body.appendChild(tools);
  if (!mob && tools.parentElement !== $('#bar')) $('#bar').appendChild(tools);
  const coarse = matchMedia('(pointer:coarse)').matches;
  const uz = mob ? K * Math.max(1.25, Math.min(1.6, Math.min(innerWidth / K / 300, innerHeight / K / 620))) :(coarse ? Math.max(1.1, Math.min(1.35, Math.min(innerWidth, innerHeight) / 620)) : 1);
  document.documentElement.style.setProperty('--uz', uz.toFixed(3)); return uz;
}
const isFlow = () => S.mode === 'flow' || (S.mode !== 'mushaf' && isPhone());
let FLOW = false;
const fzBase = () => S.fz || Math.round(Math.max(22, Math.min(34, innerWidth / K / 14)));   // text size in real phone pixels
const flowFz = () => Math.round(fzBase() * K);

/* ---------- translations ---------- */
let TR = null, TRM = null;         // current translation text array + its catalog entry
const trCache = {};
const trMeta = id => CAT.translations.find(x => x.id === id);
async function loadTranslation(id) {
  if (!id) { TR = null; TRM = null; return true; }
  const m = trMeta(id); if (!m) { TR = null; TRM = null; return false; }
  try { if (!trCache[id]) trCache[id] = await loadJSON(m.file); TR = trCache[id]; TRM = m; return true; }
  catch (e) { console.warn(e); TR = null; TRM = null; return false; }
}
const trAttrs = () => ' dir="' + (TRM.dir || 'rtl') + '" lang="' + (TRM.lang || '') + '"';
const trNum = n => TRM.lang === 'fa' ? String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(n);   // digits follow the translation's language
const trHTML = g => '<span class="tn">' + trNum(D.v[g][1]) + '</span> ' + esc(TR[g]);

/* ---------- page building ---------- */
const fitCache = new Map();
function pageMeta(p) {
  const g = pageFirst[p]; const v = D.v[g]; const firstLn = D.pages[p - 1][0];
  const s = (typeof firstLn === 'number' && firstLn < 0) ? -firstLn : v[0];
  return { s, juz: v[3], hizb: v[4] };
}
// ayah segment with one span per word (for audio word highlighting); ctr counts tokens per ayah on the page
// Obligatory prostrations in Shia fiqh: 32:15, 41:37, 53:62, 96:19. (The Madinah mushaf puts Fussilat's ۩ at 41:38, so 41:37 gets a red mark.)
const SAJDA_WAJIB = new Set(['32:15', '41:37', '53:62', '96:19']);
function seg(g, tx, ctr) {
  let i = ctr[g] || 0; const key = D.v[g][0] + ':' + D.v[g][1], wj = SAJDA_WAJIB.has(key);
  // the quarter-hizb sign (U+06DE) is not shown; it still counts as a token so audio word positions stay aligned
  const w = tx.split(' ').map(tok => { if (tok === '۞') { i++; return null; } let cls = 'w', inner = tok, tt = '';
    if (tok.includes('\u06E9')) inner = tok.replace('\u06E9', '<span class="sj' + (wj ? ' wj" title="' + esc(t('sajdaWajib')) : '') + '">\u06E9</span>');
    else if (wj && key === '41:37' && /^[\u0660-\u0669]+$/.test(tok)) { cls += ' sjw'; tt = ' title="' + esc(t('sajdaWajib')) + '"'; }
    return '<span class="' + cls + '" data-w="' + wordPos(g, i++) + '"' + tt + '>' + inner + '</span>'; }).filter(x => x !== null).join(' ');
  ctr[g] = i; return w ? '<span class="a" data-g="' + g + '">' + w + '</span>' : '';
}
function buildPage(p, side) {
  const el = document.createElement('div');
  el.className = 'page ' + side + (p <= 2 ? ' op' : ''); el.dataset.p = p;
  if (p < 1 || p > NP) return el;
  const m = pageMeta(p); const ctr = {};
  if (FLOW) {
    el.classList.add('flow'); el.classList.remove('op');
    let h = '<div class="flowc" style="--ffs:' + flowFz() + 'px"><div class="fh"><span>سُورَةُ ' + surName(m.s) + '</span><span>الجُزْءُ <span class="dg">' + AR(m.juz) + '</span></span></div>';
    let para = [];
    const flush = () => {
      if (!para.length) return;
      if (TR) { // one block per ayah with its translation underneath
        const order = [], txt = new Map(); for (const [g, tx] of para) { if (!txt.has(g)) { order.push(g); txt.set(g, []); } txt.get(g).push(tx); }
        for (const g of order) h += '<p class="fl">' + seg(g, txt.get(g).join(' '), ctr) + '</p><p class="ft a" data-g="' + g + '"' + trAttrs() + '>' + trHTML(g) + '</p>';
      } else h += '<p class="fl">' + para.map(([g, tx]) => seg(g, tx, ctr)).filter(Boolean).join(' ') + '</p>';
      para = [];
    };
    for (const ln of D.pages[p - 1]) {
      if (typeof ln === 'number') {
        flush();
        if (ln < 0) h += '<div class="fsh"><div class="sh-box"><i></i>سُورَةُ ' + surName(-ln) + '</div></div>';
        else h += '<div class="fbs">' + BASMALA + '</div>';
      } else para.push(...ln);
    }
    flush();
    h += '<div class="ff"><span class="dg">' + N(p) + '</span></div></div>';
    el.innerHTML = h; return el;
  }
  let h = '<div class="pg-head"><span>' + (p <= 2 ? '' : 'سُورَةُ ' + surName(m.s)) + '</span><span>' + (p <= 2 ? '' : 'الجُزْءُ <span class="dg">' + AR(m.juz) + '</span>') + '</span></div>';
  h += '<div class="frame"><div class="lines">';
  for (const ln of D.pages[p - 1]) {
    if (typeof ln === 'number') {
      if (ln < 0) h += '<div class="ln sh"><div class="sh-box"><i></i>سُورَةُ ' + surName(-ln) + '</div></div>';
      else h += '<div class="ln bs"><span class="t">' + BASMALA + '</span></div>';
    } else h += '<div class="ln tx"><span class="t">' + ln.map(([g, tx]) => seg(g, tx, ctr)).filter(Boolean).join(' ') + '</span></div>';
  }
  h += '</div></div><div class="pg-foot"><span class="dg">' + AR(p) + '</span></div>';
  el.innerHTML = h; return el;
}
// facing page with the translation of mushaf page p
function buildTrans(p, side) {
  const el = document.createElement('div'); el.className = 'page tp ' + side; el.dataset.tp = p;
  if (p < 1 || p > NP || !TR) return el;
  const m = pageMeta(p); const g0 = pageFirst[p], g1 = p < NP ? pageFirst[p + 1] : NV;
  let h = '<div class="tpc"><div class="tph"><span>' + esc(t('trByLine', { t: nm(TRM.short) })) + '</span><span>' + esc(t('surahWord') + ' ' + surLabel(m.s)) + '</span></div>';
  for (let g = g0; g < g1; g++) {
    const v = D.v[g];
    if (v[1] === 1) {
      h += '<div class="tsh">' + esc(t('surahWord') + ' ' + surLabel(v[0])) + '</div>';
      if (v[0] !== 1 && v[0] !== 9) h += '<div class="tbs"' + trAttrs() + '>' + esc(TR[0]) + '</div>';
    }
    h += '<p class="tv a" data-g="' + g + '"' + trAttrs() + '>' + trHTML(g) + '</p>';
  }
  h += '<div class="tpf">' + N(p) + '</div></div>';
  el.innerHTML = h; return el;
}
/* fit lines: shrink overflowing lines, justify the others (fixed design units, so results are cached) */
function fitPage(el) {
  const p = +el.dataset.p; if (!(p >= 1 && p <= NP) || el.classList.contains('flow')) return;
  const lines = [...el.querySelectorAll('.ln.tx,.ln.bs')]; const box = el.querySelector('.lines');
  let c = fitCache.get(p);
  if (!c) {
    const avail = box.clientWidth; const base = parseFloat(getComputedStyle(lines[0]).fontSize);
    const m = lines.map(ln => { const tt = ln.querySelector('.t'); tt.style.fontSize = ''; tt.style.wordSpacing = '0px';
      return { w: tt.offsetWidth, sp: (tt.textContent.match(/ /g) || []).length, plain: ln.classList.contains('bs') || p <= 2 }; });
    const need = m.filter(x => !x.plain).map(x => x.w > avail ? avail / (x.w - x.sp * base * 0.04) : 1).sort((a, b) => a - b);
    const pf = need.length ? Math.min(1, need[Math.floor(need.length * 0.45)]) : 1;
    c = m.map(({ w, sp, plain }) => {
      if (plain) return { fs: w > avail ? base * avail / w : 0, ws: 0 };
      const fs = base * pf; w *= pf;
      if (w > avail) { const nd = (w - avail) / Math.max(1, sp), maxSq = fs * 0.09;
        if (nd <= maxSq) return { fs: pf < 1 ? fs : 0, ws: -nd };
        const w2 = w - sp * maxSq; return { fs: fs * avail / w2 * 0.995, ws: -maxSq * avail / w2 }; }
      let ws = sp ? (avail - w) / sp : 0; ws = Math.min(ws, fs * 1.6);
      return { fs: pf < 1 ? fs : 0, ws: Math.max(0, ws - 0.3) };
    });
    fitCache.set(p, c);
  }
  lines.forEach((ln, i) => { const tt = ln.querySelector('.t'); const f = c[i]; tt.style.fontSize = f.fs ? f.fs + 'px' : ''; tt.style.wordSpacing = f.ws + 'px'; });
}
function decoratePage(el) {
  const p = +(el.dataset.p || el.dataset.tp); if (!(p >= 1 && p <= NP)) return;
  el.querySelectorAll('.a').forEach(a => { a.classList.remove('last'); a.style.boxShadow = ''; });
  if (S.last && S.last.p === p) el.querySelectorAll('.a[data-g="' + S.last.g + '"]').forEach(a => a.classList.add('last'));
  for (const m of S.marks) { if (m.type !== 'a' || m.p !== p) continue; const tg = tagById(m.tag); if (!tg) continue;
    el.querySelectorAll('.a[data-g="' + m.g + '"]').forEach(a => { a.style.boxShadow = 'inset 0 -3px 0 ' + tg.color; }); }
  if (selG != null) el.querySelectorAll('.a[data-g="' + selG + '"]').forEach(a => a.classList.add('sel'));
  if (AU.g != null) markPlaying(el);
}

/* ---------- book layout ---------- */
let two = false, scale = 1, cur = 1, flipping = null, FACE = false;
const book = $('#book'), bookBox = $('#bookBox');
function isTwo() { if (FLOW || isPhone()) return false; if (S.view === 'one') return false; if (S.view === 'two') return true; const w = innerWidth, h = innerHeight - 52; return w / h > 1.12 && w > 760; }
const pair = () => two && !FACE; // two mushaf pages side by side (FACE = translation on the facing page)
const spreadOf = p => pair() ? (p % 2 ? p : p - 1) : p;
function visiblePages() { return pair() ? [cur, cur + 1].filter(x => x <= NP) : [cur]; }
function pageFor(start, side) { if (!two) return buildPage(start, 's'); if (side === 'r') return buildPage(start, 'r'); return FACE ? buildTrans(start, 'l') : buildPage(start + 1, 'l'); }
function layout() {
  applyUI(); FLOW = isFlow(); two = isTwo(); FACE = two && !!TR;
  const barH = $('#bar').getBoundingClientRect().height, toolsH = document.body.classList.contains('mob') ? $('#tools').getBoundingClientRect().height : 0, plH = $('#player').hidden ? 0 : $('#player').getBoundingClientRect().height;
  const mob = document.body.classList.contains('mob');   // phones: thin margins (in real phone pixels, see K)
  const aw = innerWidth - (mob ? 6 * K : innerWidth > 640 ? 110 : 12), ah = innerHeight - barH - toolsH - plH - (mob ? 10 * K : innerWidth > 640 ? 44 : 14);
  if (FLOW) { C = mob ? 6 * K : innerWidth > 640 ? 16 : 7; PW = Math.round(Math.min(aw, 760 * K) - 2 * C); PH = Math.round(ah - 2 * C); scale = 1; }
  else { C = 18; PW = 620; PH = two ? 930 : Math.round(Math.min(1180, Math.max(930, (ah / aw) * (PW + 2 * C) - 2 * C))); }
  const BW = (two ? 2 * PW : PW) + 2 * C, BH = PH + 2 * C;
  if (!FLOW) scale = Math.min(aw / BW, ah / BH);
  book.style.width = BW + 'px'; book.style.height = BH + 'px'; book.style.transform = 'scale(' + scale + ')';
  bookBox.style.width = BW * scale + 'px'; bookBox.style.height = BH * scale + 'px';
  $('#stage').style.top = barH + 'px'; $('#stage').style.bottom = (toolsH + plH) + 'px';
  cur = spreadOf(cur); render();
}
function slotRect(side) { if (!two) return { x: C, y: C }; return side === 'r' ? { x: C + PW, y: C } : { x: C, y: C }; }
function makeSlot(start, side, cls) {
  const s = document.createElement('div'); s.className = 'slot ' + (cls || ''); const r = slotRect(side);
  s.style.cssText = 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + PW + 'px;height:' + PH + 'px';
  s.appendChild(pageFor(start, side)); return s;
}
function render() {
  book.innerHTML = '';
  const cover = document.createElement('div'); cover.className = 'cover'; book.appendChild(cover);
  const frac = (cur - 1) / (NP - 1); const BW = parseFloat(book.style.width);
  const rt = 3 + 12 * frac, lt = 3 + 12 * (1 - frac);
  const sr = document.createElement('div'); sr.className = 'stack'; sr.style.cssText = 'top:' + (C + 3) + 'px;height:' + (PH - 6) + 'px;left:' + (BW - C) + 'px;width:' + rt + 'px';
  const sl = document.createElement('div'); sl.className = 'stack'; sl.style.cssText = 'top:' + (C + 3) + 'px;height:' + (PH - 6) + 'px;left:' + (C - lt) + 'px;width:' + lt + 'px';
  book.append(sr, sl);
  if (two) { book.appendChild(makeSlot(cur, 'r')); book.appendChild(makeSlot(cur, 'l')); }
  else book.appendChild(makeSlot(cur, 's'));
  book.querySelectorAll('.page').forEach(pg => { fitPage(pg); decoratePage(pg); });
  drawFlags(); updateBar();
}
function updateBar() {
  const m = pageMeta(cur);
  $('#where').innerHTML = esc(t('surahWord') + ' ' + surLabel(m.s)) + '<small>' + t('juzWord') + ' ' + N(m.juz) + ' · ' + t('hizbWord') + ' ' + N(m.hizb) + '</small>';
  $('#pgIn').value = N(pair() && cur < NP ? cur + '–' + (cur + 1) : cur);
  S.page = cur; save();
}

/* ---------- flags (tags) & ribbon ---------- */
function tagById(id) { return S.tags.find(x => x.id === id); }
function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }
function drawFlags() {
  book.querySelectorAll('.flag,.ribbon').forEach(e => e.remove());
  const vis = visiblePages();
  const byPage = new Map();
  for (const m of S.marks) { const tg = tagById(m.tag); if (!tg) continue; const k = m.p + '|' + m.tag; if (!byPage.has(k)) byPage.set(k, { m, tg }); }
  for (const { m, tg } of byPage.values()) {
    const f = document.createElement('div'); f.className = 'flag'; f.style.background = tg.color;
    f.title = tg.name + ' — ' + t('pageWord') + ' ' + N(m.p);
    const lane = hash(m.tag + m.p) % 13; let x, y, h;
    if (vis.includes(m.p)) {
      f.classList.add('on');
      const side = two ? (m.p === cur ? 'r' : 'l') : 's'; const r = slotRect(side);
      const fk = FLOW ? K : 1;   // fitted view is not scaled down like the mushaf page, so size by real phone pixels
      x = side === 'l' ? r.x + 60 * fk + lane * 30 * fk : r.x + PW - (84 + lane * 30) * fk; y = C - 4; h = FLOW ? 24 * K : 40;
      if (FLOW) f.style.width = 24 * K + 'px';
    } else {
      const before = m.p < cur;
      if (!two) x = before ? C + PW - 90 - lane * 28 : C + 60 + lane * 28; else x = before ? C + PW + 60 + lane * 34 : C + PW - 84 - lane * 34;
      y = -14; h = C + 30; if (!two) f.style.opacity = .85;
    }
    f.style.left = x + 'px'; f.style.top = y + 'px'; f.style.height = h + 'px';
    f.onclick = e => { e.stopPropagation(); goPage(m.p, { flash: m.type === 'a' ? m.g : null }); };
    book.appendChild(f);
  }
  if (S.last) {
    const r = document.createElement('div'); r.className = 'ribbon'; r.title = t('readingPlace') + ': ' + t('pageWord') + ' ' + N(S.last.p);
    const BH = PH + 2 * C;
    if (vis.includes(S.last.p)) {
      const side = two ? (S.last.p === cur ? 'r' : 'l') : 's'; const sr = slotRect(side);
      const x = side === 'r' ? sr.x + 8 : sr.x + PW - 22;
      if (FLOW) {   // bookmark hangs from the top edge down to the top of the first text line
        const pg = book.querySelector('.slot .page'), fh = pg && pg.querySelector('.fh'), first = fh && fh.nextElementSibling;
        const bt = book.getBoundingClientRect().top, rw = 14 * K;
        const bottom = first ? first.getBoundingClientRect().top - bt + 4 * K : C + 60 * K;
        r.style.cssText = 'left:' + (sr.x + PW - 18 * K - rw) + 'px;top:' + (C - 6 * K) + 'px;width:' + rw + 'px;font-size:' + rw + 'px;height:' + Math.max(40 * K, bottom - (C - 6 * K)) + 'px';
      } else r.style.cssText = 'left:' + x + 'px;top:' + (C - 6) + 'px;height:' + (BH - C + 40) + 'px';
    } else {
      const fk = FLOW ? K : 1, before = S.last.p < cur;
      const x = two ? (before ? C + PW + 30 : C + PW - 44) : (before ? C + PW - 40 * fk : C + 26 * fk);
      r.classList.add('tail'); r.style.cssText = 'left:' + x + 'px;top:' + (BH - 30 * fk) + 'px;height:' + 66 * fk + 'px;width:' + 14 * fk + 'px;font-size:' + 14 * fk + 'px';
    }
    r.onclick = e => { e.stopPropagation(); goLast(); };
    book.appendChild(r);
  }
}

/* ---------- navigation & flipping ---------- */
function clampSpread(p) { p = Math.max(1, Math.min(NP, p | 0)); return spreadOf(p); }
function goPage(p, opt = {}) {
  if (!opt.keepPop) closePop();
  const target = clampSpread(p);
  if (target === cur) { if (!opt.noRender) render(); if (opt.flash != null) flash(opt.flash); if (opt.after) opt.after(); return; }
  flip(target, opt);
}
function step(d) { goPage(cur + d * (pair() ? 2 : 1)); }
function finishFlip() { if (!flipping) return; const f = flipping; flipping = null; clearTimeout(f.timer); cur = f.target; render(); if (f.opt.flash != null) flash(f.opt.flash); if (f.opt.after) f.opt.after(); }
function flip(target, opt) {
  if (flipping) finishFlip();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { cur = target; render(); if (opt.flash != null) flash(opt.flash); if (opt.after) opt.after(); return; }
  const fwd = target > cur; const dur = Math.abs(target - cur) > (pair() ? 2 : 1) ? 0.9 : 0.75;
  book.style.setProperty('--flip', dur + 's');
  const leaf = document.createElement('div'); leaf.className = 'leaf ' + (fwd ? 'next' : 'prev');
  let front, back, under = [];
  const box = (side, origin) => { const r = slotRect(side); return 'left:' + r.x + 'px;top:' + r.y + 'px;width:' + PW + 'px;height:' + PH + 'px;transform-origin:' + origin; };
  if (two) {
    if (fwd) { front = pageFor(cur, 'l'); back = pageFor(target, 'r'); under = [makeSlot(target, 'l')]; leaf.style.cssText = box('l', '100% 50%'); }
    else { front = pageFor(cur, 'r'); back = pageFor(target, 'l'); under = [makeSlot(target, 'r')]; leaf.style.cssText = box('r', '0 50%'); }
  } else {
    leaf.style.cssText = box('s', '100% 50%');
    if (fwd) { front = buildPage(cur, 's'); back = null; under = [makeSlot(target, 's')]; }
    else { front = buildPage(target, 's'); back = null; leaf.style.transform = 'rotateY(180deg)'; }
  }
  const ff = document.createElement('div'); ff.className = 'face front'; ff.appendChild(front); ff.insertAdjacentHTML('beforeend', '<div class="shade"></div>');
  const fb = document.createElement('div'); fb.className = 'face back' + (back ? '' : ' blank'); if (back) fb.appendChild(back); fb.insertAdjacentHTML('beforeend', '<div class="shade"></div>');
  leaf.append(ff, fb); under.forEach(u => book.appendChild(u)); book.appendChild(leaf);
  [...under.map(u => u.firstChild), front, back].forEach(pg => { if (pg) { fitPage(pg); decoratePage(pg); } });
  flipping = { target, opt, timer: setTimeout(finishFlip, dur * 1000 + 120) };
  leaf.getBoundingClientRect();
  requestAnimationFrame(() => { leaf.classList.add('go');
    if (two) leaf.style.transform = fwd ? 'rotateY(180deg)' : 'rotateY(-180deg)'; else leaf.style.transform = fwd ? 'rotateY(180deg)' : 'rotateY(0deg)'; });
  const keep = cur; cur = target; updateBar(); cur = keep;
}
function flash(g) { requestAnimationFrame(() => book.querySelectorAll('.a[data-g="' + g + '"]').forEach(a => { a.classList.remove('flash'); void a.offsetWidth; a.classList.add('flash'); })); }
function goAyah(g) { goPage(D.v[g][2], { flash: g }); }
function clearLast() { if (!S.last) return; S.last = null; save(); refreshDecor(); renderTags(); toast(t('unmarked')); }
function goLast() { if (!S.last) { toast(t('noMarkYet')); return; } goAyah(S.last.g); }

/* ---------- ayah popover ---------- */
let selG = null, newColor = COLORS[0];
function closePop() { $('#pop').classList.remove('on'); if (selG != null) { book.querySelectorAll('.a.sel').forEach(a => a.classList.remove('sel')); selG = null; } }
function openPop(g, x, y) {
  closePop(); selG = g; book.querySelectorAll('.a[data-g="' + g + '"]').forEach(a => a.classList.add('sel'));
  const v = D.v[g]; const pop = $('#pop');
  pop.innerHTML = '<h4><span>' + esc(t('surahWord') + ' ' + surLabel(v[0])) + ' · ' + t('ayah') + ' ' + N(v[1]) + '</span><small>' + t('pageWord') + ' ' + N(v[2]) + '</small></h4>' +
    '<div class="acts">' + (S.last && S.last.g === g ? '<button class="btn" data-act="unlast" style="color:#c0392b">' + t('unmark') + '</button>' : '<button class="btn pri" data-act="last">' + t('readHere') + '</button>') +
    '<button class="btn" data-act="copy">' + t('copyAyah') + '</button>' +
    (CAT.reciters.length ? '<button class="btn wide" data-act="play">' + t('playFromHere') + '</button>' : '') + '</div>' +
    '<div class="tagpick"><div data-k="chips"></div>' +
    '<div class="newtag"><input id="ntName" list="tagNames" autocomplete="off" placeholder="' + esc(t('newTag')) + '" maxlength="40"><datalist id="tagNames"></datalist><button class="btn" data-act="newA">' + t('addAyah') + '</button><button class="btn" data-act="newP">' + t('addPage') + '</button></div>' +
    '<div class="colors">' + COLORS.map(c => '<button style="background:' + c + '" data-c="' + c + '" class="' + (c === newColor ? 'on' : '') + '"></button>').join('') + '</div></div>';
  fillChips(g); pop.classList.add('on');
  const r = pop.getBoundingClientRect();
  let px = Math.min(innerWidth - r.width - 10, Math.max(10, x - r.width / 2)), py = y + 18;
  if (document.body.classList.contains('mob')) { px = Math.max(0, (innerWidth - r.width) / 2); py = Math.min(py, innerHeight - r.height - 10); }
  if (py + r.height > innerHeight - 10) py = Math.max(60, y - r.height - 18);
  const uz = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--uz')) || 1;
  pop.style.left = px / uz + 'px'; pop.style.top = py / uz + 'px';
}
function fillChips(g) {
  const v = D.v[g];
  // only the tags this ayah / page already has (tap one to remove it); nothing is shown when there are none
  const chips = (type, key) => S.tags.filter(tg => S.marks.some(m => m.tag === tg.id && m.type === type && (type === 'a' ? m.g === key : m.p === key)))
    .map(tg => '<button class="tchip on" style="color:' + tg.color + '" data-tag="' + tg.id + '" data-type="' + type + '" title="' + esc(t('delete')) + '"><span class="dot" style="background:' + tg.color + '"></span><span style="color:var(--ink)">' + esc(tg.name) + '</span> ✕</button>').join('');
  const a = chips('a', g), p = chips('p', v[2]);
  $('#pop [data-k="chips"]').innerHTML = (a ? '<div class="lbl">' + t('tagThisAyah') + '</div>' + a : '') + (p ? '<div class="lbl" style="margin-top:6px">' + t('tagThisPage', { p: N(v[2]) }) + '</div>' + p : '');
  const dl = $('#tagNames'); if (dl) dl.innerHTML = S.tags.map(tg => '<option value="' + esc(tg.name) + '">').join('');
}
function toggleMark(tag, type, g) {
  const p = D.v[g][2];
  const i = S.marks.findIndex(m => m.tag === tag && m.type === type && (type === 'a' ? m.g === g : m.p === p));
  if (i >= 0) S.marks.splice(i, 1); else S.marks.push({ id: uid(), tag, type, g: type === 'a' ? g : pageFirst[p], p, t: Date.now() });
  save(); fillChips(g); refreshDecor(); renderTags();
}
function refreshDecor() { book.querySelectorAll('.slot>.page').forEach(decoratePage); drawFlags(); }
$('#pop').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); const g = selG; if (g == null) return;
  if (b.dataset.c) { newColor = b.dataset.c; $$('#pop .colors button').forEach(x => x.classList.toggle('on', x === b)); return; }
  if (b.dataset.tag) { toggleMark(b.dataset.tag, b.dataset.type, g); return; }
  const act = b.dataset.act;
  if (act === 'last') { S.last = { g, p: D.v[g][2], t: Date.now() }; save(); refreshDecor(); toast(t('markedAt', { a: N(D.v[g][1]), s: surLabel(D.v[g][0]) })); closePop(); }
  else if (act === 'unlast') { clearLast(); closePop(); }
  else if (act === 'play') { closePop(); playFrom(g); }
  else if (act === 'copy') { const v = D.v[g]; const txt = VT[g] + '\n[' + surName(v[0]) + ': ' + v[1] + ']' + (TR ? '\n' + TR[g] : ''); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast(t('copied')), () => toast(t('copyFailed'))); }
  else if (act === 'newA' || act === 'newP') {
    const name = $('#ntName').value.trim(); if (!name) { $('#ntName').focus(); return; }
    let tg = S.tags.find(x => x.name === name); if (!tg) { tg = { id: uid(), name, color: newColor }; S.tags.push(tg); }
    const type = act === 'newA' ? 'a' : 'p';
    if (!S.marks.some(m => m.tag === tg.id && m.type === type && (type === 'a' ? m.g === g : m.p === D.v[g][2]))) toggleMark(tg.id, type, g);
    $('#ntName').value = ''; newColor = COLORS[(COLORS.indexOf(newColor) + 1) % COLORS.length];
    $$('#pop .colors button').forEach(x => x.classList.toggle('on', x.dataset.c === newColor));
  }
});
$('#pop').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'ntName') $('#pop [data-act="newA"]').click(); });
$('#pop').addEventListener('focusin', e => { if (e.target.id === 'ntName' && isPhone()) { const p = $('#pop'); p.style.top = '60px'; p.style.left = '10px'; } });
book.addEventListener('click', e => {
  if (flipping) return;
  const a = e.target.closest('.a');
  if (a) { e.stopPropagation(); const g = +a.dataset.g; if (selG === g) { closePop(); return; } openPop(g, e.clientX, e.clientY); }
  else closePop();
});
document.addEventListener('click', e => { if (!e.target.closest('#pop') && !e.target.closest('#book')) closePop(); });

/* ---------- drawer ---------- */
function openDrawer(tab) { $('#drawer').classList.add('on'); $('#scrim').classList.add('on'); if (tab) setTab(tab); }
function closeDrawer() { $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); }
function setTab(tb) { $$('.tab').forEach(b => b.classList.toggle('on', b.dataset.t === tb)); $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + tb));
  if (tb === 'search') setTimeout(() => $('#sIn').focus(), 250); if (tb === 'tags') renderTags(); }
$$('.tab').forEach(b => b.onclick = () => setTab(b.dataset.t));
$('#scrim').onclick = closeDrawer; $('#closeDr').onclick = closeDrawer;
$('#menuBtn').onclick = () => openDrawer(); $('#searchBtn').onclick = () => openDrawer('search'); $('#tagsBtn').onclick = () => openDrawer('tags');

function renderSurList() {
  const raw = $('#surFilter').value || ''; const f = normalize(raw), fe = raw.trim().toLowerCase(), fn = toEn(raw.trim());
  $('#surList').innerHTML = D.sur.map((s, i) => {
    const n = i + 1;
    if (raw.trim() && !normalize(s[0]).includes(f) && !String(n).startsWith(fn) && !s[3].toLowerCase().includes(fe)) return '';
    return '<div class="row" data-s="' + n + '"><div class="num"><b>' + N(n) + '</b></div><div class="nm"><div class="q">' + s[0] + '</div><div class="meta">' + (S.lang === 'en' ? esc(s[3]) + ' · ' : '') + (s[2] ? t('madani') : t('makki')) + ' · ' + N(s[1]) + ' ' + t('ayahsWord') + '</div></div><div class="meta">' + t('pageShort') + ' ' + N(D.v[surStart[n]][2]) + '</div></div>';
  }).join('');
}
$('#surList').onclick = e => { const r = e.target.closest('.row'); if (!r) return; closeDrawer(); goAyah(surStart[+r.dataset.s]); };
$('#surFilter').oninput = renderSurList;
function renderGoto() { const v = $('#gSur').value || 1; $('#gSur').innerHTML = D.sur.map((s, i) => '<option value="' + (i + 1) + '">' + N(i + 1) + '. ' + esc(S.lang === 'en' ? s[3] : s[0]) + '</option>').join(''); $('#gSur').value = v; }
$('#gGo').onclick = () => { const s = +$('#gSur').value; let a = parseInt(toEn($('#gAya').value)) || 1; a = Math.max(1, Math.min(D.sur[s - 1][1], a)); closeDrawer(); goAyah(gOf(s, a)); };
$('#gAya').onkeydown = e => { if (e.key === 'Enter') $('#gGo').click(); };
function renderJuz() {
  let h = '';
  for (let j = 1; j <= 30; j++) { const g = juzStart[j]; const v = D.v[g];
    h += '<div class="row" data-g="' + g + '"><div class="num"><b>' + N(j) + '</b></div><div class="nm"><div class="q" style="font-size:19px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + VT[g].split(' ').slice(0, 5).join(' ') + '</div><div class="meta">' + esc(t('surahWord') + ' ' + surLabel(v[0])) + ' · ' + t('ayah') + ' ' + N(v[1]) + '</div></div><div class="meta">' + t('pageShort') + ' ' + N(v[2]) + '</div></div>'; }
  $('#juzList').innerHTML = h;
}
$('#juzList').onclick = e => { const r = e.target.closest('.row'); if (!r) return; closeDrawer(); goAyah(+r.dataset.g); };

function renderTags() {
  let h = '';
  if (S.last) { const v = D.v[S.last.g]; h += '<div class="sec">' + t('readingPlace') + '</div><div class="mk" data-g="' + S.last.g + '"><span style="color:#c0392b">🔖</span><div class="x">' + esc(t('surahWord') + ' ' + surLabel(v[0])) + ' · ' + t('ayah') + ' ' + N(v[1]) + ' · ' + t('pageWord') + ' ' + N(v[2]) + '</div><button class="del" data-unlast="1" title="' + t('removeMark') + '">✕</button></div>'; }
  h += '<div class="sec">' + t('tagsTitle') + '</div>';
  if (!S.tags.length) h += '<div class="empty">' + t('tagsEmpty') + '</div>';
  for (const tg of S.tags) {
    const ms = S.marks.filter(m => m.tag === tg.id).sort((a, b) => a.p - b.p || a.g - b.g);
    h += '<div class="tag-h"><span class="dot" style="background:' + tg.color + '"></span><span class="n">' + esc(tg.name) + '</span><span class="c">' + t('items', { n: N(ms.length) }) + '</span><button class="del" data-ren="' + tg.id + '" title="' + t('rename') + '">✎</button><button class="del" data-deltag="' + tg.id + '" title="' + t('deleteTag') + '">✕</button></div>';
    for (const m of ms) { const v = D.v[m.g];
      h += '<div class="mk" data-g="' + m.g + '" data-p="' + m.p + '" data-type="' + m.type + '">' + (m.type === 'a' ? '<div class="x"><span class="meta">' + esc(surLabel(v[0])) + ' ' + N(v[1]) + ' — </span><span class="q">' + VT[m.g].split(' ').slice(0, 7).join(' ') + '</span></div>' : '<div class="x">📄 ' + t('pageWord') + ' ' + N(m.p) + ' <span class="meta">(' + esc(t('surahWord') + ' ' + surLabel(pageMeta(m.p).s)) + ')</span></div>') + '<button class="del" data-delmark="' + m.id + '" title="' + t('delete') + '">✕</button></div>'; }
  }
  h += '<div class="sec">' + t('backup') + '</div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="expBtn">' + t('saveBackup') + '</button><button class="btn" id="impBtn">' + t('restoreBackup') + '</button></div><div class="hint">' + t('storedHere') + '</div>';
  $('#tagList').innerHTML = h;
}
function renderAbout() {   // "About" tab: developer credit and data sources
  $('#aboutBox').innerHTML = '<div class="credit">' + t('credit') + '</div><div class="sec">' + t('sources') + '</div><div class="hint srcs">' + sourcesHTML() + '</div>';
}
function sourcesHTML() {
  // one entry per source: its name in the UI language, then the source (in English, left-to-right)
  const fa = S.lang === 'fa', items = [
    [fa ? 'متن و فونت قرآن (عثمان طه)' : 'Quran text & font (Uthman Taha)', 'King Fahd Glorious Quran Printing Complex (KFGQPC, Uthmanic Hafs v18)'],
    [fa ? 'صفحه‌بندی مصحف مدینه' : 'Madinah Mushaf page layout', 'KFGQPC + quran.com'],
    ...CAT.translations.map(x => [nm(x.name), x.source]), ...CAT.reciters.map(x => [nm(x.name), x.source])];
  return items.map(([n, s]) => '<div class="src"><b>' + esc(n) + '</b><div dir="ltr">' + esc(s) + '</div></div>').join('');
}
$('#tagList').onclick = e => {
  const b = e.target.closest('button');
  if (b && b.dataset.unlast) { clearLast(); return; }
  if (b && b.dataset.delmark) { S.marks = S.marks.filter(m => m.id !== b.dataset.delmark); save(); renderTags(); refreshDecor(); return; }
  if (b && b.dataset.deltag) { const tg = tagById(b.dataset.deltag); if (confirm(t('confirmDeleteTag', { t: tg.name }))) { S.tags = S.tags.filter(x => x.id !== tg.id); S.marks = S.marks.filter(m => m.tag !== tg.id); save(); renderTags(); refreshDecor(); } return; }
  if (b && b.dataset.ren) { const tg = tagById(b.dataset.ren); const n = prompt(t('newName'), tg.name); if (n && n.trim()) { tg.name = n.trim(); save(); renderTags(); refreshDecor(); } return; }
  if (b && b.id === 'expBtn') { const blob = new Blob([JSON.stringify({ tags: S.tags, marks: S.marks, last: S.last }, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mushaf-bookmarks.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); return; }
  if (b && b.id === 'impBtn') { $('#impFile').click(); return; }
  const r = e.target.closest('.mk'); if (!r) return; closeDrawer();
  if (r.dataset.type === 'p') goPage(+r.dataset.p); else goAyah(+r.dataset.g);
};
$('#impFile').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(tx => { const d = JSON.parse(tx); if (!Array.isArray(d.tags) || !Array.isArray(d.marks)) throw 0;
  for (const tg of d.tags) if (!tagById(tg.id)) S.tags.push(tg); for (const m of d.marks) if (!S.marks.some(x => x.id === m.id)) S.marks.push(m); if (d.last && !S.last) S.last = d.last; save(); renderTags(); refreshDecor(); toast(t('restored')); }).catch(() => toast(t('badFile'))); e.target.value = ''; };

/* ---------- search ---------- */
const DIAC = /[ؐ-ًؚ-ٰٟۖ-ۭـ‌‍‎‏٠-٩۰-۹]/;
const CMAP = { 'آ': 'ا', 'أ': 'ا', 'إ': 'ا', 'ٱ': 'ا', 'ٲ': 'ا', 'ٳ': 'ا', 'ى': 'ي', 'ی': 'ي', 'ئ': 'ي', 'ې': 'ي', 'ۍ': 'ي', 'ک': 'ك', 'ڪ': 'ك', 'ؤ': 'و', 'ة': 'ه', 'ۀ': 'ه', 'ہ': 'ه', 'ء': '', 'ـ': '' };
function normMap(s) { let out = '', map = [], sp = true;
  for (let i = 0; i < s.length; i++) { let c = s[i]; if (DIAC.test(c)) continue;
    if (/\s/.test(c) || c === ' ') { if (!sp) { out += ' '; map.push(i); sp = true; } continue; }
    if (c in CMAP) c = CMAP[c]; else c = c.toLowerCase(); if (!c) continue; out += c; map.push(i); sp = false; }
  if (out.endsWith(' ')) { out = out.slice(0, -1); map.pop(); }
  return { n: out, map }; }
const normalize = s => normMap(s).n;
let IDX = null; const TRIDX = {};
function buildIndex() {
  IDX = { im: D.v.map(v => normalize(v[7])), ut: VT.map(x => normalize(x)), vocab: new Map() };
  for (let g = 0; g < NV; g++) for (const w of new Set((IDX.im[g] + ' ' + IDX.ut[g]).split(' '))) { if (!w) continue; if (!IDX.vocab.has(w)) IDX.vocab.set(w, []); IDX.vocab.get(w).push(g); }
}
function lev(a, b, max) { if (Math.abs(a.length - b.length) > max) return max + 1; const m = a.length, n = b.length; let prev = new Array(n + 1), curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) { curr[0] = i; let best = curr[0]; for (let j = 1; j <= n; j++) { curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (curr[j] < best) best = curr[j]; } if (best > max) return max + 1; [prev, curr] = [curr, prev]; }
  return prev[n]; }
function hl(g, q) {
  const tx = VT[g]; if (!q) return tx; const { n, map } = normMap(tx); const qs = Array.isArray(q) ? q : [q]; const ranges = [];
  for (const w of qs) { if (!w) continue; let i = 0; while ((i = n.indexOf(w, i)) >= 0) { let a = map[i], b = map[i + w.length - 1] + 1; while (b < tx.length && DIAC.test(tx[b]) && !/[٠-٩]/.test(tx[b])) b++; ranges.push([a, b]); i += w.length; } }
  if (!ranges.length && IDX) { // spelling differs (imlaei vs uthmani): align by word index
    const iw = IDX.im[g].split(' '); const tw = []; let re = /\S+/g, m;
    while ((m = re.exec(tx))) { if (!/^[٠-٩۞۩]+$/.test(m[0])) tw.push([m.index, m.index + m[0].length]); }
    if (iw.length === tw.length) { const hit = new Set();
      for (const w of qs) { if (!w) continue; const n2 = IDX.im[g]; let i = 0; while ((i = n2.indexOf(w, i)) >= 0) { const a = n2.slice(0, i).split(' ').length - 1, b = n2.slice(0, i + w.length).split(' ').length - 1; for (let k = a; k <= b; k++) hit.add(k); i += w.length; } }
      for (const k of hit) ranges.push(tw[k]); }
  }
  if (!ranges.length) return esc(tx); ranges.sort((x, y) => x[0] - y[0]); let out = '', pos = 0;
  for (const [a, b] of ranges) { if (a < pos) continue; out += esc(tx.slice(pos, a)) + '<mark>' + esc(tx.slice(a, b)) + '</mark>'; pos = b; }
  return out + esc(tx.slice(pos));
}
function hlTr(g, q) { const tx = TR[g]; const { n, map } = normMap(tx); let out = '', pos = 0, i = 0;
  while (q && (i = n.indexOf(q, i)) >= 0) { const a = map[i], b = map[i + q.length - 1] + 1; if (a >= pos) { out += esc(tx.slice(pos, a)) + '<mark>' + esc(tx.slice(a, b)) + '</mark>'; pos = b; } i += q.length; }
  return out + esc(tx.slice(pos)); }
let lastRes = null;
function doSearch() {
  const raw = $('#sIn').value.trim(); const out = $('#sOut');
  if (!raw) { out.innerHTML = ''; return; }
  const ref = toEn(raw).match(/^(\d{1,3})\s*[:：.\/\-]\s*(\d{1,3})$/);
  if (ref) { const s = +ref[1], a = +ref[2]; if (s >= 1 && s <= 114 && a >= 1 && a <= D.sur[s - 1][1]) { out.innerHTML = '<div class="sec">' + t('goToAyah') + '</div>' + resRow(gOf(s, a), null); return; } }
  if (/^\d+$/.test(toEn(raw))) { const p = +toEn(raw); if (p >= 1 && p <= NP) { out.innerHTML = '<div class="sec">' + t('goToPage') + '</div><div class="res" data-page="' + p + '"><div class="ref"><span>' + t('pageWord') + ' ' + N(p) + '</span></div></div>'; return; } }
  if (!IDX) buildIndex();
  const q = normalize(raw); if (q.replace(/ /g, '').length < 2) { out.innerHTML = '<div class="hint">' + t('minChars') + '</div>'; return; }
  const words = q.split(' ').filter(Boolean);
  const exact = [], allw = [], seen = new Set();
  for (let g = 0; g < NV; g++) { if (IDX.im[g].includes(q) || IDX.ut[g].includes(q)) { exact.push(g); seen.add(g); } }
  if (words.length > 1) for (let g = 0; g < NV; g++) { if (seen.has(g)) continue; const tx = IDX.im[g] + ' | ' + IDX.ut[g]; if (words.every(w => tx.includes(w))) { allw.push(g); seen.add(g); } }
  const simWords = new Map();
  for (const w of words) { if (w.length < 3 || /[a-z]/.test(w)) continue; const max = w.length >= 6 ? 2 : 1; const list = [];
    for (const [vw, gs] of IDX.vocab) { if (vw.includes(w)) continue; const d = lev(w, vw, max); if (d <= max) list.push([vw, d, gs.length]); }
    list.sort((a, b) => a[1] - b[1] || b[2] - a[2]); simWords.set(w, list.slice(0, 24)); }
  const sim = []; const simHL = new Map();
  if (simWords.size) {
    const sets = words.map(w => ({ alts: [w, ...(simWords.get(w) || []).map(x => x[0])] }));
    for (let g = 0; g < NV; g++) { if (seen.has(g)) continue; const tx = IDX.im[g] + ' ' + IDX.ut[g]; const tw = ' ' + tx + ' '; let ok = true, hit = [];
      for (const { alts } of sets) { const f = alts.find((a, i) => i === 0 ? tx.includes(a) : tw.includes(' ' + a + ' ')); if (!f) { ok = false; break; } hit.push(f); }
      if (ok && hit.some((h, i) => h !== words[i])) { sim.push(g); simHL.set(g, hit); if (sim.length >= 400) break; } }
  }
  const tr = [];
  if (TR) { if (!TRIDX[TRM.id]) TRIDX[TRM.id] = TR.map(x => normalize(x)); const ix = TRIDX[TRM.id]; for (let g = 0; g < NV; g++) if (!seen.has(g) && ix[g].includes(q)) tr.push(g); }
  lastRes = { q, words, exact, allw, sim, simHL, simWords, tr, shown: { exact: 60, allw: 40, sim: 40, tr: 40 } };
  renderResults();
}
function resRow(g, q, trq) { const v = D.v[g]; return '<div class="res" data-g="' + g + '"><div class="ref"><span>' + esc(surLabel(v[0])) + ' · ' + t('ayah') + ' ' + N(v[1]) + '</span><span>' + t('pageWord') + ' ' + N(v[2]) + ' · ' + t('juzWord') + ' ' + N(v[3]) + '</span></div><div class="q">' + (q ? hl(g, q) : esc(VT[g])) + '</div>' +
  (TR ? '<div class="rtr"' + trAttrs() + '>' + (trq != null ? hlTr(g, trq) : esc(TR[g])) + '</div>' : '') + '</div>'; }
function renderResults() {
  const R = lastRes; if (!R) return; let h = '';
  const total = R.exact.length + R.allw.length + R.sim.length + R.tr.length;
  if (!total) h += '<div class="empty">' + t('notFound') + '</div>';
  const sec = (title, key, arr, hlf, trq) => { if (!arr.length) return ''; let s = '<div class="sec">' + title + ' (' + N(arr.length) + ')</div>';
    s += arr.slice(0, R.shown[key]).map(g => resRow(g, hlf(g), trq)).join('');
    if (arr.length > R.shown[key]) s += '<button class="btn more" data-more="' + key + '">' + t('more') + '</button>'; return s; };
  h += sec(t('exactMatch'), 'exact', R.exact, () => R.q);
  h += sec(t('allWords'), 'allw', R.allw, () => R.words);
  const chips = [...R.simWords.values()].flat();
  if (chips.length) h += '<div class="sec">' + t('similarWords') + '</div><div class="chips">' + chips.slice(0, 30).map(([w, d, n]) => '<button class="chip" data-sw="' + esc(w) + '">' + esc(w) + ' <span class="meta">' + N(n) + '</span></button>').join('') + '</div>';
  h += sec(t('similarAyahs'), 'sim', R.sim, g => R.simHL.get(g));
  if (TR) h += sec(t('foundInTranslation', { t: nm(TRM.short) }), 'tr', R.tr, () => null, R.q);
  $('#sOut').innerHTML = '<div class="hint">' + t('found', { n: N(total) }) + '</div>' + h;
}
let sT; $('#sIn').addEventListener('input', () => { clearTimeout(sT); sT = setTimeout(doSearch, 250); });
$('#sIn').addEventListener('keydown', e => { if (e.key === 'Enter') { clearTimeout(sT); doSearch(); } });
$('#sOut').onclick = e => {
  const m = e.target.closest('[data-more]'); if (m) { lastRes.shown[m.dataset.more] += 100; renderResults(); return; }
  const c = e.target.closest('[data-sw]'); if (c) { $('#sIn').value = c.dataset.sw; doSearch(); return; }
  const r = e.target.closest('.res'); if (!r) return;
  if (innerWidth < 900) closeDrawer();
  if (r.dataset.page) goPage(+r.dataset.page); else goAyah(+r.dataset.g);
};

/* ---------- audio ---------- */
const AU = { el: new Audio(), rec: null, timings: {}, s: 0, g: null, i: -1, w: 0, raf: 0, loading: false, mode: 'surah', ag: null, basm: false, pre: null };
async function loadSrc(url) { if (AU.src === url) return; AU.el.src = url; AU.src = url; await new Promise((res, rej) => { AU.el.onloadedmetadata = res; AU.el.onerror = () => rej(new Error('audio')); }); }
const curSurah = () => AU.pre ? AU.pre.s : AU.s;
AU.el.preload = 'auto';
const recMeta = () => CAT.reciters.find(r => r.id === S.reciter) || CAT.reciters[0];
const pad3 = n => String(n).padStart(3, '0');
// Local surah files on the web host when the build ships them (rec.audio); otherwise the reciter's online source.
const localAudio = rec => IS_WEB && !!rec.audio;
function audioURL(rec, s) { const tpl = localAudio(rec) ? rec.audio : (rec.remote || rec.audio); return tpl.replace('{sss}', pad3(s)).replace('{s}', String(s)); }
// Reciter that only exists online as one file per ayah (e.g. EveryAyah), with no local surah files: stream ayah by ayah.
const ayahMode = rec => !localAudio(rec) && !!rec.remoteAyah;
const ayahURL = (rec, s, a) => rec.remoteAyah.replace('{sss}', pad3(s)).replace('{aaa}', pad3(a));
async function playAyah(g, withBasmala) {
  const s = D.v[g][0], a = D.v[g][1];
  if (AU.s !== s) { AU.s = s; updateDlBtn(); } AU.ag = g; AU.basm = !!withBasmala && !AU.rec.basmalaInAyah1 && a === 1 && s !== 1 && s !== 9;  // some reciters' ayah-1 files already include it
  const url = AU.basm ? ayahURL(AU.rec, 1, 1) : ayahURL(AU.rec, s, a);
  AU.el.src = url; AU.src = url; await AU.el.play(); tick();
}
async function recTimings(rec) { if (!AU.timings[rec.id]) AU.timings[rec.id] = await loadJSON(rec.timings); return AU.timings[rec.id]; }
function showPlayer(on) { const was = !$('#player').hidden; $('#player').hidden = !on; if (was !== on) layout(); }
function setPlayIcon() { $('#plPlay').innerHTML = AU.el.paused ? '<svg viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>'; $('#plRep').classList.toggle('on', !!S.repeat); }
async function playFrom(g) {
  const rec = recMeta(); if (!rec) return;
  const s = D.v[g][0], a = D.v[g][1];
  AU.rec = rec; AU.loading = true; showPlayer(true); $('#plWhat').textContent = t('audioLoading'); $('#plWho').textContent = nm(rec.name);
  AU.mode = ayahMode(rec) ? 'ayah' : 'surah';
  if (AU.mode === 'ayah') {
    try { AU.g = null; await playAyah(g, true); } catch (e) { console.warn(e); toast(t('audioFailed')); stopAudio(); } finally { AU.loading = false; }
    return;
  }
  try {
    const T = await recTimings(rec); AU.pre = null;
    // surah files that start directly with ayah 1 (e.g. Minshawi): play the reciter's own basmala (start of al-Fatiha) first
    if (a === 1 && s !== 1 && s !== 9 && !rec.basmalaInAyah1) {
      try { await loadSrc(audioURL(rec, 1)); AU.pre = { s, end: T[1][0][1] }; AU.s = 1; AU.el.currentTime = 0; AU.i = -1; AU.g = null;
        if (!visiblePages().includes(D.v[g][2])) goPage(D.v[g][2], { keepPop: true });
        $('#plWhat').textContent = t('basmalaLabel', { s: surLabel(s) }); await AU.el.play(); updateDlBtn(); return; }
      catch (e) { AU.pre = null; console.warn('basmala skipped', e); }   // e.g. offline and surah 1 not saved
    }
    await loadSrc(audioURL(rec, s)); AU.s = s;
    const row = T[s][a - 1];
    AU.el.currentTime = a === 1 ? 0 : row[0] / 1000;    // ayah 1: include the basmala / opening
    AU.i = -1; AU.g = null; await AU.el.play();
  } catch (e) { console.warn(e); toast(t('audioFailed')); stopAudio(); return; }
  finally { AU.loading = false; }
  updateDlBtn(); tick();
}
function stopAudio() { AU.pre = null; AU.el.pause(); cancelAnimationFrame(AU.raf); clearPlaying(); AU.g = null; AU.i = -1; showPlayer(false); }
function clearPlaying() { book.querySelectorAll('.a.play').forEach(a => a.classList.remove('play')); book.querySelectorAll('.w.pw').forEach(w => w.classList.remove('pw')); }
function markPlaying(root) {
  (root || book).querySelectorAll('.a.play').forEach(a => a.classList.remove('play')); (root || book).querySelectorAll('.w.pw').forEach(w => w.classList.remove('pw'));
  if (AU.g == null) return;
  (root || book).querySelectorAll('.a[data-g="' + AU.g + '"]').forEach(a => a.classList.add('play'));
  if (AU.w) (root || book).querySelectorAll('.a[data-g="' + AU.g + '"] .w[data-w="' + AU.w + '"]').forEach(w => w.classList.add('pw'));
}
function setCurrent(g, w) {   // highlight ayah g (and word w), turn/scroll the page to it
  const newAyah = g !== AU.g; AU.g = g; AU.w = w; AU.i = D.v[g][1] - 1;
  $('#plWhat').textContent = t('surahWord') + ' ' + surLabel(D.v[g][0]) + ' · ' + t('ayah') + ' ' + N(D.v[g][1]);
  if (newAyah && !visiblePages().includes(D.v[g][2]) && !flipping) goPage(D.v[g][2], { keepPop: true });
  markPlaying();
  if (newAyah && FLOW) { const el = book.querySelector('.slot .a[data-g="' + g + '"]'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
}
function tick() {
  cancelAnimationFrame(AU.raf);
  if (AU.loading) return;   // a new file is loading: its time position does not belong to the current surah yet
  if (AU.mode === 'ayah') { if (AU.ag != null && AU.ag !== AU.g) setCurrent(AU.ag, 0); return; }
  if (AU.pre) {   // basmala pre-roll, then the surah itself
    if (AU.el.currentTime * 1000 >= AU.pre.end - 30) { const s = AU.pre.s; AU.pre = null; AU.el.pause(); AU.loading = true;
      loadSrc(audioURL(AU.rec, s)).then(() => { AU.s = s; AU.el.currentTime = 0; AU.i = -1; AU.loading = false; return AU.el.play(); }).catch(() => { AU.loading = false; toast(t('audioFailed')); stopAudio(); }); return; }
    if (!AU.el.paused) AU.raf = requestAnimationFrame(tick); return;
  }
  const T = AU.timings[AU.rec && AU.rec.id]; if (!T || !T[AU.s]) return;
  const rows = T[AU.s]; const ms = AU.el.currentTime * 1000;
  let i = AU.i >= 0 && rows[AU.i] && ms >= rows[AU.i][0] ? AU.i : 0;
  while (i < rows.length - 1 && ms >= rows[i][1]) i++;
  if (S.repeat && AU.i >= 0 && i !== AU.i && !AU.el.paused) { AU.el.currentTime = rows[AU.i][0] / 1000; i = AU.i; }  // repeat current ayah
  const row = rows[i]; let w = 0; const rel = (ms - row[0]) / 10;
  for (let j = 2; j < row.length; j += 3) if (rel >= row[j + 1] && rel < row[j + 2]) { w = row[j]; break; }
  if (!w && AU.i === i) w = AU.w;   // keep last word during short gaps
  const g = gOf(AU.s, i + 1);
  if (g !== AU.g || w !== AU.w) setCurrent(g, w);
  if (!AU.el.paused) AU.raf = requestAnimationFrame(tick);
}
AU.el.addEventListener('play', () => { setPlayIcon(); tick(); });
AU.el.addEventListener('pause', setPlayIcon);
AU.el.addEventListener('timeupdate', () => { if (!AU.el.paused) tick(); });   // keeps going when animation frames are throttled (background tab, screen off)
AU.el.addEventListener('ended', () => {
  if (AU.mode === 'ayah') {   // per-ayah streaming: basmala -> ayah -> next ayah (or repeat)
    if (AU.basm) { AU.basm = false; AU.el.src = ayahURL(AU.rec, D.v[AU.ag][0], D.v[AU.ag][1]); AU.el.play(); return; }
    if (S.repeat) { AU.el.currentTime = 0; AU.el.play(); return; }
    if (AU.ag + 1 < NV) playAyah(AU.ag + 1, true).catch(() => { toast(t('audioFailed')); stopAudio(); }); else stopAudio();
    return;
  }
  if (AU.s < 114) playFrom(surStart[AU.s + 1]); else stopAudio();
});
$('#playBtn').onclick = () => { if (!$('#player').hidden && !AU.loading) { if (AU.el.paused) AU.el.play(); else AU.el.pause(); return; } playFrom(pageFirst[cur]); };
$('#plPlay').onclick = () => { if (AU.g == null && !AU.loading) { playFrom(pageFirst[cur]); return; } if (AU.el.paused) AU.el.play(); else AU.el.pause(); };
$('#plStop').onclick = stopAudio; $('#plClose').onclick = stopAudio;
$('#plRep').onclick = () => { S.repeat = !S.repeat; save(); setPlayIcon(); toast(S.repeat ? t('repeatOn') : t('repeatOff')); };
/* offline audio: save a whole surah into the Cache Storage used by the service worker */
const AUDIO_CACHE = 'quran-audio-v1';
const canOffline = () => IS_WEB && 'caches' in window && navigator.serviceWorker && navigator.serviceWorker.controller;
async function isCached(url) { try { const c = await caches.open(AUDIO_CACHE); return !!(await c.match(new URL(url, location.href).href)); } catch (e) { return false; } }
// Files of one surah: a single surah file, or one file per ayah (saved in order, so the last one marks a complete save).
// `extra` = shared files the surah also needs (the basmala), kept when the surah is removed.
function surahFiles(rec, s) {
  const abs = u => new URL(u, location.href).href, needBasm = !rec.basmalaInAyah1 && s !== 1 && s !== 9;
  if (ayahMode(rec)) { const n = (s < 114 ? surStart[s + 1] : NV) - surStart[s], own = [];
    for (let a = 1; a <= n; a++) own.push(abs(ayahURL(rec, s, a)));
    return { own, extra: needBasm ? [abs(ayahURL(rec, 1, 1))] : [] }; }
  return { own: [abs(audioURL(rec, s))], extra: needBasm ? [abs(audioURL(rec, 1))] : [] };   // basmala comes from the start of surah 1
}
async function updateDlBtn() { const b = $('#plDl'); b.hidden = !IS_WEB; if (!IS_WEB || !AU.rec) return; const f = surahFiles(AU.rec, curSurah()).own; const on = await isCached(f[f.length - 1]); b.classList.toggle('on', on); b.title = on ? t('saved') : t('downloadSurah'); }
$('#plDl').onclick = async () => {
  if (!canOffline()) { toast(t('dlNotAvailable')); return; }
  const s = curSurah(), rec = AU.rec, name = surLabel(s), { own, extra } = surahFiles(rec, s);
  const c = await caches.open(AUDIO_CACHE);
  if (await c.match(own[own.length - 1])) { if (confirm(t('dlRemove', { s: name }))) { await Promise.all(own.map(u => c.delete(u))); toast(t('dlRemoved')); updateDlBtn(); } return; }
  toast(t('dlStart', { s: name })); $('#plDl').classList.add('busy');
  const get = async u => { if (await c.match(u)) return; const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error(u); await c.put(u, r); };
  try { for (let i = 0; i < own.length - 1; i += 6) await Promise.all(own.slice(i, Math.min(i + 6, own.length - 1)).map(get));
    for (const u of extra) await get(u);
    await get(own[own.length - 1]);
    await recTimings(rec); toast(t('dlDone', { s: name })); }
  catch (e) { console.warn(e); toast(t('dlFailed')); }
  $('#plDl').classList.remove('busy'); updateDlBtn();
};

/* ---------- settings panel ---------- */
function fillSelects() {
  $('#trSel').innerHTML = '<option value="">' + esc(t('noTranslation')) + '</option>' + CAT.translations.map(x => '<option value="' + x.id + '">' + esc(nm(x.name)) + '</option>').join('');
  $('#trSel').value = S.trans || '';
  $('#recSel').innerHTML = CAT.reciters.map(x => '<option value="' + x.id + '">' + esc(nm(x.name)) + '</option>').join('');
  $('#recSel').value = recMeta() ? recMeta().id : '';
  $('#recSel').closest('.grp').hidden = !CAT.reciters.length;
}
function syncSet() {
  $$('#setp [data-k="lang"] button').forEach(b => b.classList.toggle('on', b.dataset.v === S.lang));
  $$('#setp [data-k="theme"] button').forEach(b => b.classList.toggle('on', b.dataset.v === S.theme));
  const mode = FLOW ? 'flow' : 'mushaf'; $$('#setp [data-k="mode"] button').forEach(b => b.classList.toggle('on', b.dataset.v === mode));
  $$('#setp [data-k="view"] button').forEach(b => { b.classList.toggle('on', b.dataset.v === (S.view || 'auto')); b.disabled = FLOW; });
  $('#viewGrp').style.display = isPhone() ? 'none' : '';
  $('#fzGrp').style.display = FLOW ? '' : 'none'; $('#fzVal').textContent = N(fzBase());
}
$('#setBtn').onclick = e => { e.stopPropagation(); closePop(); fillSelects(); syncSet(); $('#setp').classList.toggle('on'); };
$('#setp').addEventListener('click', e => {
  e.stopPropagation(); const b = e.target.closest('button'); if (!b || b.disabled) return;
  const k = b.parentElement.dataset.k;
  if (k === 'lang') { S.lang = b.dataset.v; save(); applyLang(); refreshTexts(); fillSelects(); }
  else if (k === 'theme') { S.theme = b.dataset.v; save(); applyTheme(); }
  else if (k === 'mode') { S.mode = b.dataset.v; save(); layout(); }
  else if (k === 'view') { S.view = b.dataset.v; save(); layout(); }
  else if (b.dataset.fz) { S.fz = Math.max(16, Math.min(48, fzBase() + (+b.dataset.fz))); save(); render(); }
  syncSet();
});
$('#trSel').onchange = async () => {
  const id = $('#trSel').value; if (id) toast(t('trLoading'));
  const ok = await loadTranslation(id);
  if (!ok) { toast(t('trFailed')); $('#trSel').value = S.trans || ''; return; }
  S.trans = id; save(); layout(); if (lastRes) doSearch();
  if (id && !FLOW && !two) toast(t('trPhoneHint')); else toast(id ? t('trOn', { t: nm(TRM.short) }) : t('trOff'));
};
$('#recSel').onchange = () => { S.reciter = $('#recSel').value; save(); if (AU.g != null) { const g = AU.g; AU.s = 0; playFrom(g); } };
document.addEventListener('click', e => { if (!e.target.closest('#setp')) $('#setp').classList.remove('on'); });
function refreshTexts() { renderSurList(); renderJuz(); renderGoto(); renderTags(); renderAbout(); renderResults(); render(); if (AU.g != null) tick(); }

/* ---------- toolbar & input ---------- */
$('#prevBtn').onclick = () => step(-1); $('#nextBtn').onclick = () => step(1);
$('#navPrev').onclick = () => step(-1); $('#navNext').onclick = () => step(1);
$('#pgIn').addEventListener('focus', e => { e.target.value = N(cur); e.target.select(); });
$('#pgIn').addEventListener('keydown', e => { if (e.key === 'Enter') { const p = parseInt(toEn(e.target.value)); if (p >= 1 && p <= NP) { goPage(p); e.target.blur(); } else toast(t('pageRange')); } });
$('#pgIn').addEventListener('blur', () => updateBar());
$('#contBtn').onclick = goLast;
$('#themeBtn').onclick = () => { const curT = document.documentElement.dataset.theme; S.theme = curT === 'dark' ? 'light' : 'dark'; save(); applyTheme(); };
$('#viewBtn').onclick = () => { S.view = isTwo() ? 'one' : 'two'; save(); layout(); toast(isTwo() ? t('twoView') : t('oneView')); };
document.addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea')) return;
  if (e.key === 'ArrowLeft' || e.key === 'PageDown') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowRight' || e.key === 'PageUp') { e.preventDefault(); step(-1); }
  else if (e.key === ' ' && AU.g != null) { e.preventDefault(); $('#plPlay').click(); }
  else if (e.key === ' ') { e.preventDefault(); step(1); }
  else if (e.key === 'Escape') { closePop(); closeDrawer(); }
  else if (e.key === '/' || (e.key === 'f' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); openDrawer('search'); }
});
let tx0 = null, ty0 = null;
$('#stage').addEventListener('touchstart', e => { if (e.touches.length === 1) { tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; } }, { passive: true });
$('#stage').addEventListener('touchend', e => { if (tx0 == null) return; const dx = e.changedTouches[0].clientX - tx0, dy = e.changedTouches[0].clientY - ty0; tx0 = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) step(dx > 0 ? 1 : -1); });
// On phones the on-screen keyboard changes only the height: ignore that, so typing doesn't close popovers.
let rT, lastW = innerWidth, lastH = innerHeight;
addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => {
  const typing = document.activeElement && document.activeElement.matches('input,textarea,select');
  if (innerWidth === lastW && (typing || (isPhone() && Math.abs(innerHeight - lastH) < innerHeight * 0.6 && $('#pop').classList.contains('on')))) return;
  lastW = innerWidth; lastH = innerHeight; closePop(); layout(); }, 150); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
let tT; function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => e.classList.remove('on'), 2800); }

/* ---------- start ---------- */
(async function init() {
  applyLang(); $('#loading').textContent = t('loading');
  try { [D, CAT] = await Promise.all([loadJSON('data/quran.json'), loadJSON('data/catalog.json')]); }
  catch (e) { $('#loading').textContent = 'Error: ' + e.message; return; }
  derive();
  if (S.trans && !(await loadTranslation(S.trans))) { S.trans = ''; }
  renderSurList(); renderJuz(); renderGoto(); renderTags(); renderAbout(); fillSelects(); setPlayIcon(); $('#plDl').hidden = !IS_WEB;
  await document.fonts.load('30px "UthmanTaha"', BASMALA).catch(() => { }); await document.fonts.ready;
  cur = Math.max(1, Math.min(NP, S.page || 1)); layout(); $('#loading').remove();
  if (IS_WEB && 'serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw', e));
})();
