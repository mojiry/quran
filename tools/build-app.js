// Builds both outputs from src/ + build/:
//   upload/Quran/            → upload to the host (PHP entry page, installable PWA, offline support, local audio)
//   Quran-StandAlone.html    → single file (text, translations, timings inline; audio streamed from the internet)
// Usage: node tools/build-app.js [--no-audio]   (--no-audio skips copying mp3 files into web/)
//        node tools/build-app.js --pages[=dist] [--data=data]
//          static site for GitHub Pages (index.html, no local audio: reciters play from their own sites); only that output is written.
//          --data = folder with quran-data.json, translations/ and audio/ (timings); default build/
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const arg = k => { const a = process.argv.find(x => x === '--' + k || x.startsWith('--' + k + '=')); return a === undefined ? null : (a.split('=')[1] || ''); };
const PAGES = arg('pages') !== null;
const ROOT = path.resolve(__dirname, '..'), SRC = path.join(ROOT, 'src'), B = path.resolve(ROOT, arg('data') || 'build');
const WEB = PAGES ? path.resolve(ROOT, arg('pages') || 'dist') : path.join(ROOT, 'upload', 'Quran');   // upload/Quran: upload into public_html → https://MYDOMAIN.COM/Quran
const rd = f => fs.readFileSync(f, 'utf8');
const NO_AUDIO = PAGES || process.argv.includes('--no-audio');

const catalog = JSON.parse(rd(path.join(SRC, 'catalog.json'))); delete catalog._help;
if (PAGES) for (const r of catalog.reciters) delete r.audio;   // no local audio files: the app streams (and saves offline) from r.remote / r.remoteAyah
const quran = rd(path.join(B, 'quran-data.json'));
const css = rd(path.join(SRC, 'app.css')), appJs = rd(path.join(SRC, 'app.js')), i18n = rd(path.join(SRC, 'i18n.js'));
const shell = rd(path.join(SRC, 'shell.html')), page = rd(path.join(SRC, 'page.html'));
const dataFiles = {};   // path in the app -> local file
for (const t of catalog.translations) dataFiles[t.file] = path.join(B, 'translations', t.id + '.json');
for (const r of catalog.reciters) dataFiles[r.timings] = path.join(B, 'audio', r.id + '.json');
for (const [k, f] of Object.entries(dataFiles)) if (!fs.existsSync(f)) throw new Error('missing ' + f + ' for ' + k);

const VERSION = crypto.createHash('sha1').update(quran + css + appJs + i18n + shell + JSON.stringify(catalog) + rd(path.join(SRC, 'sw.js')) + rd(__filename) + (PAGES ? 'pages' : '')).digest('hex').slice(0, 10);
const lalezarRanges = Object.fromEntries(rd(path.join(SRC, 'fonts', 'lalezar-ranges.txt')).trim().split('\n').map(l => l.split('|')));
function fontCss(url) {   // url(name) -> src value
  let s = `@font-face{font-family:"UthmanTaha";src:url(${url('UthmanTaha.woff2')}) format("woff2");font-display:block}\n`;
  s += `@font-face{font-family:"Vazirmatn";src:url(${url('Vazirmatn-var.woff2')}) format("woff2");font-weight:100 900;font-display:swap}\n`;
  for (const sub of ['arabic', 'latin', 'latin-ext']) s += `@font-face{font-family:"Lalezar";src:url(${url('Lalezar-' + sub + '.woff2')}) format("woff2");font-display:swap;unicode-range:${lalezarRanges[sub]}}\n`;
  return s;
}
const fill = (head, scripts) => page.replace('__HEAD__', () => head).replace('__BODY__', () => shell).replace('__SCRIPTS__', () => scripts);

/* ---------------- web ---------------- */
function writeWeb() {
  const w = (rel, content) => { const f = path.join(WEB, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); };
  const cp = (from, rel) => { const f = path.join(WEB, rel); fs.mkdirSync(path.dirname(f), { recursive: true });
    if (!fs.existsSync(f) || fs.statSync(f).size !== fs.statSync(from).size) fs.copyFileSync(from, f); };
  const v = '?v=' + VERSION;
  w('assets/fonts.css', fontCss(n => 'fonts/' + n));
  for (const f of fs.readdirSync(path.join(SRC, 'fonts'))) if (f.endsWith('.woff2')) cp(path.join(SRC, 'fonts', f), 'assets/fonts/' + f);
  w('assets/app.css', css); w('assets/app.js', "window.APP_V='" + VERSION + "';\n" + appJs); w('assets/i18n.js', i18n);
  const icons = fs.existsSync(path.join(SRC, 'icons')) ? fs.readdirSync(path.join(SRC, 'icons')).filter(f => f.endsWith('.png')) : [];
  for (const f of icons) cp(path.join(SRC, 'icons', f), 'assets/icons/' + f);
  // Version tags from file contents, so phones never use stale cached translations, timings or audio.
  const h = buf => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
  const webCat = JSON.parse(JSON.stringify(catalog));
  for (const t of webCat.translations) t.file += '?v=' + h(fs.readFileSync(dataFiles[t.file]));
  for (const r of webCat.reciters) { const tm = fs.readFileSync(dataFiles[r.timings]); const ad = path.join(B, 'audio-64', r.id);
    const sizes = fs.existsSync(ad) ? fs.readdirSync(ad).filter(f => /^\d{3}\.mp3$/.test(f)).map(f => f + ':' + fs.statSync(path.join(ad, f)).size).join(',') : '';
    r.timings += '?v=' + h(tm); if (r.audio) r.audio += '?v=' + h(Buffer.concat([tm, Buffer.from(sizes)])); }
  w('data/quran.json', quran); w('data/catalog.json', JSON.stringify(webCat));
  for (const [k, f] of Object.entries(dataFiles)) cp(f, k);
  const head = [
    '<link rel="manifest" href="manifest.webmanifest">',
    '<link rel="icon" type="image/png" sizes="192x192" href="assets/icons/icon-192.png">',
    '<link rel="apple-touch-icon" href="assets/icons/apple-touch-icon.png">',
    '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">',
    '<link rel="preload" href="assets/fonts/UthmanTaha.woff2" as="font" type="font/woff2" crossorigin>',
    `<link rel="stylesheet" href="assets/fonts.css${v}">`, `<link rel="stylesheet" href="assets/app.css${v}">`,
  ].join('\n');
  // Self-repair: if an older installed version served stale scripts with this page, drop the cached app files once and reload.
  const heal = `<script>(function(){var k='quran-heal-${VERSION}';try{if(window.APP_V==='${VERSION}'){sessionStorage.removeItem(k);return;}
if(sessionStorage.getItem(k)||!('caches' in window))return;sessionStorage.setItem(k,'1');
caches.keys().then(function(ks){return Promise.all(ks.filter(function(n){return n.indexOf('quran-core-')===0;}).map(function(n){return caches.delete(n);}));})
.then(function(){return navigator.serviceWorker?navigator.serviceWorker.getRegistrations():[];}).then(function(rs){return Promise.all(rs.map(function(r){return r.update().catch(function(){});}));})
.then(function(){location.reload();},function(){location.reload();});}catch(e){}})();</script>`;
  const scripts = `<script src="assets/i18n.js${v}"></script>\n<script src="assets/app.js${v}"></script>\n${heal}`;
  if (PAGES) w('index.html', fill(head, scripts));
  else w('index.php', "<?php header('Cache-Control: no-cache'); /* Mushaf web app — static page; PHP only sets headers. */ ?>\n" + fill(head, scripts));
  w('manifest.webmanifest', JSON.stringify({
    name: 'مصحف شریف — The Holy Quran', short_name: 'مصحف', description: 'مصحف شریف با خط عثمان طه، ترجمه و تلاوت',
    start_url: './', scope: './', display: 'standalone', dir: 'rtl', lang: 'fa', background_color: '#e9e2d3', theme_color: '#1d4a3b',
    icons: [{ src: 'assets/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'assets/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'assets/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
  }, null, 1));
  const precache = ['./', 'manifest.webmanifest', 'assets/fonts.css' + v, 'assets/app.css' + v, 'assets/i18n.js' + v, 'assets/app.js' + v,
    ...fs.readdirSync(path.join(SRC, 'fonts')).filter(f => f.endsWith('.woff2')).map(f => 'assets/fonts/' + f),
    ...icons.map(f => 'assets/icons/' + f), 'data/quran.json', 'data/catalog.json'];
  w('sw.js', rd(path.join(SRC, 'sw.js')).replace('__VERSION__', VERSION).replace('__PRECACHE__', JSON.stringify(precache)));
  if (PAGES) w('.nojekyll', ''); else w('.htaccess', rd(path.join(SRC, 'htaccess.txt')));
  let audio = 0;
  if (!NO_AUDIO) for (const r of catalog.reciters) {
    const dir = path.join(B, 'audio-64', r.id); if (!fs.existsSync(dir)) { console.log('no encoded audio for', r.id); continue; }
    for (const f of fs.readdirSync(dir)) if (/^\d{3}\.mp3$/.test(f)) { cp(path.join(dir, f), r.audio.replace('{sss}', f.slice(0, 3))); audio++; }
  }
  console.log(path.relative(ROOT, WEB).replace(/\\/g, '/') + '/ written, version', VERSION, '| audio files', audio);
}

/* ---------------- standalone ---------------- */
function writeStandalone() {
  const b64 = n => 'data:font/woff2;base64,' + fs.readFileSync(path.join(SRC, 'fonts', n)).toString('base64');
  // Lalezar latin subsets are only used for the credit line in English; keep the file smaller by inlining Arabic only
  const fonts = fontCss(n => n.startsWith('Lalezar-latin') ? 'about:blank' : b64(n)).split('\n').filter(l => !l.includes('about:blank')).join('\n');
  const files = { 'data/quran.json': JSON.parse(quran), 'data/catalog.json': catalog };
  for (const [k, f] of Object.entries(dataFiles)) files[k] = JSON.parse(rd(f));
  const json = JSON.stringify(files).replace(/<\//g, '<\\/');
  const head = '<style>\n' + fonts + '\n' + css + '\n</style>';
  const scripts = '<script type="application/json" id="qinline">' + json + '</script>\n' +
    '<script>window.QURAN_INLINE={files:JSON.parse(document.getElementById("qinline").textContent)};</script>\n' +
    '<script>\n' + i18n + '\n</script>\n<script>\n' + appJs + '\n</script>';
  const out = path.join(ROOT, 'Quran-StandAlone.html');
  fs.writeFileSync(out, fill(head, scripts));
  console.log('Quran-StandAlone.html written', (fs.statSync(out).size / 1e6).toFixed(2) + 'MB');
}

writeWeb(); if (!PAGES) writeStandalone();
