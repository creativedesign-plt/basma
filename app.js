window.BASMA_LOGO='icons/cd-logo.png';
/* بصمة — منصة الحضور الذكي | Creative Design © 2026
   الواجهة: كل البيانات على خادم المؤسسة، والمتصفح لا يحفظ إلا الجلسة المؤقتة وقائمة التسجيلات المعلّقة. */
'use strict';
(() => {
const VER = '1.1.0';
const CFG = window.BASMA_CONFIG || {};
const $ = id => document.getElementById(id);
const qa = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RANK = {owner:5, manager:4, supervisor:3, gate:2, viewer:1, member:0};
const ls = { get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }, set(k,v){ try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k,v); } catch(e){} } };
const ss = ls; /* الجلسة تبقى بعد التحديث */
const SRV_RX = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,140}\/exec$/;
const S = { srv:'', tok:'', user:null, set:{}, people:[], att:[], events:[], today:'', cats:[], roles:{}, view:'', skew:0, byId:{}, recent:[], sound: ls.get('basma_sound') !== '0', last:{} };
const PAGES = [
  {k:'home', t:'الرئيسية', i:'i-home', need:1},
  {k:'scan', t:'التسجيل', i:'i-finger', need:2, fab:true},
  {k:'people', t:'الأشخاص', i:'i-users', need:3},
  {k:'events', t:'الفعاليات', i:'i-event', need:3},
  {k:'reports', t:'التقارير', i:'i-chart', need:1},
  {k:'team', t:'الفريق', i:'i-team', need:4},
  {k:'settings', t:'الإعدادات', i:'i-gear', need:4}
];
const DAYS = ['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const ST = {p:'حاضر', l:'متأخر', a:'غائب', o:'انصرف', v:'إجازة/عذر', w:'لم يصل'};
const rank = () => RANK[S.user && S.user.r] || 0;
const can = n => rank() >= n;
const needOf = v => ({gate:2, supervisor:3, manager:4, owner:5}[v] || 1);

/* ---------------- أدوات ---------------- */
function toast(m, bad){ const t = $('toast'); t.textContent = m; t.className = 'toast on' + (bad ? ' bad' : ''); clearTimeout(toast.h); toast.h = setTimeout(() => t.className = 'toast', bad ? 4200 : 2600); }
function nonce(){ if (crypto.randomUUID) return crypto.randomUUID(); const a = new Uint8Array(16); crypto.getRandomValues(a); return [...a].map(b => b.toString(16).padStart(2,'0')).join(''); }
const pad = n => String(n).padStart(2,'0');
function ymd(d){ d = d || new Date(Date.now() + S.skew); return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate()); }
function hm(d){ d = d || new Date(Date.now() + S.skew); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
const toMin = t => { const m = String(t||'').match(/^(\d{1,2}):(\d{2})/); return m ? +m[1]*60 + +m[2] : 0; };
const t12 = t => { if (!t) return '—'; let [h,m] = t.split(':').map(Number); const ap = h < 12 ? 'ص' : 'م'; h = h % 12 || 12; return h + ':' + pad(m) + ' ' + ap; };
const initials = n => String(n||'؟').trim().split(/\s+/).slice(0,2).map(w => w[0]).join(' ');
const av = (p, cls='') => `<span class="av ${cls}">${p && p.photo ? `<img src="${esc(p.photo)}" alt="">` : esc(initials(p && p.name))}</span>`;
const fmtG = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
const fmtH = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {day:'numeric', month:'long', year:'numeric'});
const dDate = s => { const d = new Date(s + 'T12:00:00'); return isNaN(d) ? s : fmtG.format(d); };
function debounce(f, ms){ let h; return (...a) => { clearTimeout(h); h = setTimeout(() => f(...a), ms); }; }
function busy(btn, on){ if (!btn) return; btn.disabled = on; btn.classList.toggle('busy', on); }
function saveBlob(blob, name){
  const url = URL.createObjectURL(blob);
  if (window.top !== window) { const w = window.open(url, '_blank'); if (w) { setTimeout(() => URL.revokeObjectURL(url), 60000); return; } }
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
const b64ToBlob = (b64, mime) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], {type: mime}); };
const fileB64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(f); });
function loadImg(src){ return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
async function shrinkImg(file, max, limit, type){
  const url = URL.createObjectURL(file); const img = await loadImg(url); URL.revokeObjectURL(url);
  const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d'); if (type !== 'image/png') { g.fillStyle = '#fff'; g.fillRect(0,0,c.width,c.height); } g.drawImage(img, 0, 0, c.width, c.height);
  let q = .86, out = c.toDataURL(type || 'image/jpeg', q);
  while (out.length > limit && q > .3) { q -= .08; out = c.toDataURL('image/jpeg', q); }
  if (out.length > limit) throw new Error('الصورة كبيرة جدًا');
  return out;
}
function setNet(on){ const p = $('netPill'); if (!p) return; p.classList.toggle('off', !on); $('netTxt').textContent = on ? 'متصل' : 'غير متصل'; }

/* ---------------- الخادم ---------------- */
function srvFromUrl(){ const o = new URLSearchParams(location.search).get('o'); return o && /^AKfycb[\w-]{20,130}$/.test(o) ? 'https://script.google.com/macros/s/' + o + '/exec' : ''; }
function orgLink(){ const m = S.srv.match(/\/s\/([\w-]+)\/exec/); return location.origin + location.pathname + (m ? '?o=' + m[1] : ''); }
async function syncClock(){ try { const r = await fetch(S.srv, {cache:'no-store', credentials:'omit'}); const j = await r.json(); if (j.t) S.skew = j.t - Date.now(); } catch(e){} }
let _jsqrP = null;
function loadJsQR(){ if (window.jsQR) return Promise.resolve(); if (!_jsqrP) _jsqrP = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'vendor/jsqr.min.js'; sc.onload = () => res(); sc.onerror = () => rej(new Error('jsqr')); document.head.appendChild(sc); }); return _jsqrP; }
async function api(a, d, opt){
  opt = opt || {};
  if (!S.srv) throw new Error('حدّد رابط خادم المؤسسة أولًا');
  const body = JSON.stringify({a, t: opt.noTok ? undefined : (S.tok || undefined), d: d || {}, n: nonce(), ts: Date.now() + S.skew});
  let r;
  try { r = await fetch(S.srv, {method:'POST', body, headers:{'Content-Type':'text/plain;charset=utf-8'}, cache:'no-store', credentials:'omit', redirect:'follow'}); }
  catch(e){ setNet(false); const x = new Error('تعذّر الاتصال بالخادم، تحقق من الإنترنت'); x.net = true; throw x; }
  setNet(true);
  let j; try { j = await r.json(); } catch(e){ throw new Error('استجابة غير صالحة من الخادم'); }
  if (!j.ok) { if (/ساعة الجهاز/.test(j.e) && !opt.retried) { await syncClock(); return api(a, d, Object.assign({}, opt, {retried:true})); }
    if (/الجلسة/.test(j.e || '') && S.tok && !opt.noTok) endSession(j.e); throw new Error(j.e || 'خطأ'); }
  return j;
}

/* ---------------- هوية البصمة: خطوط الأصابع ---------------- */
function ridges(svg, size, n, opt){
  opt = opt || {}; const cx = size/2, cy = size*.56; let seed = opt.seed || 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  let out = opt.grad ? '<defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#BFE3DC"/><stop offset=".55" stop-color="#4A9A94"/><stop offset="1" stop-color="#2B6070"/></linearGradient></defs>' : '';
  for (let i = 0; i < n; i++) {
    const r = 9 + i * (size*.021), gap = rnd() * Math.PI * 2, gw = .25 + rnd() * .35, ph = rnd() * 6;
    let d = '', pen = false;
    for (let k = 0; k <= 120; k++) {
      const t = k / 120 * Math.PI * 2;
      const inGap = ((t - gap + Math.PI*4) % (Math.PI*2)) < gw;
      if (inGap) { pen = false; continue; }
      const rr = r + Math.sin(t*3 + ph) * (1.5 + i*.12) + (Math.sin(t) > 0 ? i*.9 : 0);
      const x = cx + Math.cos(t) * rr * 1.0 + i*.6, y = cy - Math.sin(t) * rr * 1.28 - (Math.sin(t) > 0 ? i*1.6 : 0);
      d += (pen ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); pen = true;
    }
    out += `<path d="${d}"/>`;
  }
  svg.innerHTML = out;
  if (opt.grad) qa('path', svg).forEach((p, i) => { const L = Math.ceil(p.getTotalLength()); p.style.setProperty('--len', L); p.style.animationDelay = (i * .05) + 's'; });
}

/* ---------------- QR والبطاقات ---------------- */
function drawQR(g, text, x, y, size, color){
  const q = QRGen(text, 'M'), n = q.getModuleCount(), m = size / (n + 2);
  g.fillStyle = '#fff'; g.fillRect(x, y, size, size);
  g.fillStyle = color || '#0B2A2C';
  const fin = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n-7) || (r >= n-7 && c < 7);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r,c) && !fin(r,c)) { g.beginPath(); g.roundRect(x + (c+1)*m + .4, y + (r+1)*m + .4, m - .8, m - .8, m*.32); g.fill(); }
  [[0,0],[0,n-7],[n-7,0]].forEach(([r,c]) => { const X = x + (c+1)*m, Y = y + (r+1)*m;
    g.beginPath(); g.roundRect(X, Y, 7*m, 7*m, 2.2*m); g.roundRect(X+m, Y+m, 5*m, 5*m, 1.5*m); g.fill('evenodd');
    g.beginPath(); g.roundRect(X+2*m, Y+2*m, 3*m, 3*m, m); g.fill(); });
}
function qrCanvas(c, text, color){ const g = c.getContext('2d'); g.clearRect(0,0,c.width,c.height); drawQR(g, text, 0, 0, c.width, color); }
let fontsReady;
function cf(p,o){ return p + ' "' + (window.BASMA_CARD_FONT || o) + '"'; }
function fonts(){ const cfn = window.BASMA_CARD_FONT; const extra = cfn ? Promise.all(['400 30px "'+cfn+'"','700 40px "'+cfn+'"'].map(f => document.fonts.load(f).catch(() => 0))) : Promise.resolve(); return extra.then(() => fontsReady || (fontsReady = Promise.all(['700 40px "El Messiri"','600 40px "Readex Pro"','400 30px "Readex Pro"','700 40px "Amiri"','400 30px "Amiri"','400 30px "Noto Naskh Arabic"','500 30px "Noto Naskh Arabic"','600 30px "Noto Naskh Arabic"','700 30px "Noto Naskh Arabic"'].map(f => document.fonts.load(f).catch(() => 0))))); }
let logoImg = null, logoSrc = '';
async function getLogo(src){ if (!src) return null; if (src === logoSrc) return logoImg; try { logoImg = await loadImg(src); logoSrc = src; } catch(e){ logoImg = null; } return logoImg; }
function shade(hex, k){ const n = parseInt(String(hex||'#0F3B3A').slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1+k) : v + (255 - v) * k))); return '#' + [f(r),f(g),f(b)].map(v => v.toString(16).padStart(2,'0')).join(''); }

/* حقول الفعالية الإضافية: تُخزَّن داخل حقل الوصف: وصف||EX:لون|لون2|الجهات */
function spNames(raw){ const a = String(raw || '').split('؛'); return [0,1,2,3].map(i => (a[i] || '').trim()); }
function spDisp(raw){ return spNames(raw).filter(Boolean).join('، '); }
function spJoin(){ const n = Array.from(document.querySelectorAll('[data-spn]')).sort((a,b) => a.dataset.spn - b.dataset.spn).map(i => String(i.value || '').replace(/[|؛]/g, ' ').trim().slice(0, 26)); while (n.length && !n[n.length-1]) n.pop(); return n.join('؛'); }
function spFill(raw){ const n = spNames(raw); document.querySelectorAll('[data-spn]').forEach(i => { i.value = n[i.dataset.spn - 1] || ''; }); }
async function evSetFor(p){ const rg = String(p && p.reg || '').split(',').filter(Boolean), last = rg[rg.length-1]; if (!last) return {}; const e = (S.events || []).find(x => x.id === last); return {strip: await evMedia(last), spn: spNames(e ? exOf(e).spr : '')}; }
function exOf(e){ const raw = String((e && e.desc) || ''), i = raw.indexOf('||EX:'); if (i < 0) return {desc: raw, c: '', c2: '', sp: '', spr: '', ed: '', ex: '', par: ''}; const p = raw.slice(i + 5).split('|'); return {desc: raw.slice(0, i), c: /^#[0-9a-fA-F]{6}$/.test(p[0] || '') ? p[0] : '', c2: /^#[0-9a-fA-F]{6}$/.test(p[1] || '') ? p[1] : '', sp: spDisp(p[2] || ''), spr: p[2] || '', ed: /^\d{4}-\d{2}-\d{2}$/.test(p[3] || '') ? p[3] : '', ex: String(p[4] || '').slice(0, 80), par: String(p[5] || '')}; }
function exPack(desc, c, c2, sp, ed, ex){ ex = String(ex || '').replace(/[|]/g, ' ').trim().slice(0, 70); sp = String(sp || '').replace(/\|/g, '/').trim().slice(0, 110); ed = /^\d{4}-\d{2}-\d{2}$/.test(ed || '') ? ed : ''; if (!c && !c2 && !sp && !ed && !ex) return String(desc || '').slice(0, 300); const tail = '||EX:' + (c || '') + '|' + (c2 || '') + '|' + sp + '|' + ed + '|' + ex; return String(desc || '').slice(0, Math.max(0, 300 - tail.length)) + tail; }
function rangeTxt(e){ const X = exOf(e), d = String(e.date || '').slice(0,10), st = e.start ? t12(String(e.start).slice(0,5)) : '', en = e.end ? t12(String(e.end).slice(0,5)) : ''; const xs = X.ex ? ' · ما عدا: ' + X.ex : ''; if (X.ed && X.ed > d) return 'من ' + [dDate(d), st].filter(Boolean).join(' ') + ' إلى ' + [dDate(X.ed), en].filter(Boolean).join(' ') + xs; return [st, en].filter(Boolean).join(' - ') + xs; }
const EVM = {};
async function evMedia(id){ if (!id) return []; if (EVM[id]) return EVM[id]; try { const r = await api('pubEvMedia', {id}, {noTok: true}); EVM[id] = r.m || []; } catch(e){ EVM[id] = []; } return EVM[id]; }
function knockWhite(c, g){ try { const w = c.width, h = c.height, d = g.getImageData(0, 0, w, h), px = d.data, seen = new Uint8Array(w * h), st = [];
  const bg = i => { const o = i * 4; return px[o+3] < 24 || (px[o] > 228 && px[o+1] > 228 && px[o+2] > 228); };
  for (let x = 0; x < w; x++) { st.push(x, (h-1) * w + x); } for (let y = 0; y < h; y++) { st.push(y * w, y * w + w - 1); }
  while (st.length) { const i = st.pop(); if (seen[i] || !bg(i)) continue; seen[i] = 1; const x = i % w, y = (i - x) / w; if (x > 0) st.push(i-1); if (x < w-1) st.push(i+1); if (y > 0) st.push(i-w); if (y < h-1) st.push(i+w); }
  let n = 0; for (let i = 0; i < w * h; i++) if (seen[i]) { px[i*4+3] = 0; n++; }
  if (n) g.putImageData(d, 0, 0); } catch(e){} }
async function shrinkImg(file){ const url = URL.createObjectURL(file), im = await loadImg(url); const k0 = Math.min(360 / im.width, 360 / im.height, 1), b = document.createElement('canvas'); b.width = Math.max(1, Math.round(im.width * k0)); b.height = Math.max(1, Math.round(im.height * k0)); b.getContext('2d').drawImage(im, 0, 0, b.width, b.height);
  const c = cdClean(b);
  for (const sz of [150, 120, 96, 72, 56]) { const k = Math.min(sz / c.width, sz / c.height, 1), o = document.createElement('canvas'); o.width = Math.max(1, Math.round(c.width * k)); o.height = Math.max(1, Math.round(c.height * k)); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); const u = o.toDataURL('image/png'); if (u.length <= 8500) return u; }
  const o = document.createElement('canvas'); o.width = 56; o.height = Math.max(1, Math.round(56 * c.height / c.width)); const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0, o.width, o.height); return o.toDataURL('image/jpeg', .8); }
const evNew = [null, null, null, null, null];
document.addEventListener('change', async function(e){ const t = e.target; if (!t || !t.dataset || t.dataset.evm == null) return; const k = +t.dataset.evm; if (!t.files[0]) { evNew[k] = null; return; } try { evNew[k] = await shrinkImg(t.files[0]); toast('تم تجهيز الشعار'); } catch(x){ evNew[k] = null; toast('تعذّر قراءة الصورة', true); } });
async function evUploadMedia(id){ let n = 0; for (let k = 0; k < 5; k++) if (evNew[k]) { await api('evMediaSave', {id, k, data: evNew[k]}); evNew[k] = null; n++; } delete EVM[id]; document.querySelectorAll('[data-evm]').forEach(x => x.value = ''); document.querySelectorAll('[data-spn]').forEach(x => x.value = ''); return n; }
async function spItems(set){ const strip = (set && set.strip) || [], spn = (set && set.spn) || [], out = [];
  for (let k = 0; k < 5; k++) { const u = strip[k], name = k ? (spn[k-1] || '') : ''; if (!u && !name) continue; let im = null; if (u) { try { im = await loadImg(u); } catch(e){} } if (im || name) out.push({k, im, name}); }
  return out; }
/* ===== بطاقة الحضور v3: تصميم هوية احترافي، أفقي ورأسي ===== */
const NK = 'Noto Naskh Arabic', AM = 'Amiri';

/* معالجة الشعارات: إزالة الخلفية (من الحواف)، قص الهوامش، ثم توحيد اللون (ثنائي اللون) */
function cdClean(src){
  const w = src.width, h = src.height, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(src, 0, 0, w, h);
  let d; try { d = g.getImageData(0, 0, w, h); } catch(e){ return c; } const px = d.data, N = w * h, seen = new Uint8Array(N);
  const cn = [0, w - 1, (h - 1) * w, N - 1].map(i => [px[i*4], px[i*4+1], px[i*4+2], px[i*4+3]]).filter(a => a[3] > 200);
  let bc = null;
  if (cn.length >= 3) { const m = k => cn.map(a => a[k]).sort((x, y) => x - y)[cn.length >> 1]; bc = [m(0), m(1), m(2)]; const sp = Math.max.apply(null, cn.map(a => Math.max(Math.abs(a[0]-bc[0]), Math.abs(a[1]-bc[1]), Math.abs(a[2]-bc[2])))); if (sp > 40) bc = null; }
  const TOL = 44, dist = i => { const o = i * 4; if (px[o+3] < 24) return 0; if (!bc) return 999; return Math.max(Math.abs(px[o]-bc[0]), Math.abs(px[o+1]-bc[1]), Math.abs(px[o+2]-bc[2])); };
  if (bc) { const st = [];
    for (let x = 0; x < w; x++) st.push(x, (h-1) * w + x); for (let y = 0; y < h; y++) st.push(y * w, y * w + w - 1);
    while (st.length) { const i = st.pop(); if (seen[i] || dist(i) > TOL) continue; seen[i] = 1; const x = i % w, y = (i - x) / w; if (x > 0) st.push(i-1); if (x < w-1) st.push(i+1); if (y > 0) st.push(i-w); if (y < h-1) st.push(i+w); }
    const ring = [];
    for (let i = 0; i < N; i++) if (!seen[i]) { const x = i % w, y = (i - x) / w; if ((x > 0 && seen[i-1]) || (x < w-1 && seen[i+1]) || (y > 0 && seen[i-w]) || (y < h-1 && seen[i+w])) ring.push(i); }
    ring.forEach(i => { const dd = dist(i); if (dd < TOL * 2.6) px[i*4+3] = Math.round(px[i*4+3] * Math.max(0, Math.min(1, (dd - TOL * .5) / (TOL * 1.6)))); });
    for (let i = 0; i < N; i++) if (seen[i]) px[i*4+3] = 0;
  }
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y*w+x)*4+3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  g.putImageData(d, 0, 0);
  if (x1 < 0) return c;
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height); return o;
}
function cdHex(hex){ const n = parseInt(String(hex).slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
function cdTone(c, col){
  const w = c.width, h = c.height, o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d', {willReadFrequently: true}); g.drawImage(c, 0, 0);
  let d; try { d = g.getImageData(0, 0, w, h); } catch(e){ return c; } const px = d.data, ls = [];
  for (let i = 0; i < w * h; i++) if (px[i*4+3] > 120) ls.push(.299 * px[i*4] + .587 * px[i*4+1] + .114 * px[i*4+2]);
  ls.sort((a, b) => a - b); const lo = ls.length ? ls[Math.floor(ls.length * .03)] / 255 : 0;
  const dk = cdHex(shade(col, .02)), md = cdHex(shade(col, .5));
  for (let i = 0; i < w * h; i++) { const q = i * 4, a = px[q+3]; if (!a) continue; const l = (.299 * px[q] + .587 * px[q+1] + .114 * px[q+2]) / 255;
    const wh = Math.max(0, Math.min(1, (l - .80) / .14)); const t = Math.max(0, Math.min(1, (l - lo) / Math.max(.2, .8 - lo))) * .55;
    px[q] = dk[0] + (md[0] - dk[0]) * t; px[q+1] = dk[1] + (md[1] - dk[1]) * t; px[q+2] = dk[2] + (md[2] - dk[2]) * t; px[q+3] = Math.round(a * (1 - wh)); }
  g.putImageData(d, 0, 0); return o;
}
function cdNorm(im, col, tone){ if (!im) return null; const k = (tone ? 't' + col : 'p'); im._cd = im._cd || {}; if (im._cd[k]) return im._cd[k]; let c; try { c = cdClean(im); if (tone) c = cdTone(c, col); } catch(e){ c = im; } im._cd[k] = c; return c; }
/* لوحة المنصة الفعلية: --deep #1F4A56، --deep2 #2B6070، teal #3E8E8A، mint #9CCFC8، ink #1E3340، عنبر #C79436 */
const CD_DEEP = '#1F4A56', CD_GOLD = '#C79436';
function cdPal(set){ let c = String(set.color || '').toUpperCase(), a = String(set.accent || '').toUpperCase(); if (!c || c === '#0F3B3A' || c === '#2F7A76' || c === '#1E3340') c = CD_DEEP; if (!a || a === '#C9A227' || a === '#D4A24C') a = CD_GOLD; return {col: c, acc: a}; }
function cdShadow(g, a, b, y){ g.shadowColor = 'rgba(8,30,32,' + a + ')'; g.shadowBlur = b; g.shadowOffsetY = y; }
function cdNoShadow(g){ g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; }
function cdHeader(g, W, hh, col, acc){
  const gr = g.createLinearGradient(W, 0, 0, hh); gr.addColorStop(0, shade(col, .16)); gr.addColorStop(.5, col); gr.addColorStop(1, shade(col, -.26));
  g.fillStyle = gr; g.fillRect(0, 0, W, hh);
  g.save(); g.beginPath(); g.rect(0, 0, W, hh); g.clip();
  // توهج ذهبي ناعم من الزاوية
  const rg = g.createRadialGradient(W * .88, -10, 10, W * .88, -10, W * .7); rg.addColorStop(0, 'rgba(156,207,200,.30)'); rg.addColorStop(.5, 'rgba(156,207,200,.08)'); rg.addColorStop(1, 'rgba(156,207,200,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, hh);
  // نقشة أقواس البصمة الشفافة
  g.strokeStyle = 'rgba(255,255,255,.075)'; g.lineWidth = 2;
  for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(W * .14, hh + 46, 40 + i * 24, 30 + i * 21, 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); }
  // شريط لامع مائل (زجاج)
  const sh = g.createLinearGradient(0, 0, W, hh); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.45, 'rgba(255,255,255,.07)'); sh.addColorStop(.55, 'rgba(255,255,255,.02)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sh; g.beginPath(); g.moveTo(W * .30, 0); g.lineTo(W * .62, 0); g.lineTo(W * .46, hh); g.lineTo(W * .14, hh); g.closePath(); g.fill();
  // لوح زجاجي شفاف خلف الاسم
  const gp = g.createLinearGradient(0, 14, 0, hh - 14); gp.addColorStop(0, 'rgba(255,255,255,.13)'); gp.addColorStop(1, 'rgba(255,255,255,.03)');
  g.fillStyle = gp; g.beginPath(); g.roundRect(16, 14, W - 32, hh - 26, 24); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(16, 14, W - 32, hh - 26, 24); g.stroke();
  g.restore();
  const ag = g.createLinearGradient(0, 0, W, 0); ag.addColorStop(0, acc); ag.addColorStop(.5, shade(acc, .45)); ag.addColorStop(1, acc); g.fillStyle = ag; g.fillRect(0, hh, W, 6);
}
function cdLogo(g, lg, cx, cy, r, acc, col, fb){
  g.save(); const gl = g.createRadialGradient(cx, cy, r * .30, cx, cy, r * 1.22); gl.addColorStop(0, 'rgba(255,255,255,.98)'); gl.addColorStop(.62, 'rgba(255,255,255,.94)'); gl.addColorStop(.82, 'rgba(255,255,255,.55)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, r * 1.22, 0, Math.PI * 2); g.fill(); g.restore();
  const nl = cdNorm(lg, col, false);
  if (nl) { const m = r * 1.42, k = Math.min(m / nl.width, m / nl.height); g.drawImage(nl, cx - nl.width * k / 2, cy - nl.height * k / 2, nl.width * k, nl.height * k); }
  else { g.fillStyle = col; g.font = cf('700 ' + Math.round(r * 1.1) + 'px', AM); g.textAlign = 'center'; g.fillText('ب', cx, cy + r * .38); }
}
function cdSlot(g, cx, y, w){ g.save(); g.fillStyle = 'rgba(0,0,0,.34)'; g.beginPath(); g.roundRect(cx - w / 2, y, w, 15, 7.5); g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(cx - w / 2, y, w, 15, 7.5); g.stroke(); g.restore(); }
function cdPhoto(g, p, x, y, w, h, rad, col){
  return (async () => {
    g.save(); cdShadow(g, .22, 22, 8); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - 6, y - 6, w + 12, h + 12, rad + 4); g.fill(); g.restore();
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, rad); g.clip();
    const bg = g.createLinearGradient(x, y, x + w, y + h); bg.addColorStop(0, shade(col, .88)); bg.addColorStop(1, shade(col, .72)); g.fillStyle = bg; g.fillRect(x, y, w, h);
    let ok = false;
    if (p.photo) { try { const im = await loadImg(p.photo); const k = Math.max(w / im.width, h / im.height); g.drawImage(im, x + w / 2 - im.width * k / 2, y + h / 2 - im.height * k / 2, im.width * k, im.height * k); ok = true; } catch (e) {} }
    if (!ok) { g.fillStyle = shade(col, .25); g.font = cf('700 ' + Math.round(h * .36) + 'px', AM); g.textAlign = 'center'; g.fillText(initials(p.name).replace(' ', ''), x + w / 2, y + h / 2 + h * .12); }
    g.restore();
  })();
}
function cdQR(g, code, x, y, s, col){
  const pad = Math.round(s * .09), t = s + pad * 2;
  g.save(); cdShadow(g, .16, 20, 6); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, y, t, t, 22); g.fill(); g.restore();
  g.strokeStyle = 'rgba(31,74,86,.12)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y, t, t, 22); g.stroke();
  drawQR(g, code, x + pad, y + pad, s, shade(col, -.45)); return t;
}
function cdChip(g, txt, cx, cy, h, fnt, fg, bg, maxW, left){
  g.save(); g.font = fnt; txt = fit(g, txt, maxW - 40); const w = g.measureText(txt).width + 40; if (left) cx += w / 2;
  g.fillStyle = bg; g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, h / 2); g.fill();
  g.fillStyle = fg; g.textAlign = 'center'; g.fillText(txt, cx, cy + h * .17); g.restore(); return w;
}
/* شريط الرعاة: عنوان بخطين جانبيين، شعارات موحّدة اللون والارتفاع، أسماء تحتها بمسافات منتظمة */
function cdSponsors(g, spI, x0, x1, top, bot, col){
  const named = spI.some(i => i.name), lbH = 34, nmH = named ? 34 : 0, LH = Math.max(28, Math.min(62, bot - top - lbH - nmH - 10));
  g.save(); g.textAlign = 'center'; g.direction = 'rtl';
  const cx = (x0 + x1) / 2, ly = top + 22; g.font = cf('700 20px', NK); const lw = g.measureText('برعاية').width;
  g.strokeStyle = 'rgba(31,74,86,.22)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, ly - 7); g.lineTo(cx - lw / 2 - 20, ly - 7); g.moveTo(cx + lw / 2 + 20, ly - 7); g.lineTo(x1, ly - 7); g.stroke();
  g.fillStyle = shade(col, -.1); g.fillText('برعاية', cx, ly);
  const y0 = top + lbH + 12, n = spI.length, gap = n > 3 ? 30 : 44, bw = Math.min(LH * 2.6, ((x1 - x0) - gap * (n - 1)) / n);
  g.font = cf('600 18px', NK);
  const rows = spI.map(i => { const nc = i.im ? cdNorm(i.im, col, true) : null; let lw2 = 0, lh2 = 0; if (nc) { const k = Math.min(bw / nc.width, LH / nc.height); lw2 = nc.width * k; lh2 = nc.height * k; } return {i, nc, lw: lw2, lh: lh2, nw: i.name ? Math.min(g.measureText(i.name).width, bw + 40) : 0}; });
  rows.forEach(r => r.w = Math.max(r.lw, r.nw, 40));
  const tot = rows.reduce((a, r) => a + r.w, 0) + gap * (n - 1), k = Math.min(1, (x1 - x0) / tot);
  let x = cx + tot * k / 2;
  rows.forEach(r => { const w = r.w * k, mx = x - w / 2;
    if (r.nc) g.drawImage(r.nc, mx - r.lw * k / 2, y0 + (LH - r.lh * k) / 2, r.lw * k, r.lh * k);
    if (r.i.name) { g.fillStyle = '#3A4F5A'; g.font = cf('600 18px', NK); g.fillText(fit(g, r.i.name, Math.max(70, w + 30)), mx, y0 + LH + 28); }
    x -= w + gap * k; });
  g.restore();
}
function cdBrand(g, x, y, al, size){ g.save(); g.fillStyle = '#1F4A56'; g.strokeStyle = '#1F4A56'; g.font = cf('700 ' + size + 'px', AM); g.direction = 'rtl'; const tw = g.measureText('بصمة').width, ic = size * .95, gap = 8, tot = tw + ic + gap;
  let L = al === 'left' ? x : al === 'center' ? x - tot / 2 : x - tot;
  g.textAlign = 'left'; g.fillText('بصمة', L + ic + gap, y);
  const cx = L + ic / 2, cy = y - size * .30; g.lineWidth = Math.max(1.6, size * .075); g.lineCap = 'round';
  for (let i = 1; i <= 4; i++) { g.beginPath(); g.arc(cx, cy + ic * .12, ic * .12 * i, Math.PI * (i % 2 ? 1.05 : 1.15), Math.PI * (i % 2 ? 1.95 : 1.85)); g.stroke(); }
  g.beginPath(); g.moveTo(cx, cy + ic * .12); g.lineTo(cx, cy + ic * .5); g.stroke();
  g.restore(); }
function cdFrame(g, W, H, acc){ g.save(); g.strokeStyle = acc; g.globalAlpha = .55; g.lineWidth = 2; g.beginPath(); g.roundRect(12, 12, W - 24, H - 24, 24); g.stroke(); g.restore(); }

async function drawCard(cv, p, code, set){
  if (cv.height > cv.width) return drawCardP(cv, p, code, set);
  await fonts(); set = set || S.set;
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, pl = cdPal(set), col = pl.col, acc = pl.acc;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.direction = 'rtl'; cdNoShadow(g);
  g.save(); g.beginPath(); g.roundRect(0, 0, W, H, 34); g.clip();
  g.fillStyle = '#F4F7F6'; g.fillRect(0, 0, W, H);
  const HH = 148; cdHeader(g, W, HH, col, acc); cdSlot(g, W / 2, 18, 96);
  const lg = await getLogo(set.logo); cdLogo(g, lg, W - 40 - 48, HH / 2, 48, acc, col);
  g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = cf('700 42px', AM); g.fillText(fit(g, set.org || 'المؤسسة', 520), W - 40 - 96 - 22, 72);
  g.fillStyle = 'rgba(255,255,255,.82)'; g.font = cf('400 23px', NK); g.fillText(fit(g, set.sub || 'بطاقة الحضور', 520), W - 40 - 96 - 22, 112);
  if (p.cat) cdChip(g, p.cat, 44, HH / 2, 46, cf('700 25px', NK), '#1E3340', acc, 240, true);
  const spI = await spItems(set), FH = spI.length ? 158 : 64, ft = H - FH;
  // الصورة
  const pw = 186, ph = 232, px = W - 48 - pw, py = HH + 44;
  await cdPhoto(g, p, px, py, pw, ph, 28, col);
  // الاسم والبيانات
  const tx = px - 38; g.textAlign = 'right'; g.fillStyle = '#1E3340'; g.font = cf('700 54px', AM);
  const nm = wrap(g, p.name || '', 380).slice(0, 2); nm.forEach((l, i) => g.fillText(fit(g, l, 400), tx, py + 52 + i * 62));
  let y = py + 52 + (nm.length - 1) * 62 + 44;
  const sub = p.dept || ''; if (sub) { g.fillStyle = shade(col, -.1); g.font = cf('600 27px', NK); g.fillText(fit(g, sub, 400), tx, y); y += 42; }
  if (p.emp) { g.fillStyle = '#586C76'; g.font = cf('400 23px', 'Readex Pro'); g.fillText('رقم  ' + p.emp, tx, y); }
  // QR
  const qs = Math.min(214, ft - HH - 110), qt = Math.round(qs * 1.18), qx = 52, qy = HH + 36;
  cdQR(g, code, qx, qy, qs, col);
  g.textAlign = 'center'; g.fillStyle = '#7C8E96'; g.font = cf('500 19px', NK); g.fillText('امسح للتسجيل', qx + qt / 2, qy + qt + 30);
  // التذييل
  g.fillStyle = '#E9EFED'; g.fillRect(0, ft, W, FH); g.fillStyle = 'rgba(31,74,86,.12)'; g.fillRect(0, ft, W, 1.5);
  if (spI.length) { cdSponsors(g, spI, 200, W - 52, ft + 10, H - 18, col); cdBrand(g, 52, H - 24, 'left', 25); }
  else { g.textAlign = 'right'; g.fillStyle = '#586C76'; g.font = cf('400 20px', NK); g.fillText('بطاقة شخصية مؤمّنة بتوقيع رقمي، لا يجوز إعارتها', W - 52, H - 26); cdBrand(g, 52, H - 24, 'left', 28); }
  cdFrame(g, W, H, acc); g.restore();
}
async function drawCardP(cv, p, code, set){
  await fonts(); set = set || S.set;
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, pl = cdPal(set), col = pl.col, acc = pl.acc;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.direction = 'rtl'; cdNoShadow(g);
  g.save(); g.beginPath(); g.roundRect(0, 0, W, H, 34); g.clip();
  g.fillStyle = '#F4F7F6'; g.fillRect(0, 0, W, H);
  const HH = 216; cdHeader(g, W, HH, col, acc); cdSlot(g, W / 2, 18, 84);
  const lg = await getLogo(set.logo); cdLogo(g, lg, W / 2, 84, 40, acc, col);
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = cf('700 35px', AM); g.fillText(fit(g, set.org || 'المؤسسة', 560), W / 2, 158);
  g.fillStyle = 'rgba(255,255,255,.82)'; g.font = cf('400 20px', NK); g.fillText(fit(g, set.sub || 'بطاقة الحضور', 560), W / 2, 192);
  const spI = await spItems(set), FH = spI.length ? 186 : 84, ft = H - FH;
  const pw = 150, ph = 176, px = (W - pw) / 2, py = HH + 30;
  await cdPhoto(g, p, px, py, pw, ph, 26, col);
  let y = py + ph + 58; g.textAlign = 'center'; g.fillStyle = '#1E3340'; g.font = cf('700 44px', AM);
  const nm = wrap(g, p.name || '', 520).slice(0, 2); nm.forEach((l, i) => g.fillText(fit(g, l, 540), W / 2, y + i * 50)); y += (nm.length - 1) * 50 + 44;
  if (p.cat) { cdChip(g, p.cat, W / 2, y, 42, cf('700 23px', NK), '#1E3340', acc, 400); y += 40; }
  const ln = [p.dept, p.emp ? 'رقم ' + p.emp : ''].filter(Boolean).join('   ·   ');
  if (ln) { g.fillStyle = '#586C76'; g.font = cf('500 22px', NK); g.fillText(fit(g, ln, 540), W / 2, y + 18); y += 34; }
  const room = ft - y - 70, qs = Math.max(118, Math.min(200, Math.round(room / 1.18))), qt = Math.round(qs * 1.18), qy = y + 12;
  cdQR(g, code, (W - qt) / 2, qy, qs, col);
  g.textAlign = 'center'; g.fillStyle = '#7C8E96'; g.font = cf('500 18px', NK); g.fillText('امسح للتسجيل', W / 2, qy + qt + 28);
  g.fillStyle = '#E9EFED'; g.fillRect(0, ft, W, FH); g.fillStyle = 'rgba(31,74,86,.12)'; g.fillRect(0, ft, W, 1.5);
  if (spI.length) { cdSponsors(g, spI, 48, W - 48, ft + 6, H - 56, col); cdBrand(g, W / 2, H - 22, 'center', 24); }
  else { g.textAlign = 'center'; g.fillStyle = '#586C76'; g.font = cf('400 18px', NK); g.fillText('بطاقة شخصية مؤمّنة بتوقيع رقمي', W / 2, H - 50); cdBrand(g, W / 2, H - 26, 'center', 26); }
  cdFrame(g, W, H, acc); g.restore();
}

function fit(g, s, w){ s = String(s); if (g.measureText(s).width <= w) return s; while (s.length > 2 && g.measureText(s + '…').width > w) s = s.slice(0,-1); return s + '…'; }
function wrap(g, s, w){ const ws = String(s).split(/\s+/), L = []; let cur = ''; ws.forEach(x => { const t = cur ? cur + ' ' + x : x; if (g.measureText(t).width > w && cur) { L.push(cur); cur = x; } else cur = t; }); if (cur) L.push(cur); return L; }

/* ---------------- الصوت ---------------- */
let actx;
function beep(ok){ if (!S.sound) return; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const seq = ok === true ? [[880,.09],[1318,.14]] : ok === 'warn' ? [[660,.12],[660,.12]] : [[220,.32]];
  let t = actx.currentTime; seq.forEach(([f, d]) => { const o = actx.createOscillator(), v = actx.createGain(); o.type = ok === false ? 'sawtooth' : 'sine'; o.frequency.value = f; v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.25, t+.015); v.gain.exponentialRampToValueAtTime(.0001, t+d); o.connect(v).connect(actx.destination); o.start(t); o.stop(t+d+.02); t += d + .04; }); } catch(e){} }

/* ---------------- الحالة ---------------- */
function catT(p){ const ct = (S.set.catTimes || {})[p && p.cat] || {}; return {start: ct.start || S.set.start || '07:00', grace: ct.grace != null ? +ct.grace : (+S.set.grace || 0), end: ct.end || S.set.end}; }
function statusOf(rec, p){
  if (!rec) return {c:'a', t:'غائب'};
  if (rec.manual) return {c: rec.manual === 'غائب' ? 'a' : rec.manual === 'حاضر' ? 'p' : 'v', t: rec.manual};
  if (!rec.in) return {c:'a', t:'غائب'};
  const c = catT(p), late = toMin(rec.in) - toMin(c.start);
  if (rec.out) return {c:'o', t:'انصرف', late: late > c.grace ? late : 0};
  return late > c.grace ? {c:'l', t:'متأخر', late} : {c:'p', t:'حاضر', late:0};
}
const isWork = date => (S.set.workdays || [0,1,2,3,4]).map(Number).includes(new Date(date + 'T12:00:00').getDay());
function dayStatus(p, rec, date){
  if (rec) return statusOf(rec, p);
  if (!isWork(date)) return {c:'w', t:'عطلة'};
  if (date > S.today) return {c:'w', t:'—'};
  if (date === S.today) { const c = catT(p); if (toMin(hm()) <= toMin(c.start) + c.grace) return {c:'w', t:'لم يصل'}; }
  return {c:'a', t:'غائب'};
}
const isVisitor = p => /زائر|زائرة|ضيف/.test(p && p.cat || '');

/* ================= الدخول ================= */
let gMode = 'staff', pubInfo = null, pickEv = null;
function gateInit(){
  S.srv = CFG.server || srvFromUrl() || ls.get('basma_srv') || '';
  if (srvFromUrl()) ls.set('basma_srv', S.srv);
  ridges($('ridges'), 600, 26, {grad:true, seed: 11});
  $('gateOrg').textContent = CFG.org || ls.get('basma_org') || 'بصمة';
  $('srvWrap').hidden = !!S.srv; $('lgChangeSrv').hidden = !!CFG.lockServer || !S.srv;
  $('lgServer').required = !S.srv;
  qa('#gTabs button').forEach(b => b.onclick = () => gTab(b.dataset.g));
  $('lgEye').onclick = () => { const i = $('lgPass'); i.type = i.type === 'password' ? 'text' : 'password'; };
  $('lgChangeSrv').onclick = () => { $('srvWrap').hidden = false; $('lgServer').value = S.srv; $('lgServer').required = true; $('lgServer').focus(); };
  $('loginForm').onsubmit = e => { e.preventDefault(); gMode === 'member' ? memberLogin() : gMode === 'visit' ? (pickEv && register()) : staffLogin(); };
  $('mGo').onclick = memberLogin; $('vGo').onclick = register; $('vBack').onclick = () => { $('vForm').hidden = true; $('vEvents').hidden = false; };
  const h = location.hash.replace('#','');
  if (/^(join|ev-)/.test(h) || new URLSearchParams(location.search).get('ev')) gTab('visit');
  else if (h === 'member') gTab('member');
  if (S.srv) { syncClock(); loadPub(); }
}
function gTab(m){
  gMode = m; qa('#gTabs button').forEach(b => b.classList.toggle('on', b.dataset.g === m));
  $('gStaff').hidden = m !== 'staff'; $('gMember').hidden = m !== 'member'; $('gVisit').hidden = m !== 'visit';
  $('lgUser').required = $('lgPass').required = m === 'staff';
  $('gSub').textContent = {staff:'دخول خاص بفريق العمل فقط', member:'بطاقتك، حضورك، غيابك، وشهادتك في مكان واحد', visit:'سجّل حضورك في فعالياتنا واستلم تذكرتك فورًا'}[m];
  $('lgErr').textContent = '';
  if (m === 'visit') renderPubEvents();
}
async function loadPub(){
  try { pubInfo = await api('pubInfo', {}, {noTok:true}); if (pubInfo && !pubInfo.logo && window.BASMA_ORGLOGO) pubInfo.logo = window.BASMA_ORGLOGO;
    if (pubInfo.org) { $('gateOrg').textContent = pubInfo.org; ls.set('basma_org', pubInfo.org); }
    if (pubInfo.logo) $('gateSeal').innerHTML = `<img src="${esc(pubInfo.logo)}" alt="">`;
    if (gMode === 'visit') renderPubEvents();
  } catch(e){}
}
function renderPubEvents(){
  const box = $('vEvents');
  if (!S.srv) { box.innerHTML = '<p class="gate-hint">افتح رابط المؤسسة الصحيح للتسجيل.</p>'; return; }
  if (!pubInfo) { box.innerHTML = '<p class="gate-hint">جارٍ تحميل الفعاليات…</p>'; return; }
  const evs = pubInfo.events || [];
  if (!evs.length) { box.innerHTML = '<p class="gate-hint">لا توجد فعاليات مفتوحة للتسجيل الآن.</p>'; return; }
  box.innerHTML = evs.map(e => { const X = exOf(e); e = Object.assign({}, e, {desc: X.desc, _sp: X.sp, _c: X.c}); return `<button type="button" class="vcard" data-id="${esc(e.id)}" ${e.left === 0 ? 'disabled' : ''} ${e._c ? 'style="border-inline-start:6px solid ' + e._c + '"' : ''}>
    <span class="vdate"><b>${esc(e.date.slice(8))}</b><small>${esc(new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{month:'short'}).format(new Date(e.date+'T12:00:00')))}</small></span>
    <span class="vt"><b>${esc(e.name)}</b><small>${esc([e.place, rangeTxt(e)].filter(Boolean).join(' · '))}</small>${e.desc ? `<small>${esc(e.desc)}</small>` : ''}${e._sp ? `<small>برعاية: ${esc(e._sp)}</small>` : ''}</span>
    <span class="vleft">${e.left === 0 ? 'مكتمل' : e.left != null ? 'متبقٍ ' + e.left : 'مفتوح'}${e.cert ? '<i>شهادة</i>' : ''}</span></button>`; }).join('');
  qa('.vcard', box).forEach(b => b.onclick = () => pickEvent(b.dataset.id));
  const want = new URLSearchParams(location.search).get('ev') || (location.hash.match(/^#ev-([\w]+)/) || [])[1];
  if (want && evs.some(e => e.id === want) && !pickEv) pickEvent(want);
}
function pickEvent(id){
  pickEv = (pubInfo.events || []).find(e => e.id === id); if (!pickEv) return;
  $('vSel').innerHTML = `<b>${esc(pickEv.name)}</b><small>${esc(dDate(pickEv.date))}${rangeTxt(pickEv) ? ' · ' + esc(rangeTxt(pickEv)) : ''}${pickEv.place ? ' · ' + esc(pickEv.place) : ''}</small>${exOf(pickEv).sp ? '<small>برعاية: ' + esc(exOf(pickEv).sp) + '</small>' : ''}`;
  $('vEvents').hidden = true; $('vForm').hidden = false; $('vName').focus();
}
async function register(){
  const err = $('lgErr'); err.textContent = '';
  const d = {event: pickEv && pickEv.id, name: $('vName').value.trim(), phone: $('vPhone').value.trim(), cat: catPick('vCat','vCatOther'), email: $('vMail').value.trim(), hp: $('vHp').value};
  if (d.name.split(/\s+/).length < 2) { err.textContent = 'اكتب اسمك الثنائي على الأقل'; return; }
  if (!d.cat) { err.textContent = 'اكتب صفتك في خانة «أخرى»'; return; }
  if (!/^05\d{8}$/.test(d.phone)) { err.textContent = 'رقم الجوال يبدأ بـ 05 ومكوّن من 10 أرقام'; return; }
  busy($('vGo'), true);
  try { const r = await api('pubRegister', d, {noTok:true}); showTicket(r); }
  catch(e){ err.textContent = e.message; } finally { busy($('vGo'), false); }
}
async function showTicket(r){
  $('gVisit').innerHTML = `<div class="vticket"><div class="vt-h"><svg><use href="#i-check"/></svg>تم تسجيلك بنجاح</div>
    <canvas id="vtCard" width="1012" height="638"></canvas>
    <div class="vt-k"><div><small>رقمك</small><b class="num">${esc(r.emp)}</b></div><div><small>رمز الدخول</small><b class="num">${esc(r.pin)}</b></div></div>
    <p class="gate-hint">احفظ التذكرة واعرضها عند الدخول. برقمك ورمزك تدخل بوابتك وتتابع حضورك وشهادتك.</p>
    <div class="row" style="justify-content:center"><button type="button" class="btn gold" id="vtSave">حفظ التذكرة</button><button type="button" class="btn glass" id="vtPortal">دخول بوابتي</button></div></div>`;
  const set = {org: pubInfo && pubInfo.org, sub: r.event.name + ' — ' + (rangeTxt(Object.assign({}, pickEv, {date: r.event.date})) || r.event.date), logo: pubInfo && pubInfo.logo, color: exOf(pickEv).c || (pubInfo && pubInfo.color), accent: exOf(pickEv).c2 || ''};
  set.strip = await evMedia(pickEv && pickEv.id); set.spn = spNames(exOf(pickEv).spr);
  await drawCard($('vtCard'), {name: r.name, cat: 'تذكرة فعالية', dept: [r.event.place, exOf(r.event).sp && ('برعاية ' + exOf(r.event).sp)].filter(Boolean).join(' · '), emp: r.emp}, r.code, set);
  $('vtSave').onclick = () => $('vtCard').toBlob(b => saveBlob(b, 'تذكرة-' + r.emp + '.png'));
  $('vtPortal').onclick = () => { $('mId').value = r.emp; $('mPin').value = r.pin; gTab('member'); memberLogin(); };
}
async function staffLogin(){
  const err = $('lgErr'); err.textContent = '';
  if (!$('srvWrap').hidden) { const v = $('lgServer').value.trim(); if (!SRV_RX.test(v)) { err.textContent = 'رابط الخادم غير صحيح. يبدأ بـ https://script.google.com/macros/s/ وينتهي بـ /exec'; return; } S.srv = v; ls.set('basma_srv', v); await syncClock(); }
  busy($('lgGo'), true);
  try {
    const r = await api('login', {u: $('lgUser').value.trim().toLowerCase(), p: $('lgPass').value}, {noTok:true});
    $('lgPass').value = ''; S.tok = r.t; S.user = r.user; ss.set('basma_t', r.t); ss.set('basma_u', JSON.stringify(r.user));
    await startApp();
  } catch(e){ err.textContent = e.message; } finally { busy($('lgGo'), false); }
}
async function memberLogin(){
  const err = $('lgErr'); err.textContent = '';
  const id = $('mId').value.trim(), pin = $('mPin').value.trim();
  if (!id || !/^\d{6}$/.test(pin)) { err.textContent = 'اكتب رقمك ورمز الدخول المكوّن من 6 أرقام'; return; }
  busy($('mGo'), true);
  try { const r = await api('memberLogin', {id, pin}, {noTok:true}); $('mPin').value = ''; S.tok = r.t; S.user = r.user; ss.set('basma_t', r.t); ss.set('basma_u', JSON.stringify(r.user)); await startPortal(); }
  catch(e){ err.textContent = e.message; } finally { busy($('mGo'), false); }
}
function endSession(msg){
  S.tok = ''; S.user = null; ss.set('basma_t', null); ss.set('basma_u', null); stopCam();
  $('app').hidden = true; $('portal').hidden = true; $('gate').hidden = false; document.body.dataset.view = '';
  if (msg) $('lgErr').textContent = msg;
}
async function logout(){ try { await api('logout', {}); } catch(e){} endSession(''); }

/* ================= البوابة (الأعضاء) ================= */
let my = null;
async function startPortal(){
  $('gate').hidden = true; $('portal').hidden = false; $('app').hidden = true; document.body.dataset.view = 'portal';
  ridges($('pRidges'), 400, 18, {seed: 4});
  $('pOut').onclick = logout;
  try { my = await api('myHome', {}); } catch(e){ toast(e.message, true); return; }
  const P = my.person, st = my.stats, set = my.settings;
  $('pOrg').textContent = set.org || 'بصمة';
  $('pLogo').innerHTML = set.logo ? `<img src="${esc(set.logo)}" alt="">` : '<svg><use href="#i-finger"/></svg>';
  $('pName').textContent = P.name; $('pCat').textContent = P.cat; $('pDept').textContent = [P.dept, P.emp && 'الرقم ' + P.emp].filter(Boolean).join(' · ');
  ring($('pRing'), [{v: st.present - st.late, c:'var(--ok)'}, {v: st.late, c:'var(--late)'}, {v: st.excused, c:'var(--leave)'}, {v: st.absent, c:'var(--bad)'}], st.pct + '%', 'نسبة الحضور');
  const vis = isVisitor(P);
  $('pStats').innerHTML = (vis ? [['فعاليات حضرتها', st.events, 'p']] : [['أيام الدوام', st.workdays, 't'], ['حضور', st.present, 'p'], ['تأخر', st.late, 'l'], ['غياب', st.absent, 'a'], ['أعذار وإجازات', st.excused, 'v'], ['المتبقي من الغياب المسموح', st.left, st.left <= 1 ? 'a' : 'o']])
    .map(([t, v, c]) => `<div class="pst s-${c}"><b class="num">${v}</b><small>${t}</small></div>`).join('');
  $('pCert').innerHTML = st.eligible
    ? `<div class="note"><b>${esc(set.certTitle || 'الشهادة')}: مستحقة ✓</b><br><span class="small">${vis ? 'شكرًا لحضورك.' : 'غيابك ضمن الحد المسموح (' + st.maxAbs + ' أيام).'}</span></div><button class="btn gold" id="pCertBtn" style="margin-top:10px"><svg><use href="#i-file"/></svg>تنزيل الشهادة</button>`
    : `<div class="note bad"><b>${esc(set.certTitle || 'الشهادة')}: غير مستحقة حاليًا</b><br><span class="small">${esc(st.reason)}</span></div>`;
  if ($('pCertBtn')) $('pCertBtn').onclick = getMyCert;
  $('pEvWrap').hidden = !my.events.length;
  $('pEvents').innerHTML = my.events.map(e => { const a = my.att.find(x => x.event === e.id); return `<div class="item"><span class="ev-date"><b>${esc(String(e.date).slice(8,10))}</b><small>${esc(String(e.date).slice(5,7))}</small></span><div class="meta"><b>${esc(e.name)}</b><small>${esc(e.place || '')}</small></div><span class="tag ${a ? 's-p' : 's-w'}">${a ? 'حضرت ' + t12(a.in) : 'مسجّل'}</span></div>`; }).join('');
  $('pLog').innerHTML = my.att.filter(a => !a.event).slice(0, 120).map(a => { const s = statusOf(a, P); return `<tr><td class="num">${esc(a.date)}</td><td>${DAYS[new Date(a.date+'T12:00:00').getDay()]}</td><td class="num">${t12(a.in)}</td><td class="num">${t12(a.out)}</td><td><span class="tag s-${s.c}">${esc(s.t)}${s.late ? ' ' + s.late + 'د' : ''}</span></td></tr>`; }).join('') || '<tr><td colspan="5" class="muted">لا توجد سجلات بعد</td></tr>';
  await drawCard($('pCard'), P, my.code, set);
  $('pCardSave').onclick = () => $('pCard').toBlob(b => saveBlob(b, 'بطاقتي.png'));
}
async function getMyCert(){
  const b = $('pCertBtn'); busy(b, true);
  try { const r = await api('myCert', {});
    if (r.kind === 'file') return saveBlob(b64ToBlob(r.data, r.mime), 'شهادة.' + (r.mime === 'application/pdf' ? 'pdf' : 'png'));
    const im = await loadImg('data:' + r.mime + ';base64,' + r.data); await fonts();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    g.direction = 'rtl'; g.textAlign = 'center'; g.fillStyle = '#1b1b1b'; g.font = cf(`700 ${Math.round(im.width/17)}px`,'El Messiri'); g.fillText(my.person.name, im.width/2, im.height*.53);
    g.font = cf(`400 ${Math.round(im.width/55)}px`,'Readex Pro'); g.fillStyle = '#555'; g.fillText('صدرت بتاريخ ' + fmtG.format(new Date()) + ' — ' + fmtH.format(new Date()), im.width/2, im.height*.9);
    c.toBlob(x => saveBlob(x, 'شهادة-' + my.person.name + '.png'));
  } catch(e){ toast(e.message, true); } finally { busy(b, false); }
}

/* ================= التطبيق (الفريق) ================= */
async function startApp(){
  $('gate').hidden = true; $('portal').hidden = true; $('app').hidden = false;
  $('whoName').textContent = S.user.n; $('whoRole').textContent = S.user.rl; $('whoAv').textContent = (S.user.n || '؟').trim()[0];
  buildNav(); applyNeeds();
  { const _bc = ls.get('bootCache'); if (_bc) { try { const _j = JSON.parse(_bc); if (_j && _j.r && _j.r.settings) applyBoot(_j.r); } catch(e){} } }
  try { await boot(); } catch(e){ toast(e.message, true); }
  const h = location.hash.replace('#',''); go(PAGES.some(p => p.k === h) ? h : (rank() === 2 ? 'scan' : 'home'));
  flushQueue();
}
function applyBoot(r){
  S.set = r.settings || {}; if (!S.set.logo && window.BASMA_ORGLOGO) S.set.logo = window.BASMA_ORGLOGO; S.people = r.people || []; { const _h = new Set((S.set && S.set.hiddenIds) || []); S.hiddenSet = _h; S.hidden = S.people.filter(x => _h.has(x.id)); S.people = S.people.filter(x => !_h.has(x.id)); } S.att = r.att || []; S.events = r.events || []; S.today = r.today; S.cats = ['مدرب','مدربة','متدرب','متدربة','إداري','منسق','منظم','مسيّر','مشرف']; S.roles = r.roles || {};
  S.skew = r.serverTime - Date.now(); index(); brand(); fillCats(); fillEvents(); renderAll();
}
async function boot(date){
  const r = await api('bootstrap', {date: date || undefined});
  applyBoot(r);
  try { ls.set('bootCache', JSON.stringify({at: Date.now(), r: r})); } catch(e){}
}
function index(){ S.byId = {}; S.people.forEach(p => S.byId[p.id] = p); (S.hidden || []).forEach(p => S.byId[p.id] = p); }
function brand(){
  const st = S.set; window.basmaApplyFonts && window.basmaApplyFonts(st); if (CFG.org) st.org = CFG.org; $('brandName').textContent = st.hdrName || st.org || 'بصمة'; $('brandSub').textContent = st.sub || 'منصة الحضور الذكي';
  $('brandLogo').innerHTML = st.logo ? `<img src="${esc(st.logo)}" alt="">` : '<svg><use href="#i-finger"/></svg>';
  $('homeOrg').textContent = $('scanOrg').textContent = st.org || '';
  ls.set('basma_org', st.org || ''); document.title = (st.org ? st.org + ' | ' : '') + 'بصمة';
  $('licBar').hidden = !st.licenseExpired;
}
function buildNav(){
  const pg = PAGES.filter(p => can(p.need));
  $('nav').innerHTML = pg.map(p => `<button data-go="${p.k}"><svg><use href="#${p.i}"/></svg>${p.t}</button>`).join('');
  $('bnav').innerHTML = pg.slice(0, 5).map(p => p.fab ? `<button class="fab-b" data-go="${p.k}"><span class="fab"><svg><use href="#${p.i}"/></svg></span>${p.t}</button>` : `<button data-go="${p.k}"><svg><use href="#${p.i}"/></svg>${p.t}</button>`).join('') + (pg.length > 5 ? `<button data-more><svg><use href="#i-gear"/></svg>المزيد</button>` : '');
  qa('[data-go]').forEach(b => b.onclick = e => { e.preventDefault(); go(b.dataset.go); });
  const m = $('bnav').querySelector('[data-more]'); if (m) m.onclick = () => ask('المزيد', '', [], {list: pg.slice(5)});
}
function applyNeeds(){ qa('[data-need]').forEach(el => el.hidden = !can(needOf(el.dataset.need))); }
function go(k){
  const p = PAGES.find(x => x.k === k); if (!p || !can(p.need)) k = rank() === 2 ? 'scan' : 'home';
  if (S.view === 'scan' && k !== 'scan') stopCam();
  S.view = k; document.body.dataset.view = k;
  qa('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + k));
  qa('#nav [data-go],#bnav [data-go]').forEach(b => b.setAttribute('aria-current', b.dataset.go === k ? 'page' : 'false'));
  history.replaceState(null, '', location.pathname + location.search + '#' + k); window.scrollTo(0, 0);
  ({home: renderHome, scan: enterScan, people: renderPeople, events: renderEvents, reports: renderReports, team: loadTeam, settings: renderSettings}[k] || (() => {}))();
}
function renderAll(){ if (S.view) go(S.view); }
function cats(){ const u = [...new Set(S.people.map(p => p.cat).filter(Boolean))]; return u.length ? u : S.cats; }
function depts(cat){ return [...new Set(S.people.filter(p => !cat || p.cat === cat).map(p => p.dept).filter(Boolean))].sort((a,b) => a.localeCompare(b,'ar')); }
function fillCats(){
  qa('.catSel').forEach(s => { const v = s.value; s.innerHTML = '<option value="">كل الفئات</option>' + cats().map(c => `<option>${esc(c)}</option>`).join(''); s.value = v; });
  $('fCat').innerHTML = S.cats.map(c => `<option>${esc(c)}</option>`).join('') + '<option value="__other">أخرى…</option>';
  $('deptList').innerHTML = depts().map(d => `<option value="${esc(d)}">`).join('');
}
function fillDept(sel, cat, all){ const v = sel.value, ds = depts(cat); sel.innerHTML = `<option value="">${all || 'كل الصفوف والأقسام'}</option>` + ds.map(d => `<option>${esc(d)}</option>`).join(''); sel.value = ds.includes(v) ? v : ''; if (['boardDept','bulkDept','logDept'].includes(sel.id)) sel.hidden = !ds.length; }
function fillEvents(){
  const evs = S.events.slice().sort((a,b) => String(b.date).localeCompare(String(a.date)));
  const o = '<option value="">الدوام اليومي</option>' + evs.map(e => `<option value="${esc(e.id)}">${esc(e.name)} — ${esc(String(e.date).slice(0,10))}</option>`).join('');
  ['scanEvent','logEvent'].forEach(id => { const s = $(id), v = s.value; s.innerHTML = o; s.value = v; });
}
const filt = (list, cat, dept, q) => list.filter(p => (!cat || p.cat === cat) && (!dept || p.dept === dept) && (!q || (p.name + ' ' + (p.emp||'')).toLowerCase().includes(q.toLowerCase())));

/* ---------------- الرئيسية ---------------- */
let homeFilter = '';
function ring(svg, parts, label, sub){
  const tot = parts.reduce((a,p) => a + p.v, 0) || 1, R = 66, C = 2 * Math.PI * R; let off = 0;
  svg.innerHTML = `<circle class="bgc" cx="80" cy="80" r="${R}"/>` + parts.filter(p => p.v > 0).map(p => { const L = p.v / tot * C; const s = `<circle cx="80" cy="80" r="${R}" stroke="${p.c}" stroke-dasharray="${Math.max(0, L-2)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 80 80)" stroke-linecap="round"/>`; off += L; return s; }).join('')
    + `<text x="80" y="84" text-anchor="middle" font-size="32">${esc(label)}</text><text x="80" y="108" text-anchor="middle" font-size="11" opacity=".7" style="font-family:var(--body);font-weight:400">${esc(sub || '')}</text>`;
}
function todayRows(){ const m = {}; S.att.forEach(r => { if (!r.event) m[r.pid] = r; }); return S.people.filter(p => !isVisitor(p)).map(p => ({p, rec: m[p.id], st: dayStatus(p, m[p.id], S.today)})); }
function renderHome(){
  ridges($('heroRidges'), 400, 20, {seed: 3});
  tick();
  const rows = todayRows(), cnt = {p:0,l:0,a:0,o:0,v:0,w:0}; rows.forEach(r => cnt[r.st.c] = (cnt[r.st.c]||0) + 1);
  const att = cnt.p + cnt.l + cnt.o, base = rows.length - cnt.w + (cnt.w && !isWork(S.today) ? 0 : 0);
  const pct = rows.length ? Math.round(att * 100 / Math.max(1, rows.filter(r => r.st.c !== 'w' || r.st.t === 'لم يصل').length)) : 0;
  ring($('ring'), [{v:cnt.p,c:'var(--ok)'},{v:cnt.l,c:'var(--late)'},{v:cnt.o,c:'var(--out)'},{v:cnt.v,c:'var(--leave)'},{v:cnt.a,c:'var(--bad)'},{v:cnt.w,c:'rgba(255,255,255,.18)'}], pct + '%', 'نسبة الحضور');
  $('legend').innerHTML = [['p','حاضر'],['l','متأخر'],['o','انصرف'],['v','بعذر'],['a','غائب'],['w','لم يصل بعد']].map(([c,t]) => `<span><i style="background:var(--${{p:'ok',l:'late',o:'out',v:'leave',a:'bad',w:'wait'}[c]})"></i>${t}<b>${cnt[c]||0}</b></span>`).join('');
  $('stats').innerHTML = [['all','الإجمالي',rows.length,'t'],['p','حاضر',cnt.p,'p'],['l','متأخر',cnt.l,'l'],['a','غائب',cnt.a,'a'],['o','انصرف',cnt.o,'o'],['v','إجازة/عذر',cnt.v,'v']]
    .map(([k,t,v,c]) => `<button class="stat s-${c}${homeFilter === k || (!homeFilter && k==='all') ? ' sel' : ''}" data-k="${k}"><b class="num">${v}</b><small>${t}</small></button>`).join('');
  qa('#stats .stat').forEach(b => b.onclick = () => { homeFilter = b.dataset.k === 'all' ? '' : b.dataset.k; renderHome(); });
  fillDept($('boardDept'), $('boardCat').value);
  renderBoard();
}
function renderBoard(){
  const q = $('boardSearch').value.trim(), cat = $('boardCat').value, dept = $('boardDept').value;
  const rows = todayRows().filter(r => (!cat || r.p.cat === cat) && (!dept || r.p.dept === dept) && (!q || r.p.name.includes(q)) && (!homeFilter || r.st.c === homeFilter));
  $('boardInfo').textContent = rows.length + ' شخص' + (isWork(S.today) ? '' : ' · اليوم ليس يوم دوام');
  if (!S.people.length) { $('board').innerHTML = `<div class="empty"><svg><use href="#i-users"/></svg><h3>ابدأ بإضافة الأشخاص</h3><p>ارفع جدول الأسماء من نظام نور أو Excel، وتصدر البطاقات فورًا.</p>${can(3) ? '<button class="btn gold" data-go2="people">إضافة الأشخاص</button>' : ''}</div>`; qa('[data-go2]').forEach(b => b.onclick = () => go(b.dataset.go2)); return; }
  const order = {l:0,a:1,p:2,o:3,v:4,w:5};
  rows.sort((a,b) => order[a.st.c] - order[b.st.c] || a.p.name.localeCompare(b.p.name,'ar'));
  $('board').innerHTML = rows.slice(0, 600).map(r => `<div class="tile s-${r.st.c}">${av(r.p)}<div style="min-width:0"><div class="nm">${esc(r.p.name)}</div><div class="tm">${esc(r.st.t)}${r.rec && r.rec.in ? ' · ' + t12(r.rec.in) : ''}${r.st.late ? ' · ' + r.st.late + 'د' : ''}</div></div></div>`).join('') || '<div class="empty"><p>لا نتائج</p></div>';
}
function tick(){
  const d = new Date(Date.now() + S.skew), t = d.toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit', hour12:true}).replace(/\s?(am|pm)/i, (m, x) => `<small>${x.toLowerCase() === 'am' ? 'ص' : 'م'}</small>`);
  const t2 = t.replace(/^0/, '');
  $('clock').innerHTML = t2; $('scanClock').innerHTML = t2;
  $('dateG').textContent = fmtG.format(d); $('dateH').textContent = fmtH.format(d); $('scanDate').textContent = fmtG.format(d) + ' · ' + fmtH.format(d);
  if (S.today && ymd(d) !== S.today && S.tok && S.user && S.user.r !== 'member') { S.today = ymd(d); S.att = []; refreshDay(); }
}
async function refreshDay(){ try { const r = await api('attDay', {date: S.today}); S.att = r.att || []; if (S.view === 'home') renderHome(); } catch(e){} }

/* ---------------- التسجيل ---------------- */
let stream = null, det = null, scanLoop = 0, lastCode = '', lastAt = 0, kbuf = '', kat = 0;
function enterScan(){
  tick(); renderRecent(); updQueue();
  setTimeout(() => { if (!matchMedia('(pointer:coarse)').matches) $('manualCode').focus(); }, 50);
}
async function startCam(){
  if (stream) return;
  const msg = $('camMsg'); msg.textContent = 'جارٍ طلب إذن الكاميرا…';
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw {name: 'NoMedia'};
    if ('BarcodeDetector' in window && !det) {
      let fm = ['qr_code','code_128','code_39','ean_13'];
      try { const sup = await BarcodeDetector.getSupportedFormats(); const f = fm.filter(x => sup.indexOf(x) >= 0); if (f.length) fm = f; } catch(_){}
      try { det = new BarcodeDetector({formats: fm}); } catch(_){ try { det = new BarcodeDetector(); } catch(__){} }
    }
    const id = $('camSel').value;
    const tries = (id ? [{video: {deviceId: {exact: id}}}] : []).concat([{video: {facingMode: {ideal: 'environment'}, width: {ideal: 1920}, height: {ideal: 1080}, frameRate: {ideal: 30}}}, {video: {facingMode: {ideal: 'environment'}, width: {ideal: 1280}}}, {video: {facingMode: 'environment'}}, {video: true}]);
    let err = null;
    for (const c of tries) {
      try { c.audio = false; stream = await navigator.mediaDevices.getUserMedia(c); break; }
      catch(e){ err = e; if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) break; }
    }
    if (!stream) throw err || {name: 'Unknown'};
    try { const tk = stream.getVideoTracks()[0], cp = tk.getCapabilities ? tk.getCapabilities() : {}; const adv = {}; if (cp.focusMode && cp.focusMode.indexOf('continuous') >= 0) adv.focusMode = 'continuous'; if (cp.exposureMode && cp.exposureMode.indexOf('continuous') >= 0) adv.exposureMode = 'continuous'; if (cp.whiteBalanceMode && cp.whiteBalanceMode.indexOf('continuous') >= 0) adv.whiteBalanceMode = 'continuous'; if (Object.keys(adv).length) await tk.applyConstraints({advanced: [adv]}); tk.onended = () => { if (stream) { stopCam(); setTimeout(startCam, 1500); } }; } catch(_){}
    const v = $('video'); v.setAttribute('playsinline', ''); v.muted = true; v.srcObject = stream;
    try { await v.play(); } catch(_){ await new Promise(r => setTimeout(r, 300)); await v.play(); }
    msg.textContent = '';
    v.hidden = false; $('camIdle').hidden = true; $('brk').hidden = false; $('sweep').hidden = false; $('camStop').hidden = false;
    try {
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      if (cams.length > 1) { $('camSel').hidden = false; $('camSel').innerHTML = cams.map((c,i) => `<option value="${esc(c.deviceId)}">${esc(c.label || 'كاميرا ' + (i+1))}</option>`).join(''); }
    } catch(_){}
    if (!det && !window.jsQR) { msg.textContent = 'يجهّز القارئ…'; try { await loadJsQR(); msg.textContent = ''; } catch(_) { msg.textContent = 'الكاميرا تعمل لكن القراءة التلقائية غير مدعومة هنا. اكتب الرقم أو استخدم قارئ باركود.'; return; } }
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', {willReadFrequently: true}); let fr = 0, work = false;
    const decode = async () => {
      let val = '';
      if (det) { try { const r = await det.detect(v); if (r[0]) val = r[0].rawValue; } catch(_){} }
      if (!val && window.jsQR && v.videoWidth) {
        const w = v.videoWidth, h = v.videoHeight, full = fr % 3 === 0; fr++;
        const side = full ? Math.min(w, h) : Math.round(Math.min(w, h) * 0.7), sx = Math.round((w - side) / 2), sy = Math.round((h - side) / 2), out = Math.min(720, side);
        cv.width = out; cv.height = out; cx.drawImage(v, sx, sy, side, side, 0, 0, out, out);
        const im = cx.getImageData(0, 0, out, out), q = jsQR(im.data, out, out, {inversionAttempts: fr % 2 ? 'attemptBoth' : 'dontInvert'});
        if (q && q.data) val = q.data;
      }
      return val;
    };
    const loop = async () => { if (!stream) return; if (v.readyState >= 2 && !work) { work = true; try { const val = await decode(); if (val) onCode(val); } catch(e){} work = false; } scanLoop = setTimeout(loop, det ? 70 : 90); };
    loop();
  } catch(e){
    if (stream) { try { stream.getTracks().forEach(t => t.stop()); } catch(_){} stream = null; }
    const n = (e && e.name) || '';
    msg.textContent = n === 'NotAllowedError' || n === 'SecurityError' ? 'الإذن مرفوض: اضغط أيقونة القفل بجانب العنوان ← الأذونات ← الكاميرا ← السماح، ثم أعد التحميل واضغط تشغيل الكاميرا.'
      : n === 'NotReadableError' || n === 'AbortError' ? 'الكاميرا مشغولة بتطبيق آخر. أغلق التطبيقات التي تستخدمها ثم اضغط تشغيل الكاميرا مرة أخرى.'
      : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'لم يتم العثور على كاميرا في هذا الجهاز.'
      : 'تعذّر تشغيل الكاميرا (' + (n || 'خطأ') + '). افتح المنصة من رابطها المباشر في Chrome ثم اسمح بالكاميرا.';
  }
}
function stopCam(){ clearTimeout(scanLoop); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; const v = $('video'); if (v) { v.hidden = true; $('camIdle').hidden = false; $('brk').hidden = true; $('sweep').hidden = true; $('camStop').hidden = true; } }
function onCode(code, manual){
  code = String(code || '').trim(); if (!code) return;
  const now = Date.now(); if (code === lastCode && now - lastAt < 4000) return; lastCode = code; lastAt = now;
  doScan(code, manual);
}
async function doScan(code, manual){
  const d = {code, mode: $('scanMode').value, event: $('scanEvent').value, manual: manual ? 1 : 0};
  try { const r = await api('scan', d); afterScan(r); }
  catch(e){
    if (e.net && /^B1\./.test(code)) { const q = JSON.parse(ls.get('basma_q') || '[]'); q.push(Object.assign(d, {at: Date.now()})); ls.set('basma_q', JSON.stringify(q.slice(-2000))); updQueue();
      showTk('w', 'i-clock', 'محفوظ دون اتصال', {name: 'سيُرسل تلقائيًا عند عودة الإنترنت'}, hm()); beep('warn'); }
    else { showTk('a', 'i-alert', 'تعذّر التسجيل', {name: e.message}, ''); beep(false); }
  }
}
function afterScan(r){
  const p = r.person || {}, rec = r.rec, st = r.status || {};
  if (rec) { const i = S.att.findIndex(x => x.key === rec.key); i >= 0 ? S.att[i] = rec : S.att.push(rec); }
  const M = {in: [st.c === 'l' ? 'l' : 'p', 'i-check', st.c === 'l' ? 'حضور متأخر ' + st.late + ' دقيقة' : 'تم تسجيل الحضور', true], out: ['o', 'i-exit', 'تم تسجيل الانصراف', true], dup: ['l', 'i-clock', 'مسجّل مسبقًا', 'warn'], done: ['t', 'i-check', 'أتمّ الحضور والانصراف', 'warn'], noin: ['a', 'i-alert', 'لا يوجد حضور مسجّل اليوم', false], info: ['v', 'i-alert', 'حالة اليوم: ' + (rec && rec.manual || ''), 'warn'], bad: ['a', 'i-alert', r.msg || 'بطاقة مرفوضة', false]}[r.res] || ['a','i-alert','غير معروف',false];
  showTk(M[0], M[1], M[2], p, rec ? (r.res === 'out' ? rec.out : rec.in) : ''); beep(M[3]); try { window.__kHello && window.__kHello(p, M[0], r.res); } catch(_){}
  if (r.res !== 'bad') { S.recent.unshift({p, t: M[2], c: M[0], at: hm()}); S.recent = S.recent.slice(0, 14); renderRecent(); }
}
function showTk(c, icon, title, p, time){
  const box = $('tk'); box.style.setProperty('--c', `var(--${{p:'ok',l:'late',a:'bad',o:'out',v:'leave',w:'wait',t:'ink2'}[c]})`);
  box.innerHTML = `<div class="tk-top"><svg><use href="#${icon}"/></svg>${esc(title)}</div><div class="tk-body">${p.id ? av(p) : ''}<div style="min-width:0"><div class="tk-name">${esc(p.name || '')}</div><div class="tk-sub">${esc([p.cat, p.dept].filter(Boolean).join(' · '))}</div>${time ? `<div class="tk-time num">${t12(time)}</div>` : ''}</div></div>`;
  $('ticket').classList.add('on'); clearTimeout(showTk.h); showTk.h = setTimeout(() => $('ticket').classList.remove('on'), c === 'a' ? 3200 : 1900);
}
function renderRecent(){ $('recent').innerHTML = S.recent.length ? S.recent.map(r => `<li>${av(r.p)}<div style="flex:1;min-width:0"><b>${esc(r.p.name)}</b><small>${esc(r.t)}</small></div><span class="tag s-${r.c}">${esc(t12(r.at))}</span></li>`).join('') : '<li class="ghost">لا توجد تسجيلات بعد</li>'; }
function updQueue(){ const n = JSON.parse(ls.get('basma_q') || '[]').length; $('queueNote').hidden = !n; $('queueNote').textContent = n + ' تسجيل محفوظ دون اتصال، سيُرسل تلقائيًا.'; if ($('qTxt')) $('qTxt').textContent = n; }
let flushing = false;
async function flushQueue(){
  if (flushing || !S.tok || !can(2)) return; let q = JSON.parse(ls.get('basma_q') || '[]'); if (!q.length) return; flushing = true; let ok = 0;
  try { while (q.length) { const it = q[0]; try { await api('scan', it); } catch(e){ if (e.net) break; } q.shift(); ok++; ls.set('basma_q', JSON.stringify(q)); } }
  finally { flushing = false; updQueue(); if (ok) { toast('أُرسل ' + ok + ' تسجيل معلّق'); refreshDay(); } }
}

/* ---------------- الأشخاص ---------------- */
let editId = '', fPhoto = null, peopleLimit = 120;
function renderPeople(){
  const q = $('peopleSearch').value.trim(), cat = $('peopleCat').value;
  const list = filt(S.showHidden ? S.people.concat(S.hidden || []) : S.people, cat, '', q).sort((a,b) => a.name.localeCompare(b.name,'ar'));
  $('peopleCount').textContent = list.length + ' شخص';
  fillDept($('bulkDept'), $('bulkCat').value);
  $('peopleList').innerHTML = list.slice(0, peopleLimit).map(p => `<div class="item" data-id="${esc(p.id)}">${av(p)}<div class="meta"><b>${esc(p.name)}</b><small>${esc([p.cat, p.dept, p.emp].filter(Boolean).join(' · '))}${S.hiddenSet && S.hiddenSet.has(p.id) ? ' · مخفي' : ''}${p.hasPin ? ' · 🔑' : ''}${p.hasCert ? ' · 📜' : ''}</small>${(() => { const ns = String(p.reg || '').split(',').filter(Boolean).map(id => (S.events || []).find(e => e.id === id)).filter(Boolean).map(e => e.name); return ns.length ? `<small class="pev">🗓 ${esc(ns.join('، '))}</small>` : ''; })()}</div>
    <div class="acts"><button class="icon-btn" data-a="hide" title="${S.hiddenSet && S.hiddenSet.has(p.id) ? 'إظهار الاسم' : 'إخفاء الاسم'}" style="font-size:15px">${S.hiddenSet && S.hiddenSet.has(p.id) ? '👁' : '🙈'}</button><button class="icon-btn" data-a="card" title="البطاقة"><svg><use href="#i-card"/></svg></button><button class="icon-btn" data-a="pin" title="رمز دخول البوابة"><svg><use href="#i-key"/></svg></button><button class="icon-btn" data-a="cert" title="الشهادة"><svg><use href="#i-file"/></svg></button><button class="icon-btn" data-a="edit" title="تعديل"><svg><use href="#i-edit"/></svg></button>${can(4) ? '<button class="icon-btn danger" data-a="del" title="حذف"><svg><use href="#i-del"/></svg></button>' : ''}</div></div>`).join('')
    + (list.length > peopleLimit ? `<button class="btn" id="moreP">عرض المزيد (${list.length - peopleLimit})</button>` : '')
    || `<div class="empty"><svg><use href="#i-users"/></svg><p>لا يوجد أشخاص بعد. ارفع الجدول أو أضف يدويًا.</p></div>`;
  if ($('moreP')) $('moreP').onclick = () => { peopleLimit += 300; renderPeople(); };
}
function personAct(id, a){
  const p = S.byId[id]; if (!p) return;
  if (a === 'hide') return api('peopleHide', {id, hide: S.hiddenSet && S.hiddenSet.has(id) ? 0 : 1}).then(r => { toast(S.hiddenSet && S.hiddenSet.has(id) ? 'أُظهر الاسم' : 'أُخفي الاسم (لا يظهر في اللوحة والبطاقات ويبقى محفوظًا)'); return boot(); }).catch(x => toast(x.message, true));
  if (a === 'card') return openCard(p);
  if (a === 'edit') return editPerson(p);
  if (a === 'pin') return issuePin(p);
  if (a === 'cert') return certMenu(p);
  if (a === 'del') return ask('حذف ' + p.name + '؟', 'تُحذف بياناته الشخصية ويبقى سجل حضوره السابق في التقارير. لا يمكن التراجع.', [], {danger:true}).then(ok => ok && api('personDelete', {id}).then(() => { S.people = S.people.filter(x => x.id !== id); index(); renderPeople(); toast('تم الحذف'); }).catch(e => toast(e.message, true)));
}
async function issuePin(p){
  if (!await ask('رمز دخول البوابة — ' + p.name, p.hasPin ? 'سيُلغى الرمز القديم ويصدر رمز جديد.' : 'يدخل به الشخص بوابته ليرى حضوره وغيابه وشهادته.', [])) return;
  try { const r = await api('personPin', {id: p.id}); p.hasPin = true; renderPeople();
    await ask('رمز الدخول الجديد', `الرقم: ${p.emp || (p.phone || '').replace(/^966/,'0')} — الرمز: ${r.pin}`, [], {info: `<div class="pinbox"><small>رقم الدخول</small><b class="num">${esc(p.emp || (p.phone||'').replace(/^966/,'0') || '—')}</b><small>رمز الدخول</small><b class="num big">${esc(r.pin)}</b></div><p class="muted small">انسخه وأرسله للشخص الآن؛ لن يظهر مرة أخرى.</p>`, okText: 'تم'});
  } catch(e){ toast(e.message, true); }
}
async function certMenu(p){
  const opts = [{t: 'إرفاق شهادة (PDF أو صورة)', v: 'up'}]; if (p.hasCert) { opts.push({t: 'عرض الشهادة المرفقة', v: 'view'}, {t: 'حذف الشهادة', v: 'del'}); }
  const v = await ask('شهادة ' + p.name, p.hasCert ? 'توجد شهادة مرفقة.' : 'لا توجد شهادة مرفقة. إن رفعت قالبًا في الإعدادات تُنشأ الشهادة تلقائيًا للمستحقين.', [], {choices: opts}); if (!v) return;
  if (v === 'up') return pickFile('application/pdf,image/png,image/jpeg,image/webp', async f => {
    if (f.size > 4 * 1024 * 1024) return toast('الحد الأقصى 4 ميجابايت', true);
    toast('جارٍ رفع الشهادة…'); try { await api('certUpload', {id: p.id, mime: f.type, data: await fileB64(f)}); p.hasCert = true; renderPeople(); if (S.view === 'reports') renderStatsTable(); toast('أُرفقت الشهادة ✓'); } catch(e){ toast(e.message, true); } });
  if (v === 'view') { try { const r = await api('certGet', {id: p.id}); saveBlob(b64ToBlob(r.data, r.mime), 'شهادة-' + p.name + (r.mime === 'application/pdf' ? '.pdf' : '.png')); } catch(e){ toast(e.message, true); } }
  if (v === 'del') { try { await api('certDelete', {id: p.id}); p.hasCert = false; renderPeople(); toast('حُذفت الشهادة'); } catch(e){ toast(e.message, true); } }
}
function pickFile(accept, cb){ const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => i.files[0] && cb(i.files[0]); i.click(); }
function editPerson(p){
  editId = p ? p.id : ''; fPhoto = null;
  $('formTitle').textContent = p ? 'تعديل: ' + p.name : 'إضافة شخص'; $('fCancel').hidden = !p;
  $('fName').value = p ? p.name : ''; $('fCat').value = p ? p.cat : (S.cats[0] || 'طالب'); { const _co = $('fCatOther'); if (p && p.cat && $('fCat').value !== p.cat) { $('fCat').value = '__other'; _co.value = p.cat; _co.hidden = false; } else { _co.value = ''; _co.hidden = true; } } $('fDept').value = p ? p.dept || '' : '';
  $('fEmp').value = p ? p.emp || '' : ''; $('fNid').value = p ? p.nid || '' : ''; $('fPhone').value = p ? String(p.phone || '').replace(/^966/, '0') : '';
  $('fMail').value = p ? p.email || '' : ''; $('fPlace').value = p ? p.place || '' : ''; $('fCountry').value = p ? p.country || '' : ''; $('fNote').value = p ? p.note || '' : '';
  $('fNid').pattern = p && /•/.test(p.nid || '') ? '.*' : '[0-9]{10}';
  setPhotoPrev(p && p.photo); $('fSave').textContent = p ? 'حفظ التعديل' : 'حفظ وإصدار البطاقة';
  if (p) $('personForm').scrollIntoView({behavior:'smooth', block:'start'}); $('fName').focus();
}
function setPhotoPrev(src){ $('fPhotoPrev').innerHTML = src ? `<img src="${esc(src)}" alt="">` : 'صورة'; $('fPhotoClear').hidden = !src; }
async function onPhoto(f){ if (!f) return; try { fPhoto = await shrinkImg(f, 260, 44000); setPhotoPrev(fPhoto); } catch(e){ toast(e.message, true); } }
async function savePerson(e){
  e.preventDefault(); const p = editId ? S.byId[editId] : null, nid = $('fNid').value.trim();
  const d = {id: editId || undefined, name: $('fName').value.trim(), cat: catPick('fCat','fCatOther'), dept: $('fDept').value.trim(), emp: $('fEmp').value.trim(), phone: $('fPhone').value.trim(), email: $('fMail').value.trim(), note: $('fNote').value.trim(), place: $('fPlace').value.trim(), country: $('fCountry').value.trim()};
  if (!d.cat) { toast('اختر الصفة أو اكتبها في خانة «أخرى»', true); return; }
  if (/•/.test(nid)) d.keepNid = 1; else d.nid = nid;
  if (fPhoto !== null) d.photo = fPhoto; else if (p) d.keepPhoto = 1;
  busy($('fSave'), true);
  try { const r = await api('personSave', d); const np = r.person; const i = S.people.findIndex(x => x.id === np.id); i >= 0 ? S.people[i] = np : S.people.push(np); index(); fillCats();
    toast(editId ? 'تم حفظ التعديل' : 'تمت الإضافة وصدرت البطاقة'); const was = editId; editPerson(null); renderPeople(); if (!was) openCard(np, r.code);
  } catch(x){ toast(x.message, true); } finally { busy($('fSave'), false); }
}
let cardP = null, cardCode = '';
async function openCard(p, code){
  cardP = p; cardCode = code || ''; { const cc = $('cardCanvas'); cc.width = S.portrait ? 638 : 1012; cc.height = S.portrait ? 1012 : 638; cc.classList.toggle('por', !!S.portrait); } if ($('cardOri')) $('cardOri').textContent = S.portrait ? 'اتجاه: رأسي ⟲ أفقي' : 'اتجاه: أفقي ⟲ رأسي';
  if (!cardCode) { try { cardCode = (await api('cardCodes', {ids: [p.id]})).codes[p.id]; } catch(e){ return toast(e.message, true); } }
  { const rg = String(p.reg || '').split(',').filter(Boolean), last = rg[rg.length-1]; await drawCard($('cardCanvas'), p, cardCode, Object.assign({}, S.set, await evSetFor(p))); } openModal('mCard');
}
async function bulkCards(kind){
  const list = filt(S.people, $('bulkCat').value, $('bulkDept').value).sort((a,b) => (a.dept||'').localeCompare(b.dept||'','ar') || a.name.localeCompare(b.name,'ar'));
  if (!list.length) return toast('لا يوجد أشخاص في هذا الاختيار', true);
  if (list.length > 600 && !await ask('عدد كبير', list.length + ' بطاقة قد تستغرق وقتًا. متابعة؟', [])) return;
  const btn = kind === 'zip' ? $('zipBtn') : $('printBtn'); busy(btn, true);
  try {
    const codes = {}; for (let i = 0; i < list.length; i += 400) Object.assign(codes, (await api('cardCodes', {ids: list.slice(i, i+400).map(p => p.id)})).codes);
    const c = document.createElement('canvas'); c.width = 1012; c.height = 638;
    if (kind === 'zip') {
      const z = new JSZip();
      for (let i = 0; i < list.length; i++) { const p = list[i]; if (!codes[p.id]) continue; await drawCard(c, p, codes[p.id]); const b = await new Promise(r => c.toBlob(r, 'image/png')); z.file(((p.dept ? p.dept + '/' : '') + p.name + (p.emp ? ' - ' + p.emp : '')).replace(/[\\:*?"<>|]/g, '') + '.png', b); if (i % 20 === 0) btn.textContent = 'جارٍ التجهيز ' + (i+1) + '/' + list.length; }
      saveBlob(await z.generateAsync({type:'blob'}), 'بطاقات-' + ($('bulkDept').value || $('bulkCat').value || 'الكل') + '.zip');
    } else {
      let html = '<div class="sheetp">';
      for (const p of list) { if (!codes[p.id]) continue; await drawCard(c, p, codes[p.id]); html += `<img src="${c.toDataURL('image/jpeg', .9)}">`; }
      $('printArea').innerHTML = html + '</div>'; doPrint();
    }
  } catch(e){ toast(e.message, true); } finally { busy(btn, false); $('zipBtn').textContent = 'تنزيل البطاقات (ZIP)'; }
}
function doPrint(){ document.body.classList.add('printing'); setTimeout(() => { window.print(); setTimeout(() => { document.body.classList.remove('printing'); $('printArea').innerHTML = ''; }, 800); }, 250); }

/* ---------------- الاستيراد ---------------- */
const MAP = [
  ['nid', /هوية|السجل المدني|الإقامة|national|\bnid\b|iqama/i],
  ['phone', /جوال|هاتف|موبايل|phone|mobile|تواصل/i],
  ['email', /بريد|ايميل|إيميل|e-?mail/i],
  ['emp', /رقم الطالب|الرقم الوظيفي|رقم الموظف|رقم المتدرب|رقم المعلم|الرقم الأكاديمي|^الرقم$|^رقم$|\bid\b|student.?id|emp/i],
  ['cat', /الصفة|الفئة|النوع|category|type|role/i],
  ['grade', /^الصف|المرحلة|المستوى|grade|level/i],
  ['cls', /الفصل|الشعبة|القسم|الدورة|المجموعة|class|section|dept|department|group/i],
  ['name', /اسم|الاسم|name/i],
  ['note', /ملاحظ|note/i]
];
async function readSheet(f){
  if (/\.csv$/i.test(f.name) || f.type === 'text/csv') {
    let t = await f.text(); t = t.replace(/^﻿/, ''); const sep = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i+1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === sep) { row.push(cur); cur = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i+1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += ch; }
    if (cur || row.length) { row.push(cur); rows.push(row); } return rows;
  }
  const z = await JSZip.loadAsync(await f.arrayBuffer()), P = new DOMParser(), sst = [];
  const sf = z.file('xl/sharedStrings.xml'); if (sf) { const d = P.parseFromString(await sf.async('string'), 'application/xml'); [...d.getElementsByTagName('si')].forEach(si => sst.push([...si.getElementsByTagName('t')].map(x => x.textContent).join(''))); }
  let path = 'xl/worksheets/sheet1.xml';
  try { const wb = P.parseFromString(await z.file('xl/workbook.xml').async('string'), 'application/xml'), sh = wb.getElementsByTagName('sheet')[0], rid = sh.getAttribute('r:id') || sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const rels = P.parseFromString(await z.file('xl/_rels/workbook.xml.rels').async('string'), 'application/xml'); const rel = [...rels.getElementsByTagName('Relationship')].find(r => r.getAttribute('Id') === rid); if (rel) path = 'xl/' + rel.getAttribute('Target').replace(/^\/?xl\//, '').replace(/^\//, ''); } catch(e){}
  const wf = z.file(path) || z.file(/xl\/worksheets\/sheet\d*\.xml/)[0]; if (!wf) throw new Error('لم أجد ورقة بيانات في الملف');
  const doc = P.parseFromString(typeof wf.async === 'function' ? await wf.async('string') : '', 'application/xml'), rows = [];
  const col = r => { let n = 0; for (const ch of r.replace(/\d+/g, '')) n = n*26 + ch.charCodeAt(0) - 64; return n - 1; };
  [...doc.getElementsByTagName('row')].forEach(rw => { const r = []; [...rw.getElementsByTagName('c')].forEach(c => { const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0]; let val = '';
    if (t === 's' && v) val = sst[+v.textContent] || ''; else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join(''); else if (v) val = v.textContent;
    r[col(c.getAttribute('r') || 'A1')] = val; }); rows.push([...r].map(x => x == null ? '' : String(x).trim())); });
  return rows;
}
let impList = [];
async function importFile(f){
  if (!f) return;
  try {
    const rows = (await readSheet(f)).filter(r => r.some(x => String(x).trim()));
    if (rows.length < 2) throw new Error('الجدول فارغ');
    let hi = 0, best = -1, map = {};
    rows.slice(0, 15).forEach((r, i) => { const m = {}; let sc = 0; r.forEach((h, j) => { h = String(h).trim(); if (!h || h.length > 40) return; const k = (MAP.find(([, re]) => re.test(h)) || [])[0]; if (k && m[k] == null) { m[k] = j; sc++; } }); if (sc > best && m.name != null) { best = sc; hi = i; map = m; } });
    if (map.name == null) throw new Error('لم أجد عمود الاسم. اجعل أول صف عناوين الأعمدة، منها «الاسم».');
    const defCat = $('peopleCat').value || 'طالب';
    impList = rows.slice(hi + 1).map(r => { const g = k => map[k] != null ? String(r[map[k]] || '').trim() : '';
      let phone = g('phone').replace(/\D/g, ''); if (/^5\d{8}$/.test(phone)) phone = '0' + phone;
      const dept = [g('grade'), g('cls')].filter(Boolean).join(' / ');
      return {name: g('name').replace(/\s+/g, ' '), cat: g('cat').slice(0, 30), dept, emp: g('emp').replace(/\.0$/, ''), nid: g('nid').replace(/\D/g, ''), phone, email: g('email'), note: g('note')}; }).filter(x => x.name.length > 2);
    const found = Object.keys(map).map(k => ({name:'الاسم', cat:'الصفة', grade:'الصف', cls:'الفصل/القسم', emp:'الرقم', nid:'الهوية', phone:'الجوال', email:'البريد', note:'ملاحظات'}[k])).join('، ');
    $('impSub').textContent = impList.length + ' اسم · الأعمدة المقروءة: ' + found;
    $('impBody').innerHTML = `<div class="row" style="margin-bottom:12px"><label class="f" style="flex:1">الصفة لمن ليس له صفة في الجدول<select class="in" id="impCat" data-other="impCatOther">${S.cats.map(c => `<option ${c === defCat ? 'selected' : ''}>${esc(c)}</option>`).join('')}<option value="__other">أخرى…</option></select><input class="in" id="impCatOther" placeholder="اكتب الصفة بنفسك…" maxlength="30" hidden style="margin-top:6px"></label></div>
      <div class="row" style="margin-bottom:12px"><label class="f" style="flex:1">ربط الأسماء بفعالية (اختياري)<select class="in" id="impEv"><option value="">بدون ربط</option>${(S.events || []).slice().sort((a,b) => String(b.date||'').localeCompare(String(a.date||''))).map(e => `<option value="${esc(e.id)}">${esc(e.name)}${e.date ? ' — ' + esc(e.date) : ''}</option>`).join('')}</select></label></div>
      <div class="tbl-wrap"><table><thead><tr><th>الاسم</th><th>الصفة</th><th>الصف/القسم</th><th>الرقم</th><th>الجوال</th></tr></thead><tbody>${impList.slice(0, 8).map(x => `<tr><td>${esc(x.name)}</td><td>${esc(x.cat || '—')}</td><td>${esc(x.dept)}</td><td class="num">${esc(x.emp)}</td><td class="num">${esc(x.phone)}</td></tr>`).join('')}</tbody></table></div>
      ${impList.length > 8 ? `<p class="muted small">و${impList.length - 8} آخرين…</p>` : ''}
      <p class="muted small">من له نفس الرقم أو الهوية يُحدَّث ولا يتكرر.</p>
      <div class="row" style="margin-top:14px"><button class="btn gold" id="impGo">استيراد ${impList.length} وإصدار البطاقات</button><span class="muted small" id="impProg"></span></div>`;
    $('impGo').onclick = runImport; openModal('mImport');
  } catch(e){ toast(e.message || 'تعذّرت قراءة الملف', true); }
  finally { $('importInput').value = ''; }
}
async function runImport(){
  const cat = catPick('impCat','impCatOther'); if (!cat) { toast('اكتب الصفة في خانة «أخرى»', true); return; } const impEv = $('impEv') ? $('impEv').value : '', list = impList.map(x => Object.assign({}, x, {cat: x.cat || cat}, impEv ? {ev: impEv} : {})); let a = 0, u = 0, s = 0;
  busy($('impGo'), true);
  try { for (let i = 0; i < list.length; i += 300) { $('impProg').textContent = 'جارٍ الإرسال ' + Math.min(list.length, i + 300) + '/' + list.length; const r = await api('personsImport', {list: list.slice(i, i + 300)}); a += r.added; u += r.updated; s += r.skipped; }
    closeModal('mImport'); toast(`أُضيف ${a}، حُدّث ${u}${s ? '، تُجوهل ' + s : ''}`); await boot(); renderPeople();
  } catch(e){ toast(e.message, true); } finally { busy($('impGo'), false); }
}

/* ---------------- Excel ---------------- */
function xcol(i){ let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
async function xlsx(rows, name, title){
  const X = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const safe = v => { v = v == null ? '' : v; if (typeof v === 'number') return v; v = String(v); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; };
  const all = title ? [[title]].concat([[]], rows) : rows, off = title ? 2 : 0;
  const widths = (rows[0] || []).map((_, j) => Math.min(48, Math.max(10, ...rows.slice(0, 200).map(r => String(r[j] == null ? '' : r[j]).length + 2))));
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="${off+1}" topLeftCell="A${off+2}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, j) => `<col min="${j+1}" max="${j+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${all.map((r, i) => `<row r="${i+1}">${r.map((v, j) => { v = safe(v); const ref = xcol(j) + (i+1), st = i === 0 && title ? 2 : i === off ? 1 : 0; return typeof v === 'number' ? `<c r="${ref}" s="${st}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr" s="${st}"><is><t xml:space="preserve">${X(v)}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const z = new JSZip();
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>');
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  z.file('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="بصمة" sheetId="1" r:id="rId1"/></sheets></workbook>');
  z.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
  z.file('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="3"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="14"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B2A2C"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf fontId="2" applyFont="1"/></cellXfs></styleSheet>');
  z.file('xl/worksheets/sheet1.xml', sheet);
  saveBlob(await z.generateAsync({type:'blob', mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), name + '.xlsx');
}

/* ---------------- الفعاليات ---------------- */
let evEdit = '';
function renderEvents(){
  const evs = S.events.slice().sort((a,b) => String(b.date).localeCompare(String(a.date)));
  const reg = {}; S.people.forEach(p => String(p.reg || '').split(',').forEach(e => e && (reg[e] = (reg[e] || 0) + 1)));
  const kids = {}; evs.forEach(e => { const pr = exOf(e).par; if (pr) (kids[pr] = kids[pr] || []).push(e); });
  Object.values(kids).forEach(a => a.sort((x,y) => x.name.localeCompare(y.name,'ar')));
  const card = (e, sub) => { const X = exOf(e), ks = kids[e.id] || []; return `<div class="item${sub ? ' sub-ev' : ''}" data-id="${esc(e.id)}"><span class="ev-date"><b>${esc(String(e.date).slice(8,10))}</b><small>${esc(String(e.date).slice(5,7))}/${esc(String(e.date).slice(0,4))}</small></span>
    <div class="meta"><b>${X.c ? '<i style="display:inline-block;width:10px;height:10px;border-radius:50%;margin-inline-end:6px;background:' + X.c + '"></i>' : ''}${esc(e.name)}${sub ? ' <span class="tag s-v">فرعي</span>' : ''}${!sub && ks.length ? ' <span class="tag s-p">برنامج رئيسي · ' + ks.length + ' فرعية</span>' : ''}</b><small>${esc([e.place, X.sp && ('برعاية ' + X.sp), rangeTxt(e), 'المسجلون ' + (reg[e.id] || 0) + (+e.cap ? '/' + e.cap : ''), +e.open ? 'التسجيل مفتوح' : 'التسجيل مغلق'].filter(Boolean).join(' · '))}</small></div>
    <div class="acts"><button class="icon-btn" data-a="roster" title="الكشف والإحصاءات"><svg><use href="#i-users"/></svg></button><button class="icon-btn" data-a="qr" title="رابط وQR التسجيل"><svg><use href="#i-mark"/></svg></button><button class="icon-btn" data-a="scan" title="تسجيل الحضور"><svg><use href="#i-finger"/></svg></button><button class="icon-btn" data-a="log" title="السجل"><svg><use href="#i-chart"/></svg></button><button class="icon-btn" data-a="rep" title="تقرير الدورة والشهادات"><svg><use href="#i-card"/></svg></button><button class="icon-btn" data-a="edit" title="تعديل"><svg><use href="#i-edit"/></svg></button>${can(4) ? '<button class="icon-btn danger" data-a="del" title="حذف"><svg><use href="#i-del"/></svg></button>' : ''}</div></div>`; };
  const mains = evs.filter(e => !exOf(e).par);
  let html = '';
  mains.forEach(e => { html += card(e, false); (kids[e.id] || []).forEach(k => { html += card(k, true); }); });
  $('eventList').innerHTML = html
    || `<div class="empty"><svg><use href="#i-event"/></svg><h3>لا توجد فعاليات</h3><p>أنشئ فعالية، وشارك رابطها أو الـQR مع الجمهور ليسجلوا ويستلموا تذاكرهم.</p></div>`;
  if (!evEdit && !$('evDate').value) $('evDate').value = S.today;
  fillParent(evEdit || undefined);
}
function evRoster(e){
  const X = exOf(e), par = X.par ? S.events.find(x => x.id === X.par) : null;
  const kids = S.events.filter(k => exOf(k).par === e.id);
  const stat = ev => { const ids = {}; S.people.forEach(p => { if (String(p.reg || '').split(',').includes(ev.id)) ids[p.id] = p; });
    const att = {}; S.att.forEach(a => { if (a.event === ev.id && (a.in || a.manual === 'حاضر')) att[a.pid] = 1; });
    const list = Object.values(ids).map(p => ({p, ok: !!att[p.id]})).sort((a,b) => a.p.name.localeCompare(b.p.name,'ar'));
    return {list, n: list.length, h: list.filter(x => x.ok).length}; };
  const st = (() => { if (!kids.length) return stat(e); const all = [e].concat(kids), ids = {}, att = {}, evIds = {}; all.forEach(ev => { evIds[ev.id] = 1; S.people.forEach(p => { if (String(p.reg || '').split(',').includes(ev.id)) ids[p.id] = p; }); }); S.att.forEach(a => { if (evIds[a.event] && (a.in || a.manual === 'حاضر')) att[a.pid] = 1; }); const list = Object.values(ids).map(p => ({p, ok: !!att[p.id]})).sort((a,b) => a.p.name.localeCompare(b.p.name,'ar')); return {list, n: list.length, h: list.filter(x => x.ok).length}; })(), pct = st.n ? Math.round(st.h * 100 / st.n) : 0;
  let g = document.getElementById('evRoster');
  if (!g) { g = document.createElement('div'); g.id = 'evRoster'; document.body.appendChild(g); g.addEventListener('click', ev => { if (ev.target === g) g.classList.remove('on'); }); }
  g.innerHTML = `<div class="evr-card"><div class="evr-head"><div><b>${esc(e.name)}</b><small>${par ? 'برنامج فرعي ضمن ' + esc(par.name) : (kids.length ? 'برنامج رئيسي · ' + kids.length + ' برامج فرعية' : esc(dDate(String(e.date).slice(0,10))))}</small></div><button type="button" class="icon-btn" id="evrX" title="إغلاق"><svg><use href="#i-x"/></svg></button></div>
    <div class="evr-stats"><div class="evr-chip"><b>${st.n}</b><span>المسجلون</span></div><div class="evr-chip p"><b>${st.h}</b><span>الحاضرون</span></div><div class="evr-chip a"><b>${st.n - st.h}</b><span>لم يحضروا</span></div><div class="evr-chip g"><b>${pct}%</b><span>نسبة الحضور</span></div></div>
    ${kids.length ? '<div class="evr-kids">' + kids.map(k => { const ks = stat(k); return `<button type="button" class="evr-kid" data-kid="${esc(k.id)}"><b>${esc(k.name)}</b><small>المسجلون ${ks.n} · الحاضرون ${ks.h} · ${ks.n ? Math.round(ks.h*100/ks.n) : 0}%</small></button>`; }).join('') + '</div>' : ''}
    <div class="evr-list">${st.list.map((x, i) => `<div class="evr-row"><span class="num">${i + 1}</span><b>${esc(x.p.name)}</b><span class="tag ${x.ok ? 's-p' : 's-a'}">${x.ok ? 'حاضر' : 'لم يحضر'}</span></div>`).join('') || '<div class="muted" style="padding:14px">لا توجد أسماء مرتبطة بهذه الفعالية بعد</div>'}</div></div>`;
  g.querySelector('#evrX').onclick = () => g.classList.remove('on');
  g.querySelectorAll('[data-kid]').forEach(b => b.onclick = () => { const k = S.events.find(x => x.id === b.dataset.kid); if (k) evRoster(k); });
  g.classList.remove('on'); void g.offsetWidth; g.classList.add('on');
}
window.__bs = {evSetFor, api: (...a) => api(...a), S: () => S, toast: (...a) => toast(...a), boot: (...a) => boot(...a), renderPeople: (...a) => renderPeople(...a)};
function evAct(id, a){
  const e = S.events.find(x => x.id === id); if (!e) return;
  if (a === 'roster') return evRoster(e);
  if (a === 'rep') return window.basmaEvReport && window.basmaEvReport(e);
  if (a === 'scan') { go('scan'); $('scanEvent').value = id; return; }
  if (a === 'log') { go('reports'); repTab('day'); $('logEvent').value = id; $('logDate').value = String(e.date).slice(0,10); loadDay(); return; }
  if (a === 'qr') { const url = orgLink() + '#ev-' + id; return ask(e.name, 'رابط تسجيل الجمهور في هذه الفعالية', [], {info: `<div class="linkbox"><canvas id="evQr" width="240" height="240"></canvas><div style="min-width:0;flex:1"><code class="num">${esc(url)}</code><div class="row" style="margin-top:10px"><button type="button" class="btn sm" id="evCopy">نسخ</button><button type="button" class="btn sm" id="evQrSave">حفظ QR</button></div></div></div>`, okText: 'إغلاق', after(){ qrCanvas($('evQr'), url); $('evCopy').onclick = () => copy(url); $('evQrSave').onclick = () => qrPoster(url, e.name, 'سجّل حضورك واستلم تذكرتك'); }}); }
  if (a === 'edit') { evEdit = id; $('evTitle').textContent = 'تعديل الفعالية'; $('evCancel').hidden = false; $('evName').value = e.name; $('evPlace').value = e.place || ''; $('evDate').value = String(e.date).slice(0,10); $('evStart').value = String(e.start || '').slice(0,5); $('evEnd').value = String(e.end || '').slice(0,5); { const X = exOf(e); $('evDesc').value = X.desc; $('evColor').value = X.c || '#2f7a76'; $('evColor2').value = X.c2 || '#c9a227'; $('evSp').value = X.spr; spFill(X.spr); $('evEndDate').value = X.ed; $('evEx').value = X.ex; $('evColor').dataset.set = X.c ? '1' : ''; } $('evCap').value = +e.cap || 0; $('evOpen').checked = +e.open === 1; $('evCert').checked = +e.cert === 1; fillParent(id, exOf(e).par || ''); $('evName').focus(); return; }
  if (a === 'del') ask('حذف الفعالية؟', e.name, [], {danger:true}).then(ok => ok && api('eventDelete', {id}).then(() => { S.events = S.events.filter(x => x.id !== id); fillEvents(); renderEvents(); }).catch(x => toast(x.message, true)));
}
function fillParent(excl, sel){ const el = $('evParent'); if (!el) return; const v = sel != null ? sel : el.value; el.innerHTML = '<option value="">بدون — برنامج مستقل</option>' + S.events.filter(e => !exOf(e).par && e.id !== excl).map(e => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join(''); el.value = v || ''; }
function resetEv(){ evEdit = ''; $('eventForm').reset(); $('evTitle').textContent = 'فعالية جديدة'; $('evCancel').hidden = true; $('evDate').value = S.today; $('evColor').value = '#2f7a76'; $('evColor2').value = '#c9a227'; $('evColor').dataset.set = ''; $('evOpen').checked = $('evCert').checked = true; $('evCap').value = 0; }
let evSaving = false;
async function saveEvent(e){
  if (e && e.preventDefault) e.preventDefault();
  if (evSaving) return; evSaving = true;
  const sb = document.querySelector('#eventForm button.primary'); busy(sb, true);
  try { await saveEvent0(e); } finally { evSaving = false; busy(sb, false); }
}
async function saveEvent0(e){
  e.preventDefault();
  const d = {id: evEdit || undefined, name: $('evName').value.trim(), place: $('evPlace').value.trim(), date: $('evDate').value, start: $('evStart').value, end: $('evEnd').value, desc: exPack($('evDesc').value.trim(), ($('evColor').dataset.set || $('evColor').value !== '#2f7a76') ? $('evColor').value : '', ($('evColor2').value !== '#c9a227') ? $('evColor2').value : '', spJoin(), $('evEndDate').value, $('evEx').value), cap: +$('evCap').value || 0, open: $('evOpen').checked ? 1 : 0, cert: $('evCert').checked ? 1 : 0};
  { const _par = $('evParent') ? $('evParent').value : ''; if (_par) { if (d.desc.indexOf('||EX:') < 0) d.desc = String(d.desc).slice(0, 280) + '||EX:|||||'; d.desc += '|' + _par; } }
  try { const r = await api('eventSave', d); const i = S.events.findIndex(x => x.id === r.event.id); i >= 0 ? S.events[i] = r.event : S.events.push(r.event); try { const nl = $('evNames').value.split(/\n+/).map(l => { const p = l.split(/[،,\t]/); return {name: (p[0] || '').replace(/\s+/g, ' ').trim(), dept: (p[1] || '').trim(), cat: $('evNamesCat').value, ev: r.event.id}; }).filter((x, i, a) => x.name && a.findIndex(y => y.name === x.name) === i); if (nl.length) { let a = 0, u = 0; for (let i = 0; i < nl.length; i += 300) { const q = await api('personsImport', {list: nl.slice(i, i + 300)}); a += q.added; u += q.updated; } toast('رُبط ' + (a + u) + ' اسم بالفعالية (جديد ' + a + ')'); await boot(); } } catch(m){ toast('حُفظت الفعالية لكن تعذّر حفظ الأسماء: ' + m.message, true); }
  try { await evUploadMedia(r.event.id); } catch(m){ toast('حُفظت الفعالية لكن تعذّر رفع الشعار: ' + m.message, true); } fillEvents(); resetEv(); renderEvents(); toast('حُفظت الفعالية'); } catch(x){ toast(x.message, true); }
}
function copy(t){ (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('نُسخ الرابط')).catch(() => { prompt('انسخ الرابط', t); }); }
async function qrPoster(url, title, sub){
  await fonts(); const c = document.createElement('canvas'); c.width = 1200; c.height = 1500; const g = c.getContext('2d'), col = cdPal(S.set).col;
  const gr = g.createLinearGradient(0,0,0,1500); gr.addColorStop(0, shade(col,.1)); gr.addColorStop(1, shade(col,-.45)); g.fillStyle = gr; g.fillRect(0,0,1200,1500);
  g.strokeStyle = 'rgba(234,199,131,.12)'; g.lineWidth = 3; for (let i = 0; i < 22; i++) { g.beginPath(); g.ellipse(600, 1580, 60 + i*34, 80 + i*44, 0, Math.PI, Math.PI*2); g.stroke(); }
  const lg = await getLogo(S.set.logo); cdLogo(g, lg, 600, 140, 84, '#D4A24C', col);
  g.direction = 'rtl'; g.textAlign = 'center'; g.fillStyle = '#EAC783'; g.font = cf('600 34px','Readex Pro'); g.fillText(S.set.org || '', 600, 270);
  g.fillStyle = '#fff'; g.font = cf('700 76px','El Messiri'); wrap(g, title, 1000).slice(0,2).forEach((l, i) => g.fillText(l, 600, 370 + i*88));
  g.fillStyle = '#FBFAF6'; g.beginPath(); g.roundRect(270, 520, 660, 660, 56); g.fill(); drawQR(g, url, 300, 550, 600, shade(col,-.4));
  g.fillStyle = '#fff'; g.font = cf('600 42px','Readex Pro'); g.fillText(sub, 600, 1270); g.fillStyle = '#EAC783'; g.font = cf('700 34px','El Messiri'); g.fillText('بصمة — منصة الحضور الذكي', 600, 1420);
  c.toBlob(b => saveBlob(b, 'QR-' + title + '.png'));
}

/* ---------------- التقارير ---------------- */
let repT = 'day', rangeData = null, statRows = [];
function repTab(t){ repT = t; qa('#repSeg button').forEach(b => b.classList.toggle('on', b.dataset.r === t)); ['day','range','stats','send','audit'].forEach(k => $('rep-' + k).hidden = k !== t);
  if (t === 'day') { if (!$('logDate').value) $('logDate').value = S.today; loadDay(); }
  if (t === 'range') { if (!$('rFrom').value) { $('rFrom').value = S.today.slice(0,8) + '01'; $('rTo').value = S.today; } fillDept($('rDept'), $('rCat').value); }
  if (t === 'stats') { if (!$('stFrom').value) { $('stFrom').value = S.set.certFrom || S.today.slice(0,8) + '01'; $('stTo').value = S.today; } fillDept($('stDept'), $('stCat').value); }
  if (t === 'send') { if (!$('sdDate').value) $('sdDate').value = S.today; if (!$('sdText').value) $('sdText').value = S.set.msg || ''; fillDept($('sdDept'), $('sdCat').value); renderSend(); }
  if (t === 'audit') loadAudit();
}
function renderReports(){ qa('#repSeg button').forEach(b => b.onclick = () => repTab(b.dataset.r)); applyNeeds(); repTab(repT); }
let dayAtt = null;
async function loadDay(){
  const d = $('logDate').value || S.today;
  if (d === S.today) dayAtt = S.att; else { $('logBody').innerHTML = '<tr><td colspan="9" class="muted">جارٍ التحميل…</td></tr>'; try { dayAtt = (await api('attDay', {date: d})).att; } catch(e){ return toast(e.message, true); } }
  fillDept($('logDept'), $('logCat').value); renderDay();
}
function dayRows(){
  const d = $('logDate').value || S.today, ev = $('logEvent').value, cat = $('logCat').value, dept = $('logDept').value, stq = $('logStatus').value, q = $('logSearch').value.trim();
  const recs = (dayAtt || []).filter(r => (r.event || '') === ev), m = {}; recs.forEach(r => m[r.pid] = r);
  let base = ev ? recs.map(r => S.byId[r.pid] || {id: r.pid, name: r.name, cat: r.cat, dept: r.dept}) : S.people.filter(p => !isVisitor(p) || m[p.id]);
  return filt(base, cat, dept, q).map(p => ({p, rec: m[p.id], st: ev ? statusOf(m[p.id], p) : dayStatus(p, m[p.id], d)})).filter(r => !stq || r.st.c === stq || (stq === 'v' && r.st.c === 'v')).sort((a,b) => a.p.name.localeCompare(b.p.name,'ar'));
}
function renderDay(){
  const rows = dayRows(), c = {}; rows.forEach(r => c[r.st.c] = (c[r.st.c] || 0) + 1);
  $('logInfo').textContent = `${rows.length} · حاضر ${(c.p||0)+(c.o||0)} · متأخر ${c.l||0} · غائب ${c.a||0}`;
  $('logBody').innerHTML = rows.slice(0, 1500).map(r => `<tr><td><span class="who-c">${av(r.p)}${esc(r.p.name)}</span></td><td>${esc(r.p.cat||'')}</td><td>${esc(r.p.dept||'')}</td><td class="num">${t12(r.rec && r.rec.in)}</td><td class="num">${t12(r.rec && r.rec.out)}</td><td><span class="tag s-${r.st.c}">${esc(r.st.t)}</span></td><td class="num">${r.st.late ? r.st.late + ' د' : ''}</td><td>${esc(r.rec && r.rec.src || '')}</td><td>${can(3) ? `<button class="icon-btn" data-pid="${esc(r.p.id)}" title="تعديل"><svg><use href="#i-edit"/></svg></button>` : ''}</td></tr>`).join('') || '<tr><td colspan="9" class="muted">لا توجد سجلات</td></tr>';
  qa('#logBody [data-pid]').forEach(b => b.onclick = () => openRec(b.dataset.pid));
}
let recCtx = null;
function openRec(pid){
  const d = $('logDate').value || S.today, ev = $('logEvent').value, rec = (dayAtt || []).find(r => r.pid === pid && (r.event || '') === ev), p = S.byId[pid] || {name: rec && rec.name};
  recCtx = {pid, date: d, event: ev, key: rec && rec.key};
  $('recSub').textContent = p.name + ' — ' + dDate(d); $('eIn').value = rec ? rec.in || '' : ''; $('eOut').value = rec ? rec.out || '' : ''; $('eMan').value = rec ? rec.manual || '' : ''; $('eNote').value = rec ? rec.note || '' : ''; $('eDel').hidden = !rec;
  openModal('mRec');
}
async function saveRec(e){
  e.preventDefault();
  try { const r = await api('attEdit', Object.assign({}, recCtx, {in: $('eIn').value, out: $('eOut').value, manual: $('eMan').value, note: $('eNote').value.trim()}));
    [dayAtt, S.att].forEach(arr => { if (!arr) return; const i = arr.findIndex(x => x.key === r.rec.key); i >= 0 ? arr[i] = r.rec : (arr === dayAtt || recCtx.date === S.today) && arr.push(r.rec); });
    closeModal('mRec'); renderDay(); toast('حُفظ السجل'); } catch(x){ toast(x.message, true); }
}
async function delRec(){
  if (!recCtx.key || !await ask('حذف السجل؟', 'لا يمكن التراجع.', [], {danger:true})) return;
  try { await api('attDelete', {key: recCtx.key}); dayAtt = dayAtt.filter(x => x.key !== recCtx.key); S.att = S.att.filter(x => x.key !== recCtx.key); closeModal('mRec'); renderDay(); } catch(x){ toast(x.message, true); }
}
function dayXlsx(){ const d = $('logDate').value || S.today; xlsx([['الاسم','الصفة','الصف/القسم','الرقم','الحضور','الانصراف','الحالة','التأخير (د)','المصدر','ملاحظة']].concat(dayRows().map(r => [r.p.name, r.p.cat, r.p.dept, r.p.emp || '', r.rec && r.rec.in || '', r.rec && r.rec.out || '', r.st.t, r.st.late || '', r.rec && r.rec.src || '', r.rec && r.rec.note || ''])), 'سجل-' + d, (S.set.org || '') + ' — سجل الحضور ' + d); }
function datesBetween(a, b){ const out = [], d = new Date(a + 'T12:00:00'), e = new Date(b + 'T12:00:00'); let n = 0; while (d <= e && n++ < 800) { out.push(ymd(d)); d.setDate(d.getDate() + 1); } return out; }
function computeStats(att, from, to, list){
  const by = {}; att.forEach(r => { if (r.event) return; (by[r.pid] = by[r.pid] || {})[r.date] = r; });
  const evAtt = {}; att.forEach(r => { if (r.event && r.in) evAtt[r.pid] = (evAtt[r.pid] || 0) + 1; });
  const days = datesBetween(from, to).filter(d => isWork(d) && d <= S.today), maxAbs = S.set.maxAbs != null && S.set.maxAbs !== '' ? +S.set.maxAbs : 5;
  return list.map(p => { const m = by[p.id] || {}, st0 = p.created && p.created > from ? p.created : from; let wd = 0, pr = 0, la = 0, ab = 0, ex = 0, lm = 0;
    days.forEach(d => { if (d < st0) return; wd++; const s = statusOf(m[d], p); if (s.c === 'p' || s.c === 'o' || s.c === 'l') { pr++; if (s.late) { la++; lm += s.late; } } else if (s.c === 'v') ex++; else if (d < S.today || (m[d] && m[d].manual)) ab++; });
    const vis = isVisitor(p), den = wd - ex - (days.includes(S.today) && !m[S.today] && S.today >= st0 ? 1 : 0), pct = den > 0 ? Math.round(pr * 100 / den) : 100;
    const ok = vis ? (evAtt[p.id] || 0) > 0 : ab <= maxAbs;
    return {p, wd, pr, la, lm, ab, ex, pct: Math.min(100, pct), ev: evAtt[p.id] || 0, ok, left: maxAbs - ab, vis}; });
}
async function runRange(){
  const a = $('rFrom').value, b = $('rTo').value; if (!a || !b) return; busy($('rGo'), true);
  try { const att = (await api('attRange', {from: a, to: b})).att; const list = filt(S.people.filter(p => !isVisitor(p)), $('rCat').value, $('rDept').value);
    rangeData = computeStats(att, a, b, list).sort((x,y) => y.ab - x.ab || x.p.name.localeCompare(y.p.name,'ar'));
    $('repOut').innerHTML = `<div class="tbl-wrap"><table><thead><tr><th>الاسم</th><th>الصف/القسم</th><th>أيام الدوام</th><th>حضور</th><th>تأخر</th><th>دقائق التأخر</th><th>غياب</th><th>عذر</th><th>نسبة الحضور</th></tr></thead><tbody>${rangeData.map(r => `<tr><td><span class="who-c">${av(r.p)}${esc(r.p.name)}</span></td><td>${esc(r.p.dept||'')}</td><td class="num">${r.wd}</td><td class="num">${r.pr}</td><td class="num">${r.la}</td><td class="num">${r.lm}</td><td class="num"><b style="color:${r.ab ? 'var(--bad)' : 'inherit'}">${r.ab}</b></td><td class="num">${r.ex}</td><td><div class="row" style="gap:8px;flex-wrap:nowrap"><div class="bar"><i style="width:${r.pct}%;background:${r.pct < 75 ? 'var(--bad)' : r.pct < 90 ? 'var(--late)' : 'var(--ok)'}"></i></div><span class="num small">${r.pct}%</span></div></td></tr>`).join('') || '<tr><td colspan="9" class="muted">لا يوجد أشخاص</td></tr>'}</tbody></table></div>`;
    $('rXlsx').disabled = $('rPrint').disabled = !rangeData.length;
  } catch(e){ toast(e.message, true); } finally { busy($('rGo'), false); }
}
const rangeRows = () => [['الاسم','الصفة','الصف/القسم','الرقم','أيام الدوام','حضور','تأخر','دقائق التأخر','غياب','عذر','نسبة الحضور %']].concat((rangeData || []).map(r => [r.p.name, r.p.cat, r.p.dept, r.p.emp || '', r.wd, r.pr, r.la, r.lm, r.ab, r.ex, r.pct]));
function rangePrint(){ const rows = rangeRows(); $('printArea').innerHTML = `<div class="rep" dir="rtl"><h2>${esc(S.set.org || '')}</h2><p>تقرير الحضور من ${esc($('rFrom').value)} إلى ${esc($('rTo').value)}</p><table border="1" cellspacing="0" cellpadding="4"><thead><tr>${rows[0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table><p style="font-size:10px">بصمة — منصة الحضور الذكي</p></div>`; doPrint(); }
async function runStats(){
  const a = $('stFrom').value, b = $('stTo').value; if (!a || !b) return; busy($('stGo'), true);
  try { const att = (await api('attRange', {from: a, to: b})).att; statRows = computeStats(att, a, b, filt(S.people, $('stCat').value, $('stDept').value)); renderStatsTable(); $('stXlsx').disabled = !statRows.length; }
  catch(e){ toast(e.message, true); } finally { busy($('stGo'), false); }
}
function renderStatsTable(){
  const f = $('stFilter').value, maxAbs = S.set.maxAbs != null ? +S.set.maxAbs : 5;
  statRows.forEach(r => r.p = S.byId[r.p.id] || r.p);
  const rows = statRows.filter(r => !f || (f === 'ok' && r.ok) || (f === 'no' && !r.ok) || (f === 'cert' && r.p.hasCert)).sort((x,y) => y.ab - x.ab || x.p.name.localeCompare(y.p.name,'ar'));
  const ok = statRows.filter(r => r.ok).length, avg = statRows.length ? Math.round(statRows.reduce((s,r) => s + r.pct, 0) / statRows.length) : 0, risk = statRows.filter(r => !r.vis && r.left >= 0 && r.left <= 1).length;
  $('stSum').innerHTML = [['مستحق للشهادة', ok, 'p'], ['غير مستحق', statRows.length - ok, 'a'], ['على حافة الحد (يوم أو أقل)', risk, 'l'], ['متوسط نسبة الحضور', avg + '%', 'o'], ['الحد المسموح للغياب (أيام)', maxAbs, 't']].map(([t,v,c]) => `<div class="stat s-${c}"><b class="num">${v}</b><small>${t}</small></div>`).join('');
  $('stInfo').textContent = rows.length + ' شخص';
  $('stBody').innerHTML = rows.slice(0, 2000).map(r => `<tr><td><span class="who-c">${av(r.p)}${esc(r.p.name)}</span></td><td>${esc(r.p.dept || '')}</td><td class="num">${r.vis ? '—' : r.wd}</td><td class="num">${r.vis ? r.ev + ' فعالية' : r.pr}</td><td class="num">${r.vis ? '' : r.la}</td><td class="num"><b style="color:${r.ab > maxAbs ? 'var(--bad)' : 'inherit'}">${r.vis ? '' : r.ab}</b></td><td class="num">${r.vis ? '' : r.ex}</td><td class="num">${r.vis ? '' : r.pct + '%'}</td><td><span class="tag s-${r.ok ? 'p' : 'a'}">${r.ok ? 'مستحق' : 'غير مستحق'}</span>${r.p.hasCert ? ' <span class="tag s-o">مرفقة</span>' : ''}</td><td>${can(3) ? `<button class="icon-btn" data-c="${esc(r.p.id)}" title="الشهادة"><svg><use href="#i-file"/></svg></button>` : ''}</td></tr>`).join('') || '<tr><td colspan="10" class="muted">اضغط «حساب الإحصائيات»</td></tr>';
  qa('#stBody [data-c]').forEach(b => b.onclick = () => certMenu(S.byId[b.dataset.c]));
}
function statsXlsx(){ xlsx([['الاسم','الصفة','الصف/القسم','الرقم','أيام الدوام','حضور','تأخر','غياب','عذر','نسبة الحضور %','فعاليات حضرها','الشهادة','الشهادة مرفقة']].concat(statRows.map(r => [r.p.name, r.p.cat, r.p.dept, r.p.emp || '', r.wd, r.pr, r.la, r.ab, r.ex, r.pct, r.ev, r.ok ? 'مستحق' : 'غير مستحق', r.p.hasCert ? 'نعم' : ''])), 'إحصائيات-الحضور-والشهادات', (S.set.org || '') + ' — الإحصائيات والشهادات ' + $('stFrom').value + ' إلى ' + $('stTo').value); }
let sendList = [];
function renderSend(){
  const d = $('sdDate').value || S.today, kind = $('sdKind').value;
  const go2 = att => { const m = {}; att.filter(r => !r.event).forEach(r => m[r.pid] = r);
    sendList = filt(S.people.filter(p => !isVisitor(p)), $('sdCat').value, $('sdDept').value).map(p => ({p, st: dayStatus(p, m[p.id], d), rec: m[p.id]})).filter(r => kind === 'all' || r.st.c === kind);
    const tpl = $('sdText').value, msg = r => tpl.replace(/\{الاسم\}/g, r.p.name).replace(/\{الحالة\}/g, r.st.t).replace(/\{التاريخ\}/g, d).replace(/\{الوقت\}/g, r.rec && r.rec.in ? t12(r.rec.in) : '—').replace(/\{المؤسسة\}/g, S.set.org || '');
    $('sdCount').textContent = sendList.length + ' شخص · لديهم بريد: ' + sendList.filter(r => r.p.email).length;
    $('sdList').innerHTML = sendList.map(r => { const ph = String(r.p.phone || '').replace(/\D/g, '').replace(/^05/, '9665'); return `<div class="item">${av(r.p)}<div class="meta"><b>${esc(r.p.name)}</b><small>${esc(r.st.t)} · ${esc(r.p.dept || '')}</small></div><div class="acts">${ph && /^\d{9,15}$/.test(ph) && !/•/.test(r.p.phone) ? `<a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(msg(r))}"><svg><use href="#i-wa"/></svg>واتساب</a>` : '<span class="muted small">لا جوال</span>'}</div></div>`; }).join('') || '<div class="empty"><p>لا أحد في هذا الاختيار</p></div>';
  };
  if (d === S.today) go2(S.att); else api('attDay', {date: d}).then(r => go2(r.att)).catch(e => toast(e.message, true));
}
async function mailAll(){
  const ids = sendList.filter(r => r.p.email).map(r => r.p.id); if (!ids.length) return toast('لا يوجد بريد لهذا الاختيار', true);
  if (!await ask('إرسال ' + ids.length + ' رسالة بريد؟', 'تُرسل من بريد المؤسسة على الخادم إلى العناوين المسجلة فقط.', [])) return;
  busy($('sdMailAll'), true); try { const r = await api('mailSend', {ids: ids.slice(0, 300), text: $('sdText').value, date: $('sdDate').value}); toast('أُرسل ' + r.sent + (r.miss ? '، بلا بريد ' + r.miss : '')); } catch(e){ toast(e.message, true); } finally { busy($('sdMailAll'), false); }
}
const AUD = {login:'تسجيل دخول', loginFail:'محاولة دخول خاطئة', logout:'خروج', denied:'محاولة مرفوضة', personAdd:'إضافة شخص', personEdit:'تعديل شخص', personDelete:'حذف شخص', import:'استيراد جدول', cardReissue:'إعادة إصدار بطاقة', scanReject:'بطاقة مرفوضة', attEdit:'تعديل سجل', attDelete:'حذف سجل', eventSave:'حفظ فعالية', eventDelete:'حذف فعالية', mail:'إرسال بريد', userSave:'حفظ حساب', userDelete:'حذف حساب', passwordChange:'تغيير كلمة المرور', settings:'تحديث الإعدادات', license:'الترخيص', setup:'تهيئة', personPin:'إصدار رمز دخول', certUpload:'إرفاق شهادة', certDelete:'حذف شهادة', certTemplate:'قالب الشهادة', memberLogin:'دخول عضو', memberFail:'محاولة دخول عضو خاطئة', publicRegister:'تسجيل جمهور'};
async function loadAudit(){
  $('auditBody').innerHTML = '<tr><td colspan="4" class="muted">جارٍ التحميل…</td></tr>';
  try { const r = await api('audit', {limit: 400}); $('auditBody').innerHTML = r.log.map(x => `<tr><td class="num">${esc(new Date(x.ts).toLocaleString('en-GB'))}</td><td>${esc(x.u)}</td><td><span class="tag ${/Fail|denied|Reject/.test(x.a) ? 's-a' : 's-t'}">${esc(AUD[x.a] || x.a)}</span></td><td>${esc(x.d)}</td></tr>`).join(''); } catch(e){ toast(e.message, true); }
}

/* ---------------- الفريق ---------------- */
let users = [], uEdit = '';
async function loadTeam(){
  const mine = rank();
  $('uRole').innerHTML = Object.entries(S.roles).filter(([k, v]) => k !== 'owner' && k !== 'member' && (v.rank < mine || S.user.r === 'owner')).sort((a,b) => b[1].rank - a[1].rank).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('');
  $('rolesDoc').innerHTML = [['مدير المؤسسة','كل شيء: الأشخاص، الفريق، الإعدادات، الشهادات، سجل العمليات'],['مشرف','الأشخاص والبطاقات، الفعاليات، تعديل السجلات، الإشعارات، الشهادات، التسجيل اليدوي'],['مسجّل البوابة','شاشة التسجيل بالبطاقة فقط'],['متابع','عرض اللوحة والتقارير دون أي تعديل']].map(([a,b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  try { users = (await api('usersList', {})).users; } catch(e){ return toast(e.message, true); }
  $('userList').innerHTML = users.map(u => `<div class="item" data-u="${esc(u.u)}"><span class="av">${esc((u.n || '?')[0])}</span><div class="meta"><b>${esc(u.n)} <span class="muted small num">@${esc(u.u)}</span></b><small>${esc(u.rl)}${u.last ? ' · آخر دخول ' + esc(String(u.last).slice(0,16)) : ''}</small></div>${!u.active ? '<span class="tag s-a">موقوف</span>' : ''}${u.locked ? '<span class="tag s-l">مقفل مؤقتًا</span>' : ''}<div class="acts">${u.r !== 'owner' && u.u !== S.user.u ? '<button class="icon-btn" data-a="edit"><svg><use href="#i-edit"/></svg></button><button class="icon-btn danger" data-a="del"><svg><use href="#i-del"/></svg></button>' : ''}</div></div>`).join('');
}
function genPass(){ const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz', N = '23456789', Y = '@#$%&*!?', all = A + N + Y, r = new Uint32Array(14); crypto.getRandomValues(r); let p = A[r[0] % A.length] + N[r[1] % N.length] + Y[r[2] % Y.length]; for (let i = 3; i < 14; i++) p += all[r[i] % all.length]; return p.split('').sort(() => .5 - Math.random()).join(''); }
async function saveUser(e){
  e.preventDefault();
  try { await api('userSave', {u: $('uUser').value.trim().toLowerCase(), n: $('uName').value.trim(), r: $('uRole').value, p: $('uPass').value || undefined, active: $('uActive').checked});
    toast('حُفظ الحساب'); resetUser(); loadTeam(); } catch(x){ toast(x.message, true); }
}
function resetUser(){ uEdit = ''; $('userForm').reset(); $('uActive').checked = true; $('uUser').readOnly = false; $('uTitle').textContent = 'حساب جديد'; $('uCancel').hidden = true; $('uPass').type = 'password'; }

/* ---------------- الإعدادات ---------------- */
let sLogo;
function renderSettings(){
  const st = S.set;
  $('sOrg').value = st.org || ''; $('sSub').value = st.sub || ''; $('sStart').value = st.start || '07:00'; $('sGrace').value = st.grace != null ? st.grace : 10; $('sEnd').value = st.end || '13:30';
  $('sColor').value = /^#[0-9a-f]{6}$/i.test(st.color || '') ? st.color : '#0F3B3A'; window.basmaFontsFill && window.basmaFontsFill(st); $('sIdle').value = String(st.idle || 30); $('sMask').value = String(+st.mask === 0 ? 0 : 1); $('sMsg').value = st.msg || '';
  sLogo = undefined; $('sLogoPrev').innerHTML = st.logo ? `<img src="${esc(st.logo)}" alt="">` : '<svg><use href="#i-finger"/></svg>';
  const wd = (st.workdays || []).map(Number); $('sDays').innerHTML = DAYS.map((d, i) => `<label class="chk"><input type="checkbox" value="${i}" ${wd.includes(i) ? 'checked' : ''}> ${d}</label>`).join('');
  const ct = st.catTimes || {}; $('sCatTimes').innerHTML = cats().map(c => `<div class="row cat-t" data-c="${esc(c)}" style="gap:6px;flex-wrap:nowrap"><b style="min-width:72px;font-size:13px">${esc(c)}</b><input class="in" type="time" data-k="start" value="${esc((ct[c]||{}).start||'')}" aria-label="البداية"><input class="in" type="number" data-k="grace" min="0" max="180" placeholder="سماح" value="${(ct[c]||{}).grace != null ? ct[c].grace : ''}" style="max-width:86px" aria-label="السماح"><input class="in" type="time" data-k="end" value="${esc((ct[c]||{}).end||'')}" aria-label="النهاية"></div>`).join('');
  $('sMaxAbs').value = st.maxAbs != null && st.maxAbs !== '' ? st.maxAbs : 5; $('sCertFrom').value = st.certFrom || ''; $('sCertTitle').value = st.certTitle || 'شهادة حضور';
  $('sPortal').checked = +st.allowPortal !== 0; $('sReg').checked = +st.allowReg !== 0; $('sCertTplTxt').textContent = +st.certTpl ? 'يوجد قالب ✓' : 'لا يوجد قالب';
  const L = orgLink(); $('orgLink').textContent = L; qrCanvas($('orgQr'), L);
  $('licPanel').hidden = S.user.r !== 'owner'; $('licDate').value = st.license || '';
  $('srvTxt').textContent = S.srv; $('verTxt').textContent = VER; updQueue();
  const sh = [['كلمات مرور مجزّأة ومملّحة','HMAC-SHA256 مكرر 1200 مرة مع ملح لكل مستخدم وفلفل سري'],['قفل الحساب تلقائيًا','بعد 5 محاولات خاطئة مع مضاعفة مدة القفل'],['جلسات مؤقتة','تنتهي بعد ' + (st.idle || 30) + ' دقيقة خمول و12 ساعة كحد أقصى، ولا تُحفظ بعد إغلاق المتصفح'],['منع إعادة الطلبات','رقم فريد لكل طلب وطابع زمني ±5 دقائق'],['حدّ للطلبات','منع الإغراق لكل جلسة ومستخدم وللخادم كله'],['صلاحيات حسب الدور','يتحقق الخادم من الدور في كل عملية، لا الواجهة فقط'],['بطاقات موقّعة رقميًا','توقيع سري لا يغادر الخادم، والبطاقة الملغاة تُرفض فورًا'],['تنقية المدخلات','تحديد الأطوال ومنع حقن الصيغ في الجداول وفي ملفات Excel'],['سياسة أمان المحتوى','لا يُحمَّل أي سكربت من خارج المنصة'],['سجل عمليات','كل دخول ورفض وتعديل وحذف مسجّل على الخادم'],['الخصوصية','إخفاء رقم الهوية جزئيًا، والمتابع لا يرى الجوال كاملًا'],['حماية الجمهور','حدّ تسجيل لكل رقم، وفخ للروبوتات، وسعة لكل فعالية']];
  $('shields').innerHTML = sh.map(([a,b]) => `<div class="shield"><svg><use href="#i-shield"/></svg><div><b>${a}</b><small>${b}</small></div></div>`).join('');
  $('secScore').textContent = sh.length + ' طبقة حماية فعّالة';
}
async function saveSettings(e){
  e.preventDefault();
  const catTimes = {}; qa('#sCatTimes .cat-t').forEach(r => { const o = {}; qa('input', r).forEach(i => { if (i.value !== '') o[i.dataset.k] = i.dataset.k === 'grace' ? +i.value : i.value; }); if (Object.keys(o).length) catTimes[r.dataset.c] = o; });
  const d = {org: $('sOrg').value.trim(), sub: $('sSub').value.trim(), start: $('sStart').value, grace: +$('sGrace').value, end: $('sEnd').value, workdays: qa('#sDays input:checked').map(i => +i.value), color: $('sColor').value, idle: +$('sIdle').value, mask: $('sMask').value === '1', msg: $('sMsg').value, catTimes,
    maxAbs: +$('sMaxAbs').value, certFrom: $('sCertFrom').value, certTitle: $('sCertTitle').value.trim(), allowPortal: $('sPortal').checked, allowReg: $('sReg').checked};
  Object.assign(d, window.basmaFontsRead ? window.basmaFontsRead() : {});
  if (sLogo !== undefined) d.logo = sLogo; else d.logo = (S.set.logo === window.BASMA_ORGLOGO ? '' : S.set.logo) || '';
  try { const r = await api('settingsSave', d); S.set = r.settings; brand(); renderSettings(); toast('حُفظت الإعدادات'); } catch(x){ toast(x.message, true); }
}

/* ---------------- نوافذ ---------------- */
function openModal(id){ $(id).classList.add('on'); }
function closeModal(id){ $(id).classList.remove('on'); }
function ask(title, sub, fields, o){
  o = o || {};
  return new Promise(res => {
    $('askTitle').textContent = title; $('askSub').textContent = sub || '';
    let html = (o.info || '') + fields.map(f => `<label class="f">${esc(f.l)}<input class="in" name="${f.n}" type="${f.t || 'text'}" ${f.req ? 'required' : ''} dir="${f.dir || 'auto'}" autocomplete="${f.ac || 'off'}" ${f.min ? 'minlength="' + f.min + '"' : ''}></label>`).join('');
    if (o.choices) html += `<div class="stack">${o.choices.map(c => `<button type="button" class="btn" data-v="${esc(c.v)}">${esc(c.t)}</button>`).join('')}</div>`;
    if (o.list) html += `<div class="stack">${o.list.map(p => `<button type="button" class="btn" data-g="${p.k}"><svg><use href="#${p.i}"/></svg>${p.t}</button>`).join('')}</div>`;
    $('askFields').innerHTML = html; $('askOk').textContent = o.okText || 'تأكيد'; $('askOk').className = 'btn ' + (o.danger ? 'danger' : 'primary');
    $('askOk').hidden = !!(o.choices || o.list); $('askNo').textContent = o.choices || o.list ? 'إغلاق' : 'إلغاء'; $('askNo').hidden = !!o.okText && !fields.length;
    const done = v => { closeModal('mAsk'); $('askForm').onsubmit = null; res(v); };
    $('askForm').onsubmit = e => { e.preventDefault(); const v = {}; qa('input', $('askFields')).forEach(i => v[i.name] = i.value); done(fields.length ? v : true); };
    $('askNo').onclick = () => done(false);
    qa('[data-v]', $('askFields')).forEach(b => b.onclick = () => done(b.dataset.v));
    qa('[data-g]', $('askFields')).forEach(b => b.onclick = () => { done(false); go(b.dataset.g); });
    openModal('mAsk'); if (o.after) o.after(); const f = $('askFields').querySelector('input'); if (f) f.focus();
  });
}

/* ---------------- الربط ---------------- */
function wire(){
  $('themeBtn').onclick = () => { const r = document.documentElement, dark = r.dataset.theme === 'dark' || (!r.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches); r.dataset.theme = dark ? 'light' : 'dark'; ls.set('basma_theme', r.dataset.theme); };
  $('whoBtn').onclick = e => { e.stopPropagation(); $('userMenu').hidden = !$('userMenu').hidden; };
  document.addEventListener('click', e => { if (!$('userMenu').hidden && !$('userMenu').contains(e.target)) $('userMenu').hidden = true; });
  $('umLogout').onclick = logout;
  $('umPass').onclick = async () => { $('userMenu').hidden = true; const v = await ask('تغيير كلمة المرور', '8 أحرف على الأقل، فيها حرف ورقم.', [{l:'كلمة المرور الحالية', n:'old', t:'password', req:1, dir:'ltr', ac:'current-password'}, {l:'الجديدة', n:'nw', t:'password', req:1, dir:'ltr', min:8, ac:'new-password'}, {l:'تأكيد الجديدة', n:'nw2', t:'password', req:1, dir:'ltr', ac:'new-password'}]); if (!v) return; if (v.nw !== v.nw2) return toast('التأكيد لا يطابق', true); try { await api('passwordChange', {old: v.old, nw: v.nw}); endSession('تم تغيير كلمة المرور. سجّل الدخول من جديد.'); } catch(e){ toast(e.message, true); } };
  qa('[data-close]').forEach(b => b.onclick = () => closeModal(b.closest('.modal').id));
  qa('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m && m.id !== 'mAsk') closeModal(m.id); }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') qa('.modal.on').forEach(m => m.id !== 'mAsk' ? closeModal(m.id) : $('askNo').click()); });
  $('ticket').onclick = () => $('ticket').classList.remove('on');
  // home
  $('boardCat').onchange = () => { fillDept($('boardDept'), $('boardCat').value); renderBoard(); }; $('boardDept').onchange = renderBoard; $('boardSearch').oninput = debounce(renderBoard, 150);
  // scan
  $('camStart').onclick = startCam; $('camStop').onclick = stopCam; $('camSel').onchange = () => { stopCam(); startCam(); };
  $('soundBtn').textContent = 'الصوت: ' + (S.sound ? 'يعمل' : 'مغلق'); $('soundBtn').onclick = () => { S.sound = !S.sound; ls.set('basma_sound', S.sound ? '1' : '0'); $('soundBtn').textContent = 'الصوت: ' + (S.sound ? 'يعمل' : 'مغلق'); };
  $('manualForm').onsubmit = e => { e.preventDefault(); const v = $('manualCode').value.trim(); $('manualCode').value = ''; if (v) onCode(v, !/^B1\./.test(v)); };
  document.addEventListener('keydown', e => { if (S.view !== 'scan' || $('app').hidden) return; const t = e.target; if (t && /INPUT|SELECT|TEXTAREA/.test(t.tagName)) return; const now = Date.now();
    if (e.key === 'Enter') { if (kbuf.length > 5) onCode(kbuf); kbuf = ''; return; } if (e.key.length === 1) { kbuf = now - kat > 80 ? e.key : kbuf + e.key; kat = now; } });
  // people
  $('peopleSearch').oninput = debounce(() => { peopleLimit = 120; renderPeople(); }, 150); $('peopleCat').onchange = renderPeople; if ($('showHid')) $('showHid').onchange = () => { S.showHidden = $('showHid').checked; renderPeople(); };
  $('bulkCat').onchange = () => fillDept($('bulkDept'), $('bulkCat').value);
  $('peopleList').onclick = e => { const b = e.target.closest('[data-a]'); if (b) personAct(b.closest('[data-id]').dataset.id, b.dataset.a); };
  $('personForm').onsubmit = savePerson; $('formNew').onclick = () => editPerson(null); $('fCancel').onclick = () => editPerson(null);
  $('fPhoto').onchange = e => onPhoto(e.target.files[0]); $('fPhotoCam').onchange = e => onPhoto(e.target.files[0]); $('fPhotoClear').onclick = () => { fPhoto = ''; setPhotoPrev(''); };
  $('importInput').onchange = e => importFile(e.target.files[0]);
  const dz = $('dropZone'); ['dragenter','dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('over'); })); ['dragleave','drop'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.remove('over'); })); dz.addEventListener('drop', e => importFile(e.dataTransfer.files[0]));
  $('tplBtn').onclick = () => xlsx([['الاسم','الصفة','الصف أو القسم','رقم الطالب أو الموظف','رقم الهوية','الجوال','البريد','ملاحظات'], ['محمد أحمد علي','طالب','ثالث ابتدائي / أ','1001','','0500000000','',''], ['سارة خالد','معلمة','العلوم','T-21','','','',''], ['فهد ناصر','متدرب','دورة القيادة','C-305','','','','']], 'نموذج-بصمة');
  $('zipBtn').onclick = () => bulkCards('zip'); $('printBtn').onclick = () => bulkCards('print');
  if ($('cardOri')) $('cardOri').onclick = () => { S.portrait = !S.portrait; openCard(cardP, cardCode); };
  $('cardPng').onclick = () => $('cardCanvas').toBlob(b => saveBlob(b, 'بطاقة-' + (cardP && cardP.name) + '.png'));
  $('cardPrint').onclick = () => { $('printArea').innerHTML = `<div class="sheetp"><img src="${$('cardCanvas').toDataURL('image/png')}"></div>`; doPrint(); };
  $('cardRevoke').onclick = async () => { if (!cardP || !await ask('إبطال البطاقة الحالية؟', 'لن تُقبل البطاقة القديمة بعد الآن، وتصدر بطاقة جديدة.', [], {danger:true})) return; try { const r = await api('cardReissue', {id: cardP.id}); cardCode = r.code; await drawCard($('cardCanvas'), cardP, cardCode); toast('صدرت بطاقة جديدة وأُبطلت القديمة'); } catch(e){ toast(e.message, true); } };
  // events
  $('eventForm').onsubmit = saveEvent; $('evCancel').onclick = resetEv;
  $('eventList').onclick = e => { const b = e.target.closest('[data-a]'); if (b) evAct(b.closest('[data-id]').dataset.id, b.dataset.a); };
  // reports
  ['logDate','logEvent'].forEach(id => $(id).onchange = loadDay); $('logCat').onchange = () => { fillDept($('logDept'), $('logCat').value); renderDay(); }; ['logDept','logStatus'].forEach(id => $(id).onchange = renderDay); $('logSearch').oninput = debounce(renderDay, 150);
  $('dayXlsx').onclick = dayXlsx; $('recForm').onsubmit = saveRec; $('eDel').onclick = delRec;
  $('rCat').onchange = () => fillDept($('rDept'), $('rCat').value); $('rGo').onclick = runRange; $('rXlsx').onclick = () => xlsx(rangeRows(), 'تقرير-' + $('rFrom').value + '-' + $('rTo').value, (S.set.org || '') + ' — تقرير الحضور ' + $('rFrom').value + ' إلى ' + $('rTo').value); $('rPrint').onclick = rangePrint;
  $('stCat').onchange = () => fillDept($('stDept'), $('stCat').value); $('stGo').onclick = runStats; $('stFilter').onchange = renderStatsTable; $('stXlsx').onclick = statsXlsx;
  ['sdKind','sdDate','sdDept'].forEach(id => $(id).onchange = renderSend); $('sdCat').onchange = () => { fillDept($('sdDept'), $('sdCat').value); renderSend(); }; $('sdText').oninput = debounce(renderSend, 300); $('sdMailAll').onclick = mailAll;
  // team
  $('userForm').onsubmit = saveUser; $('uCancel').onclick = resetUser; $('uGen').onclick = () => { $('uPass').type = 'text'; $('uPass').value = genPass(); $('uPass').select(); };
  $('userList').onclick = async e => { const b = e.target.closest('[data-a]'); if (!b) return; const u = users.find(x => x.u === b.closest('[data-u]').dataset.u); if (!u) return;
    if (b.dataset.a === 'edit') { uEdit = u.u; $('uTitle').textContent = 'تعديل: ' + u.n; $('uName').value = u.n; $('uUser').value = u.u; $('uUser').readOnly = true; $('uRole').value = u.r; $('uActive').checked = u.active; $('uPass').value = ''; $('uCancel').hidden = false; }
    else if (await ask('حذف حساب ' + u.n + '؟', 'تنتهي جلساته فورًا.', [], {danger:true})) { try { await api('userDelete', {u: u.u}); loadTeam(); } catch(x){ toast(x.message, true); } } };
  // settings
  $('setForm').onsubmit = saveSettings; $('certForm').onsubmit = saveSettings;
  $('sLogo').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { sLogo = await shrinkImg(f, 320, 150000, 'image/png'); $('sLogoPrev').innerHTML = `<img src="${sLogo}" alt="">`; } catch(x){ toast(x.message, true); } };
  $('sLogoReset').onclick = () => { sLogo = ''; $('sLogoPrev').innerHTML = '<svg><use href="#i-finger"/></svg>'; };
  $('sCertTpl').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const du = await shrinkImg(f, 2400, 3900000, f.type === 'image/png' ? 'image/png' : 'image/jpeg'); await api('certTplSave', {mime: du.slice(5, du.indexOf(';')), data: du.split(',')[1]}); S.set.certTpl = 1; $('sCertTplTxt').textContent = 'يوجد قالب ✓'; toast('حُفظ قالب الشهادة'); } catch(x){ toast(x.message, true); } e.target.value = ''; };
  $('sCertTplDel').onclick = async () => { try { await api('certTplSave', {data: ''}); S.set.certTpl = 0; $('sCertTplTxt').textContent = 'لا يوجد قالب'; } catch(x){ toast(x.message, true); } };
  $('orgCopy').onclick = () => copy(orgLink()); $('orgQrSave').onclick = () => qrPoster(orgLink(), S.set.org || 'بصمة', 'امسح للدخول: الكادر · الطلاب · الجمهور');
  $('licSave').onclick = () => api('licenseSet', {license: $('licDate').value}).then(() => { S.set.license = $('licDate').value; toast('حُفظ الترخيص'); }).catch(e => toast(e.message, true));
  $('licClear').onclick = () => api('licenseSet', {license: ''}).then(() => { $('licDate').value = ''; toast('بلا انتهاء'); }).catch(e => toast(e.message, true));
  $('flushBtn').onclick = flushQueue;
  $('forgetBtn').onclick = async () => { if (!await ask('فصل هذا الجهاز؟', 'يُحذف رابط الخادم والتسجيلات المعلّقة من هذا الجهاز ويُسجَّل الخروج.', [], {danger:true})) return; ls.set('basma_srv', null); ls.set('basma_q', null); ls.set('basma_org', null); await logout(); location.replace(location.pathname); };
  // نشاط وخمول
  let lastAct = Date.now(); ['pointerdown','keydown','touchstart'].forEach(t => document.addEventListener(t, () => lastAct = Date.now(), {passive:true}));
  setInterval(() => {
    if (!S.tok) return; tick();
    const idle = (+S.set.idle || 30) * 60000, kiosk = S.view === 'scan' && (stream || document.activeElement === $('manualCode'));
    if (S.user && S.user.r !== 'member' && !kiosk && Date.now() - lastAct > idle) endSession('قُفلت الجلسة لعدم النشاط.');
  }, 20000);
  setInterval(() => { if (S.tok && S.user && S.user.r !== 'member' && document.visibilityState === 'visible' && (S.view === 'home' || S.view === 'scan')) { refreshDay(); if (S.view === 'scan') api('me', {}).catch(() => {}); } }, 60000);
  window.addEventListener('online', () => { setNet(true); flushQueue(); }); window.addEventListener('offline', () => setNet(false));
}

/* ---------------- الإقلاع ---------------- */
async function init(){
  const th = ls.get('basma_theme'); if (th) document.documentElement.dataset.theme = th;
  wire(); gateInit();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
  const t = ss.get('basma_t'), u = ss.get('basma_u');
  if (t && u && S.srv) { S.tok = t; try { S.user = JSON.parse(u); } catch(e){} if (S.user) { try { if (S.user.r === 'member') await startPortal(); else { await Promise.all([api('me', {}), startApp()]); } } catch(e){ endSession(''); } } }
}
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();

/* ===== طباعة البطاقات المتقدمة: أحجام، عدة بطاقات على A4، تعديل قبل الطباعة، PDF/صورة ===== */
(function(){
  if (window.__basmaPrinter) return; window.__basmaPrinter = 1;
  const $$ = id => document.getElementById(id);
  const SIZES = [
    ['85.6x54', 'بطاقة بنكية 85.6×54 مم'],
    ['100x63', 'متوسطة 100×63 مم'],
    ['105x66', 'كبيرة 105×66 مم'],
    ['126x79', 'شارة مؤتمر 126×79 مم'],
    ['custom', 'عرض مخصص (مم)']
  ];
  const A4 = [210, 297], DPI = 300, MM = DPI / 25.4;
  let st = {list: [], codes: {}, single: null, pages: [], busy: false};

  function css(){
    if ($$('prCss')) return; const s = document.createElement('style'); s.id = 'prCss';
    s.textContent = '#mPrint .sheet{max-width:760px}#mPrint .pgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:10px 0}#mPrint label.f{display:flex;flex-direction:column;gap:4px;font-size:13px;color:#56686a}#mPrint .pvw{background:#e9efee;border-radius:16px;padding:12px;text-align:center;margin-top:12px}#mPrint .pvw canvas{max-width:100%;max-height:360px;box-shadow:0 6px 24px rgba(0,0,0,.18);background:#fff;border-radius:4px}#mPrint h4{margin:14px 0 4px;font-size:14px}#mPrint .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}'
      + '@media print{body.printing2>*:not(#printArea){display:none!important}body.printing2 #printArea{display:block!important}body.printing2 #printArea img{display:block;width:210mm;height:297mm;page-break-after:always;margin:0;border:0;border-radius:0}@page{size:A4;margin:0}}';
    document.head.appendChild(s);
  }
  function ui(){
    if ($$('mPrint')) return; css();
    const d = document.createElement('div'); d.className = 'modal'; d.id = 'mPrint';
    d.innerHTML = '<div class="sheet"><h3 style="margin:0 0 4px">طباعة البطاقات</h3><div class="small" id="prInfo"></div>'
      + '<h4>الحجم والتخطيط على A4</h4><div class="pgrid">'
      + '<label class="f">حجم البطاقة<select class="in slim" id="prSize">' + SIZES.map(s => '<option value="' + s[0] + '">' + s[1] + '</option>').join('') + '</select></label>'
      + '<label class="f">اتجاه البطاقة<select class="in slim" id="prOri"><option value="l">أفقي</option><option value="p">رأسي</option></select></label>'
      + '<label class="f" id="prCwBox" style="display:none">العرض (مم)<input class="in slim" id="prCw" type="number" min="40" max="190" value="90"></label>'
      + '<label class="f">الهامش (مم)<input class="in slim" id="prMar" type="number" min="0" max="30" value="10"></label>'
      + '<label class="f">المسافة بين البطاقات (مم)<input class="in slim" id="prGap" type="number" min="0" max="20" value="4"></label>'
      + '<label class="f" id="prCopBox">عدد النسخ<input class="in slim" id="prCop" type="number" min="1" max="60" value="1"></label>'
      + '<label class="f">خطوط القص<select class="in slim" id="prCut"><option value="1">إظهار</option><option value="0">بدون</option></select></label></div>'
      + '<h4>تعديل قبل الطباعة</h4><div class="pgrid">'
      + '<label class="f">اسم المؤسسة<input class="in slim" id="prOrg"></label>'
      + '<label class="f">السطر الفرعي<input class="in slim" id="prSub"></label>'
      + '<label class="f">اللون الأساسي<input class="in slim" id="prCol" type="color"></label>'
      + '<label class="f">لون التمييز<input class="in slim" id="prAcc" type="color"></label>'
      + '<label class="f pone">الاسم<input class="in slim" id="prNm"></label>'
      + '<label class="f pone">الصفة<input class="in slim" id="prCat"></label>'
      + '<label class="f pone">الجهة/القسم<input class="in slim" id="prDept"></label>'
      + '<label class="f pone">الرقم<input class="in slim" id="prEmp"></label></div>'
      + '<div class="pvw"><canvas id="prPrev"></canvas><div class="small" id="prPages" style="margin-top:8px"></div></div>'
      + '<div class="row" style="margin-top:14px"><button class="btn primary" id="prPrint">طباعة</button><button class="btn gold" id="prPdf">حفظ PDF</button><button class="btn" id="prImg">حفظ صورة</button><button class="btn" id="prRefresh">تحديث المعاينة</button><span class="spacer"></span><button class="btn" id="prClose">إغلاق</button></div></div>';
    document.body.appendChild(d);
    $$('prClose').onclick = () => d.classList.remove('on');
    $$('prSize').onchange = () => { $$('prCwBox').style.display = $$('prSize').value === 'custom' ? '' : 'none'; refresh(); };
    ['prOri','prCw','prMar','prGap','prCop','prCut','prOrg','prSub','prCol','prAcc','prNm','prCat','prDept','prEmp'].forEach(i => $$(i).addEventListener('change', refresh));
    $$('prRefresh').onclick = refresh;
    $$('prPrint').onclick = () => out('print'); $$('prPdf').onclick = () => out('pdf'); $$('prImg').onclick = () => out('img');
  }
  function cfg(){
    let w; const v = $$('prSize').value;
    if (v === 'custom') w = Math.max(40, Math.min(190, +$$('prCw').value || 90)); else w = +v.split('x')[0];
    let h = Math.round(w * 638 / 1012 * 10) / 10; const por = !!($$('prOri') && $$('prOri').value === 'p'); if (por) { const t = w; w = h; h = t; } const m = Math.max(0, +$$('prMar').value || 0), gap = Math.max(0, +$$('prGap').value || 0);
    const cols = Math.floor((A4[0] - 2*m + gap) / (w + gap)), rows = Math.floor((A4[1] - 2*m + gap) / (h + gap));
    return {por, w, h, m, gap, cols, rows, per: Math.max(0, cols * rows), cut: $$('prCut').value === '1', cop: Math.max(1, +$$('prCop').value || 1)};
  }
  function setOf(){ return Object.assign({}, S.set, {org: $$('prOrg').value || S.set.org, sub: $$('prSub').value || S.set.sub, color: $$('prCol').value, accent: $$('prAcc').value}); }
  function itemList(){
    if (st.single) { const p = Object.assign({}, st.single, {name: $$('prNm').value, cat: $$('prCat').value, dept: $$('prDept').value, emp: $$('prEmp').value}); const n = cfg().cop; return Array.from({length: n}, () => ({p, code: st.codes[st.single.id]})); }
    return st.list.filter(p => st.codes[p.id]).map(p => ({p, code: st.codes[p.id]}));
  }
  async function buildPages(scale){
    const c = cfg(); if (c.per < 1) throw new Error('الحجم أكبر من الصفحة، قلل العرض أو الهامش');
    const items = itemList(), set = setOf(), pages = [], k = scale || 1;
    const base = document.createElement('canvas'); base.width = c.por ? 638 : 1012; base.height = c.por ? 1012 : 638;
    const pw = Math.round(A4[0] * MM * k), ph = Math.round(A4[1] * MM * k);
    const gw = c.cols * c.w + (c.cols - 1) * c.gap, gx = (A4[0] - gw) / 2;
    for (let i = 0; i < items.length; i += c.per) {
      const pg = document.createElement('canvas'); pg.width = pw; pg.height = ph; const g = pg.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, pw, ph); g.imageSmoothingQuality = 'high';
      for (let j = 0; j < c.per && i + j < items.length; j++) {
        const it = items[i + j], col = j % c.cols, row = Math.floor(j / c.cols); await new Promise(r => setTimeout(r, 0));
        await drawCard(base, it.p, it.code, Object.assign({}, set, await window.__bs.evSetFor(it.p)));
        const x = (gx + col * (c.w + c.gap)) * MM * k, y = (c.m + row * (c.h + c.gap)) * MM * k, w = c.w * MM * k, h = c.h * MM * k;
        g.drawImage(base, x, y, w, h);
        if (c.cut) { g.strokeStyle = '#9aa'; g.lineWidth = Math.max(1, .25 * MM * k / 3); g.setLineDash([6 * k, 6 * k]); g.strokeRect(x - 1, y - 1, w + 2, h + 2); g.setLineDash([]); }
      }
      pages.push(pg);
    }
    return pages;
  }
  async function refresh(){
    if (st.busy) { st.again = 1; return; } st.busy = true; st.again = 0;
    try {
      const c = cfg(); const n = itemList().length;
      $$('prInfo').textContent = n + ' بطاقة · الحجم ' + c.w + '×' + c.h + ' مم · ' + (c.per ? c.per + ' في الصفحة (' + c.cols + '×' + c.rows + ')' : 'الحجم لا يناسب A4');
      if (!n) { $$('prPages').textContent = 'لا توجد بطاقات'; return; }
      const small = await buildPages(.28); const v = $$('prPrev'); v.width = small[0].width; v.height = small[0].height; v.getContext('2d').drawImage(small[0], 0, 0);
      $$('prPages').textContent = 'معاينة الصفحة 1 من ' + small.length + (small.length > 1 ? ' (كل الصفحات تُطبع)' : '');
    } catch(e){ $$('prPages').textContent = e.message; } finally { st.busy = false; if (st.again) { st.again = 0; setTimeout(refresh, 50); } }
  }
  const b64 = u => { const s = atob(u.split(',')[1]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
  function makePdf(jpgs, pw, ph){
    const enc = new TextEncoder(), parts = [], off = []; let len = 0;
    const add = d => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; };
    const obj = (n, d) => { off[n] = len; add(n + ' 0 obj\n'); add(d); add('\nendobj\n'); };
    add('%PDF-1.4\n'); const N = jpgs.length, W = 595.28, H = 841.89;
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [' + jpgs.map((_, i) => (3 + i * 3) + ' 0 R').join(' ') + '] /Count ' + N + ' >>');
    jpgs.forEach((j, i) => {
      const pn = 3 + i * 3, cn = pn + 1, im = pn + 2;
      obj(pn, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + im + ' 0 R >> >> /Contents ' + cn + ' 0 R >>');
      const cs = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q'; obj(cn, '<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream');
      off[im] = len; add(im + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + pw + ' /Height ' + ph + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + j.length + ' >>\nstream\n'); add(j); add('\nendstream\nendobj\n');
    });
    const total = 3 + N * 3, xo = len; add('xref\n0 ' + total + '\n0000000000 65535 f \n');
    for (let i = 1; i < total; i++) add(String(off[i]).padStart(10, '0') + ' 00000 n \n');
    add('trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xo + '\n%%EOF');
    return new Blob(parts, {type: 'application/pdf'});
  }
  async function out(kind){
    if (st.busy) return toast('انتظر انتهاء التجهيز'); st.busy = true; const btn = $$(kind === 'print' ? 'prPrint' : kind === 'pdf' ? 'prPdf' : 'prImg'); busy(btn, true);
    try {
      const pages = await buildPages(1); if (!pages.length) throw new Error('لا توجد بطاقات');
      const nm = 'بطاقات-' + (st.single ? st.single.name : ($$('bulkDept') && $$('bulkDept').value) || 'الكل');
      if (kind === 'pdf') { const j = pages.map(p => b64(p.toDataURL('image/jpeg', .93))); saveBlob(makePdf(j, pages[0].width, pages[0].height), nm + '.pdf'); }
      else if (kind === 'img') {
        if (pages.length === 1) saveBlob(await new Promise(r => pages[0].toBlob(r, 'image/png')), nm + '.png');
        else { const z = new JSZip(); for (let i = 0; i < pages.length; i++) z.file('صفحة-' + (i + 1) + '.png', await new Promise(r => pages[i].toBlob(r, 'image/png'))); saveBlob(await z.generateAsync({type: 'blob'}), nm + '.zip'); }
      } else {
        $$('printArea').innerHTML = pages.map(p => '<img src="' + p.toDataURL('image/jpeg', .92) + '">').join('');
        document.body.classList.add('printing2'); setTimeout(() => { window.print(); setTimeout(() => { document.body.classList.remove('printing2'); $$('printArea').innerHTML = ''; }, 800); }, 300);
      }
    } catch(e){ toast(e.message, true); } finally { st.busy = false; busy(btn, false); }
  }
  function fill(){ const s = S.set || {}; $$('prOrg').value = s.org || ''; $$('prSub').value = s.sub || ''; $$('prCol').value = /^#[0-9a-f]{6}$/i.test(s.color || '') ? s.color : '#0F3B3A'; $$('prAcc').value = /^#[0-9a-f]{6}$/i.test(s.accent || '') ? s.accent : '#C9A227'; }
  window.openPrinter = async function(opts){
    ui(); opts = opts || {}; fill(); st.single = null; st.list = []; st.codes = {};
    document.querySelectorAll('#mPrint .pone').forEach(e => e.style.display = opts.person ? '' : 'none'); $$('prCopBox').style.display = opts.person ? '' : 'none';
    try {
      if (opts.person) {
        const p = opts.person; st.single = p; const cd = opts.code || (await api('cardCodes', {ids: [p.id]})).codes[p.id]; st.codes[p.id] = cd;
        $$('prNm').value = p.name || ''; $$('prCat').value = p.cat || ''; $$('prDept').value = p.dept || ''; $$('prEmp').value = p.emp || '';
      } else {
        const list = filt(S.people, $$('bulkCat').value, $$('bulkDept').value).sort((a, b) => (a.dept || '').localeCompare(b.dept || '', 'ar') || a.name.localeCompare(b.name, 'ar'));
        if (!list.length) return toast('لا يوجد أشخاص في هذا الاختيار', true);
        st.list = list; for (let i = 0; i < list.length; i += 400) Object.assign(st.codes, (await api('cardCodes', {ids: list.slice(i, i + 400).map(p => p.id)})).codes);
      }
    } catch(e){ return toast(e.message, true); }
    $$('mPrint').classList.add('on'); refresh();
  };
  function hook(){
    const pb = $$('printBtn'); if (pb && !pb.dataset.pr) { pb.dataset.pr = 1; const nb = pb.cloneNode(true); nb.id = 'printBtn'; nb.dataset.pr = 1; nb.lastChild.textContent = 'طباعة متقدمة'; pb.parentNode.replaceChild(nb, pb); nb.addEventListener('click', e => { e.stopImmediatePropagation(); openPrinter(); }); }
    const cp = $$('cardPrint'); if (cp && !cp.dataset.pr) { cp.dataset.pr = 1; const nb = cp.cloneNode(true); nb.id = 'cardPrint'; nb.dataset.pr = 1; cp.parentNode.replaceChild(nb, cp); nb.addEventListener('click', e => { e.stopImmediatePropagation(); $$('mCard').classList.remove('on'); openPrinter({person: cardP, code: cardCode}); }); }
  }
  hook(); setInterval(hook, 1500);
})();

})();

;
/* بصمة v2 — الشريط العلوي، التكبير، شاشة الترحيب */
(function(){
  var LS = { g:function(k){try{return localStorage.getItem(k)}catch(e){return null}}, s:function(k,v){try{localStorage.setItem(k,v)}catch(e){}} };
  var LOGO = window.BASMA_LOGO || '';
  /* تكبير/تصغير */
  var z = parseInt(LS.g('basma_zoom') || '100', 10); if (!(z >= 20 && z <= 200)) z = 100;
  function applyZoom(){ document.documentElement.style.zoom = z / 100; var v = document.getElementById('zv'); if (v) v.textContent = z + '%'; LS.s('basma_zoom', String(z)); }
  /* شريط الأعلى */
  var bar = document.createElement('div'); bar.id = 'cdbar';
  bar.innerHTML = '<div class="cb-r"><div class="cb-brand"><svg class="cb-mk" viewBox="0 0 40 40" width="30" height="30"><rect width="40" height="40" rx="11" fill="#1F5C66"/><g fill="none" stroke="#9FE0D4" stroke-width="1.7" stroke-linecap="round"><path d="M12 25c0-6 3.6-10 8-10s8 4 8 10"/><path d="M15.5 27c0-4.3 2-7 4.5-7s4.5 2.700 4.500 7"/><path d="M19.500 29.500c0-2.500.2-4 .5-4s.5 1.500.5 4"/><path d="M9 21c1-6 5.500-10 11-10s10 4 11 10"/></g></svg><span class="cb-wm">بصمة</span></div></div>' +
    '<div class="cb-l"><button type="button" id="cbAdmin" class="ib" title="لوحة الإدارة" aria-label="لوحة الإدارة"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><circle cx="12" cy="10" r="2.2"/><path d="M8.5 16c.8-1.6 2-2.3 3.5-2.3s2.7.7 3.5 2.3"/></svg></button><button type="button" id="cbSrv" class="ib" title="الخادم" aria-label="الخادم"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/></svg></button>' +
    '<span class="zwrap" id="zWrap"><button type="button" class="ib" id="cbZoom" title="التكبير والتصغير" aria-label="التكبير والتصغير"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M20 20l-4.800-4.800M10.500 8v5M8 10.500h5"/></svg></button><span class="zpan"><button type="button" id="zOut" aria-label="تصغير">−</button><span class="zv" id="zv">100%</span><button type="button" id="zIn" aria-label="تكبير">+</button></span></span></div>';
  document.body.insertBefore(bar, document.body.firstChild);
  document.getElementById('zOut').onclick = function(){ z = Math.max(20, z - 10); applyZoom(); };
  document.getElementById('zIn').onclick = function(){ z = Math.min(200, z + 10); applyZoom(); };
  document.getElementById('zv').onclick = function(){ z = 100; applyZoom(); };
  applyZoom();
  document.getElementById('cbZoom').onclick = function(){ document.getElementById('zWrap').classList.toggle('open'); };
  document.getElementById('cbAdmin').onclick = function(){
    var w = document.getElementById('welcome'); if (w) w.remove();
    var app = document.getElementById('app'), gate = document.getElementById('gate');
    if (app && !app.hidden) { var b = document.querySelector('#nav [data-go="settings"]') || document.querySelector('#nav [data-go="home"]'); if (b) b.click(); window.scrollTo(0, 0); return; }
    if (gate && !gate.hidden) { var t = document.querySelector('#gTabs [data-g="staff"]'); if (t) t.click(); var u = document.getElementById('lgUser'); if (u) { u.scrollIntoView({block:'center'}); u.focus(); } }
  };
  document.getElementById('cbSrv').onclick = function(){
    var app = document.getElementById('app'), gate = document.getElementById('gate');
    if (app && !app.hidden) { var b = document.querySelector('#nav [data-go="settings"]'); if (b) b.click(); window.scrollTo(0,0); return; }
    var a = Array.prototype.slice.call(document.querySelectorAll('a,button')).filter(function(x){return /خادم/.test(x.textContent||'')&&x.id!=='cbSrv'})[0]; if (a) a.click();
  };
  /* شاشة الترحيب */
  var qs = (window.BASMA_CONFIG && window.BASMA_CONFIG.qs) || location.search || '';
  var hasSession = !!(LS.g('basma_t') && LS.g('basma_u'));
  var deep = /[?&]ev=/.test(qs) || /#(ev-|join|member)/.test(location.hash);
  if (!hasSession && !deep) {
    var w = document.createElement('div'); w.id = 'welcome';
    var paths = '', seed = 5, rnd = function(){ return (seed = (seed * 9301 + 49297) % 233280) / 233280; };
    for (var i = 0; i < 15; i++) {
      var r = 9 + i * 3.8, gap = rnd() * 6.28, gw = .3 + rnd() * .4, d = '', pen = false;
      for (var k = 0; k <= 90; k++) { var t = k / 90 * 6.2832; if (((t - gap + 12.57) % 6.2832) < gw) { pen = false; continue; }
        var rr = r + Math.sin(t * 3 + i) * (1 + i * .1), x = 75 + Math.cos(t) * rr, y = 88 - Math.sin(t) * rr * 1.1 - (Math.sin(t) > 0 ? i * .9 : 0);
        d += (pen ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); pen = true; }
      paths += '<path d="' + d + '" style="--len:400;animation-delay:' + (i * .09) + 's" pathLength="400"/>';
    }
    w.innerHTML = '<div class="w-in"><div class="w-mark"><svg viewBox="0 0 150 170"><defs><linearGradient id="wg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7CC4BB"/><stop offset=".6" stop-color="#3E8E8A"/><stop offset="1" stop-color="#2B6070"/></linearGradient></defs>' + paths + '</svg></div>' +
      '<h1>بصمة</h1><p class="w-sub">منصة الحضور الذكي للمدارس ومراكز التدريب والفعاليات</p>' +
      '<div class="w-chips"><span>QR وباركود</span><span>بطاقات ذكية</span><span>جلسات ودورات</span><span>تقارير وشهادات</span></div>' +
      '<button type="button" class="w-go" id="wGo">ابدأ الآن</button>' +
      '<div class="w-by">' + (LOGO ? '<img src="' + LOGO + '" alt="Creative Design">' : '') + '<span>تصميم وتطوير Creative Design 2026</span></div></div>';
    document.body.appendChild(w);
    document.getElementById('wGo').onclick = function(){ LS.s('basma_welcome', '1'); w.classList.add('out'); setTimeout(function(){ w.remove(); }, 650); };
  }
})();
/* بوابة الدخول: لوحتان (نموذج يمين + لوحة داكنة) */
(function(){
  var card = document.getElementById('loginForm'); if (!card || card.querySelector('.gmain')) return;
  var main = document.createElement('div'); main.className = 'gmain';
  while (card.firstChild) main.appendChild(card.firstChild);
  card.appendChild(main);
  var h = new Date().getHours(), greet = h < 12 ? 'صباح الخير' : (h < 18 ? 'مساء الخير' : 'مساء النور');
  var rings = ''; for (var i = 1; i <= 9; i++) rings += '<ellipse cx="190" cy="250" rx="' + (16 + i * 17) + '" ry="' + (22 + i * 21) + '"/>';
  var side = document.createElement('aside'); side.className = 'gside';
  side.innerHTML = '<svg class="gs-art" viewBox="0 0 380 500" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4">' + rings + '</svg>' +
    '<div class="gs-top"><span class="gs-mk"><svg viewBox="0 0 40 40" width="38" height="38"><rect width="40" height="40" rx="11" fill="#9FE0D4" fill-opacity=".16"/><g fill="none" stroke="#BDEFE5" stroke-width="1.7" stroke-linecap="round"><path d="M12 25c0-6 3.6-10 8-10s8 4 8 10"/><path d="M15.500 27c0-4.300 2-7 4.500-7s4.500 2.700 4.500 7"/><path d="M9 21c1-6 5.500-10 11-10s10 4 11 10"/></g></svg></span><span class="gs-name">بصمة<small>منصة الحضور الذكي</small></span></div>' +
    '<div class="gs-hello">' + greet + '</div><h2 class="gs-title">بوابة الدخول</h2>' +
    '<ol class="gs-steps"><li class="on"><b>١</b><span><i>من أنت؟</i><em>اختر نوع الدخول</em></span></li><li><b>٢</b><span><i>بياناتك</i><em>اسم المستخدم وكلمة المرور</em></span></li><li><b>٣</b><span><i>أهلًا بك</i><em>تفتح لك لوحة الحضور</em></span></li></ol>' +
    '<div class="gs-tip">بياناتك تذهب إلى خادم المؤسسة فقط</div>';
  card.appendChild(side);
  var tabs = main.querySelector('#gTabs'); if (tabs) tabs.addEventListener('click', function(){ var l = side.querySelectorAll('.gs-steps li'); l[0].className = ''; l[1].className = 'on'; });
})();

;(function(){ var SAMA=window.BASMA_ORGLOGO='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAWgAAAFDCAYAAAAXjpQgAAEAAElEQVR42uy9d7xlWV0lvtZ373NueLlyfK+quzpnuqETgkQBSYpgGkdMYAAUdTAjiqOjvzHgqOOooxgwkBmyhCZ00znRuXLqyu/Vizecc/Z3/f64rzqQuoGGrnBX96tPhffuvWef717nu79hfYE++uijjz766KOPPvroo48++uijjz766KOPPvroo48++uijjz766KOPPvroo48++ujjq4D9Jeijjz6+Ek777X8cx657N6VqLg/N2oPtF//wtv0vvazVX5lvH0J/Cfroo49HQeLEkc534sjuN4v+Bga8TN3558Xt968eecWP75v59IeP9BepT9B99NHHt/1MTZwmPR1TU7/ntey5XLqkppHByDyMQ+lSzh1ePvaaN3xh+oPvWegv1rce1l+CPvro4xg2XX942A9M/yizeLUtWcois3rH01BqDhIjS5pI1XPSHdc9vb9SfYLuo48TzvtEMMAe8XWCofqPv9qIsrxctSaqlGRlhbqbh4QkjwWE0dDuXggp9m/4tx79Re6jjycCkk38f392IQ48eDHb7SFa1tamszfP/sj33TG1bNnsieGuGVgtPN1jNo56wwnFgFggJRNMMBkYoCzLJ4C4C6j6N75P0H30cdyT8/jP/PyLsNB+E8ALkZlcXujOuw4Mbd7970PXXPOnu571rM7xfhmrb7qpqX/4l0uY14YRM5oS4DKJphCEQEOweQ0MbtsNFP0b3yfoPvo47jHx+tefiYXO61kfvBpDY67AxJSGUBQrMD8/wk/cfC/MPgD34/o68rvuGlepM1mvUR4dSpQruGWEBQQTAExi1dK7QXr/zn8bDjX9Jeijj2/Ke6ZZejZDuBJjyzreaFhlsaa8ZhgcKZnX1+vwvh9c8+53Lz2+mYDAlt0bWWmNLCvkCRQIGGPMZE5HqyVVaUtt1blb+ze+T9B99HHc49x3vSXzys9Wo15zMlZFl5nckZJ7ShH13FG0r8huueVpx/WFJCe9e4ZMK5CZkgpzujNQySV4mdBud5DVbtz8Qy+Z6t/5PkH30cdxj3uXv8VRhS6SCPdImFSVQnInBNXqUK2+mpPzzz33buXH7YMGhwaw0LmSWd5UtOgE4KJXSKWSSZWpPX/YGD/bD2/0CfpLTpGgrpmo65qJutRvT+/jOMKzrWI+ehcc04RowUhmJAAGA7Jg1hzM4Lxo8qP/PHq8XkbnbR9ejU51gWJNCWAWcwQFQSaawaBAr3ZVS8fu7d/0PkF/KcLWblr32W248jN/PfFMfXx8o65dOiT1TwB9PPneQxgdvtVC3OZVlxaiFEAEM5gEJMJM8Gpj8/7rNhy3EY59uy6AtBIxJLjTSIiQBVqWBaAqHHn9rj1vedPB/k3vE/SjQKLa9F0DB+MSzx5s8XkfuJe/uGPv0A/t/4+JF+j2iQ3Sukb/VvbxZGH2B35sl7LsDnS6vcoHIxiMroqSU3lewuKIyvL5kI7LPafZyXNRyweQZQghUO4AGUQF8wqqynmNLr0FZOrf8T5BfwWSfmDu6vHq2qkOP/afW7TyXffpe+6e5Q9uu4e/1fp/4bVH3r/hcn3i7KUSrB8G6ePbicMXrJpXY+Bmc59XVdIpJiajxGAQDRH1fEDu37nhL9+x/nj7/MuvOThoZXoKalmWUGWk5C6AhOBS2RVSOpjygZv7d/vbixOqDpqX7W8BuPa8l165dvjA5Bumq46vPBPV3gP2/Yq8auFo94H4jon71lyI27S/s4erD/YFXfr49oQ5Vq28OR09ssO7rYtUb7pCr9FbEgALyutgyM7hji1Phdmu46kmuvGBt51J8hyv1aJggKQAwHtujqvbMbg2NzesOdC/2X0P+jG3w+Fn/8s1e8Olt3zgruUj/+uW+vYZpc9F8/F25T+kxNdvvw5vmfpg/Uf0ofFL9eDqZVK/IaePb/FG+sXXbGY9fCEW7RThIA2kASAFgFlmqDWXyruXXJpSdhw9XEjDhR7jGjHAzECI7KU5e9/QbYlZvGvoNT8007/TfYJ+TBz6xTMOxhd+3z8vLH3qwof3Xf7dP3fjOdW0qg+wwW0t4oyBET6nDb5+z07+t90frv3EzHvXP0tb1qzvx6r7+FZhawhdDg9+Su3WFMrKqQAogECvKs1MqtdqaHeecuTfP7P2ePnc6/7kXXUri0sQwhB4jA4EgDAazFNAqqaV12+61azs3+k+QT823LHjx773Fp52+jviyNCa/bbpZ37wUxet/8+iensnTx+Z6dJqTUxkA3xe5fqRQwfDz+7/XP7TU/8WX6JrJjZIq5v9W9/HE22T6fSx24m0lamioUfQqOR0QQai1oSqdA7uvfmS4+ZjTz2wDGVxAWoNcjF/SR37VwJJBOO26syz74bUv899gn6cILUwNvGesHT5n8bmYKO77OKf/KPrn/vid+4c/FD06u/bHe7Jcmh4GCvrA3haC/ihybZ+afsu+/XJ99d/ULeddoZ0adY3gT6eMJP88e/Zh0a8g1URIIEgBAqSJDHF0CWxAnu3XX68VHPENtansjjd8ppThImPin8gpaRYv5cXbdzbv8N9gv66cPh1r5oPefw/6HY+htDMrDn+irdvufon/tfMus9ktfT3rRns8DZSIyBrNjE40OAaVHrO9CF/zZ7b/dfn3n341bpl/CnSxGjfFPr4ZrGLGzsaHP7Pan7usFRABsFD8mQJkpTcUKvVEO2qDX/2v884LgigWjgfeX2oAuHmYKFKlSWnwVG5WrNdkHfsvfLKTv8O9wn668a2//5be5AN/jUWZvYqYx7HVj3/XVvOe83v7Br94vqlxf8uCruzXWLaHG2UCIMZbSjjGpOee/Covf6e2+3Xd/8LXj3zkYkrpNNGpHPzvln08Y0irNj4hZDbPUwdpFQyCUYZ4GAkMzRqYgyna/rIeQ/HfJ8cbJJqkF9kodEEaY4EJCUkc6cBXhrK4qjB74FZP77RJ+hvDO2XvupaBv9XzB1JysyZj734I7ue9gsvu3vj0eUXF2+bLfXFhXl1M6BLeKKhyiPVrGFsIMdTugV/dN+DfNPuf/ef7tzW+Q5p/RoJoV9P3cfXi/ov/8w0G8OfU6ebAHdG0INEwOVwZ3AQo5icetrEp7fVn8zP6m/6o3G0Fy6CoWYhgAJEsCfM72BKBLiTzcGd/fhzn6C/YRz8rosXODDy9yo7N1adtoWxlZaGxl9w+6Gn/dqln7+kOv3S9v828ca5eXULsF448kQwRMRmjtHhpjYO5LhyYQb/ddcX/Wd3viv+4Nx/jl+B/RvGpZUDfaLu4/HiXrLwfOh6tNtTAUmICqLHXj2baBaILM/QaV1Rbvnc+JP2QUl4MfsUAZtY61WhmgiQZKBRCVYUzqx+18IP/9a+/p3tE/Q3hZ1/9FubbfXav4jt9j7rthEaAwoDSy+d27r+N5/3kXO44eLZv1DE57sJHTcWMHWMaHlCm45OPaha0mSzRl1QTvsPHNpmv7z7Y/zx6sb604AVK/ok3cfj9kyXX/5FJNyKoqPSSyAEUgigOYxBtXpF6cJ8y7ZLwCfJrNwNndbFyPJRz/LkKcEEMQSTgaYEFcU0Q+Pmg5dYv+GrT9DftEeg8D0/+hGr1f61PLivQDlfeAawPnj57t1nvuGMG3+4O345/67R1KcXWjpcFKzKEixdZVFirizQkcuHc+TLhrhmoI6nFl19z5bb8Npdbx/4vuL68Uuks5f2Kz/6eCzsedPz9iM2rkG3XQRzCfKU4JTkAhXrUXl9FK3pZ57r/qTkPNa9612j9OoSa9RzWKAckkOggsPFqoAq7PFVZ93eD2/0CfoJwfbLTp8Jo8vfY2XnNsxNRbAgBgdzq428oLtl8HefevfPdldfOfu2POpj823MJ1eMZBRoiUhJQFFanhJivQaODnKwntulCy38+I47+atT72r/aHnz9FOlc5f0TaePr76rTJYNfEFFe19IlXOx5A7qDV21LMtQHwQKv2T+X9+z7knxZw5Vq53YkGKNydVrS+8NUHELksqyNOP9A2ePb+nf0CcPJ10L9MhbfuXWI2/4pX9Ce/4M+eBYynLG4ZFgswsvOnrD3Pw56a9++77Lf+kd22+sNaoKz4ZhVYiouRAMSACKMsFLqgxgHGqoMdzAcKfkmqlpnD15W3Vx/kD5OX1x4lpcUOwm97f6ZtTHoyChOv+p99it779b7fYEGpkBUSQMNLgbLNYlzG3kPXc8A9KOxY7wbxvClvvWyfIliNkxT81BCzAmuIhOWSnk99z7yu88ocIbmz7ykVr37i3rwubtmzA23PEXP3fz7mc84zDIE3IC+Umnp3wrWYbLrviw1QavDR03lqbKaWg2YCxf2r5r1y+dsfzfp067evrteQ3/Od/Bvk4FFzhgxjoDIKqqKqbSRYcAIdaCGiN1LM2DPXV2mq/edr394pF/z1+uj/VbyPv4cuz+me+eBms3sN3tWhIYSJGiC14CyPKCMTZ54OBzxmd2j36bPXxgYXac5ECCAUlQkmiQqwryyjwV8xwYu/+EKa8zw+p//O3x4iOf+G/x/i3/hG777Th6+O/s3e/54w3/358++3iVeT3lCBoAtv/XV+7Fik3vQMsPWBcVU3BRVM2aKo98X+d/fernX978+wfXnjf7T4N1fLAotN8dBeUxuIIJjTxi0Aikip2iwFRZ8iigcqCu+rJhbszqesnsAn9xx97812beG16mO9eu6w8Q6OPhGAKlletuREqzBDxJdImUyWCSMyKLAWXnYvzpX2z8tn62lKiqWCYGScGDBRAKoiFJgCvRsv12wSUnRvw5BGz8/Z99Wv0Tt/0eup3XVyNLrvB161dhxapNYPw+3H//m8d/5feueNISsn2C/rLN4eWbf+ZDjvBPmj2SERUqF91yR54viQudn77t3yZ/4LKnTG5dcUn3nc0BfLRd4GAhdCh4TtKiaiKyqqSplNNRlQ7rEA3kCLUA1DKsKYkXHDmMn917U/bG6oMT36WDE6v6RN0HAJSr1tylCrepU4QUIjy6AQXMS1ApIK/nyJsrbZ6bvt3kwaUj+1B0ZjN4mbJaauVNtkNktFyabyXm4ab4I9913E9PeaYUx9/6Zy/2HfgjHxx/FUeXrvB6NIUItzrQGI1AuJx7t79m+ZvfPNgn6OMEe8k2ao2P0qoH6B0LIXdaNIa6I+ZLw/7tP3fgv//NSweesv/+8cvTu2sRH1vocF/LwQqowekEEDJYyJhbQG4EJHXKUp2qVBGD0uCAmnmTZybgZfv382cPfASvLj8+foV02kifok5t7Hvdfz0aBgeuVVFUwXrxZwhAkmiBzOpU1qyhihNw/7YytC572k1UdRunDodYdkNeiwWrsmS71WWns5urV//nIHBct3dfKmW73/rnL7fdO97M+vDTtXRdTXkdOYGYEuCEhxoxOFwB6ezhubmxE82GTmqd5Lmf/5nbBv/mL95j89O/aCONkJQYzYkMBVpzZ2fbb/3pdf/jf96D03/5no13rvvXPdOxM5vwyqUNhFBAJrkbQqopIyiUKGIXXQBgRE0wM6iyHEjEQEo4v11y9e5dPG/0H9On9Ynxz+K5u3eTqPp09Y0yiWz1H/7Nutr05GqynadNGx7c/eM//m1Pqn1j7o959bt/9vmwZ8eO0O2cqVgnFYVocCPoCRAgMmBRfPnbFX7ZJT1w+r7Df1xue2DGDu36TlNYXoMLqdzLoaF/nH/20z+/gzxu5UUndhwdPfrrv/eDmjrwU8zqF6mRm3uFAACCRNKJ3sEkGkECQ0O1PkEfR5g6c9nswF//4/tw653PxELrSmvW6KmCYCEODLrK4iru2vf6VXfqdw6+gnfrutOweauvmG3jOWNBgxRoLk+RlfcaVRQEEKBA0uXsyN3AEIlaRJ2Z1rULrpha4Olz23D28vaGT+m2eDufsvVwn22/Ppz1/vcPtX/mjS8P8zM/iWATTqfNTt29Yfue91d3737P3vPHp47zhwviS757q/7qbTf4zOwGjjVqMCNCIILgRRVUFYU1Vu5GjN/eESukbwvxmk1v/48t6Y4br+DU4YsAT1qx4qbsFc+69vDll88er8u67m4t4V+89Sd8+uAbMdhc7c3B3qNOiWYRkFHsFQ5CAosiVy3sVKdzwu3Bk7477lIpm3rDW16fFqZ/DyPDdWUGF2kEQrngaC0cxvKJP9351jf9L4Hd8qOnXbl1j782q+k7Bh2Mbl6avCJAo+XuBGgehAAolkBBcw9w0GMw1LJAdAuk+YJzlenBjPjc6Svtw3hR9gDwwDyJfuX/4/CcN/7Uz/+Yz8/9FlcsXa5azAlEFIXQLg4g1N6rp1z9l7te+333HU/jo77CdXDi197yQuw7+D9syfILPK9XMIqpDFqY7ZDhndVTX/6be1991YNPHguw11kICGY6nhODGz/5xZV67z+/Xp3Oj7AxsA6DA6qIQDiCUY6MgIFwUJXUaTtbc/dr6bLf2vXf3/z+E+Lk9chD2Mm+z28lS63b9GEId7IoSeViqEkhR6oNCPXmSkw9+KPr3vYXLyWEbHz7TePr8c9VwB3TJQsGeS4oS14QcmTMmKsGWxyWERlCcBJyOYoqoVOWKGOEhutaMpjpwuR41X0H/BcOf6jzSuwe39hPIj42Vv7y/1zm3fQyLlmxWgPDTeUDEfmAkA9D9aFlKLs/zC986vcnfuWtzzquS6hIzb/4eZ/H6pV/omrhFk7vm8fkgx3OHt1sMfu/evoz/uhJJedFTx+kgzyuyXniH963wd/197+kTuunMDi4GoPDpRQteEwBBoHuIaAAAO9CrZmKC7P3YenyP89e/XOfOtHI+ZTwoBcNMEy84Td/3hbmf1ejK5odlgy1AIMpOEvMz1RIrRuKM8/8zX1vfMP12jY6cuCekRdMHtAPD0a7cCgqc2dRUmJEDijCWciZDE4BgQQEiuzJsxOggSEYrBTYAtqqfGfN7Ya1y9NH8JKhO8h75/tU/FU248//j3M4e/BfuXzZxSkLMHegkktyUoB3nfOzCUV5s9eG/0/xk294//7L1h63TUPLDx4cHPyP/zjXJ6fXoQCi5Qfmn/GCrQdf9JRDSN6/4Y91Cvnbd13EL97wBnTaL9PwyCDqw0EeAx0OeCkVNUWhcKIWonPuiLMz/4CWrPj9ue/5hQ9NXbFs9kS89FNGAGj8rX++kZsfeLuNLf2OKpeYm7lnCKo7yw4xN1mghr+3l7zgLdu/67sOacfE6OEv6hWT0/ZjDWJTI6JSUnpo4IRDpbNwMGVULQTUIxQFeAWUnlgR8CAAZLDgTCWtXaDDyHtrw/rUkvOra/KzsRXY2+mHPb7kKPvLf3ZhOrTl37li5TnMa05PpgQXIEaGZI6ICpqbEbrFNqsPvru67Jl/vvtHXrj/+N5xfNhr7ePxkHO24Q/+/FnYs/v18PI5GGg21BxICTEQAZYEVYVAB2NIKApgYdbh3RvD+lV/uP033vzxE7WL8JQIcRzD7t98/U427YMoWwqJyUpzqwSpMMUoDAzV1C5f7tde+wPrpAY37ppefpU+mjf5keku9ncTCDKzZPLEns9DGFySICYlCg4BBGnsnacqSanyInVZxgAND3Iw1Pzyo3P46V23xzdUX8ieg8Pjq/pqeV+CYuGgpWoX2nMASroJjDCLDAAhERWjMDRKjizZpFS9wW665jc3/PP7z4LE45hw+uT8OHGulG/80//zAu3a9puCv1jDyyLyoRIVgklwlahYQlG0EBJancDJyQ7bcx/W+MZf2/7bv/PhE5mcTymCBil+51X/z+vZbShcKIJoVjo6Ktkyr+UVa80VfmDq1fHNv/s0AODyPfvWXqr3DA3hYwtdtQwygwJ7Q4+RBdTrmUZiVA0GVULXk3U8sZSUFt/XFBhTANtC2Xa1c7K7LGKovoBn7rpTr9nxYXslHlh9loS+Ut4idrzt149gxdJ/Y7FwEGWXgAt0QA5UKcWCFdsQq+iyOrw52EQ591/8cx/9/Q2/+T+/o7+CJ7znnLd/7X+8TPfc+WZkdjkGxypYzVQiY4nSKq+ohMQEC+YsCrLVaSPP/4VL6r+6+zfedN3JEDo6pZJVO37gB7agpX9Au9VGbqqAQIse4EAoiMEamDXO097Jnxr/P/+8GgBqG3duW3eB3tmp+NmZNmdhyrKoiESXw80QBNANdIIpOgFIi+V4ISCaKRqA4BATgEKIYNXMGEPEuUWhH9p1S/5r+z86/jId2TTc350AyDS36rT3oSh+C4cO3sfJKaiq2oVcVWZBRjPQ5ZVc7ooBGFgyYNnAC3DowT/c8Jv/86WQ+g+8ExDrpMaGX//DH9P0kd/GwPDFrI8Qke5oG6NK0EyIQcgQmYmtefPJ/ZNQ9890xZW/s+NP/nLzybIWdopteiENfgEqH1BqR5oZZSFaBOEBkYH1ZqTx+bj1xp9c/eCDTRJVfu6uu9eu8vdVjs2tipUMrFy5hOSJJR0VnA4DFzOPkQQNNFGGQFNEhoBaCIowsEiKiW7NJkKtxnFUePb8Pv7k3veWP65Pj18qLR881Tfq5K/85NxTv/v5f4/RFb+KducGHj2ax15JnRRhyBGdCkJlUoLnTaWh0RoGG1fg0N63nfaLv/Jz515zzWCf8k4cnPbOW0bi6970Bkwd/A0ODZ6H4dGImEVIGQMhI1NAYBaQWXBrtehzcwfYzP6qc/6qP9v1Y686cFJR1ilnAXcrn/j73/mNtDD7qzayJE8QgjnABIpgiYRWR+ou3Gsrlv7Sjv/xO5/sMcLEqkPvse87Mqkfqte0ppFZLcArFSwXo4q0qCBDkEhCCYudYYkINAIOmMup3t+T5sGUCilPYEilHBWP1KLuHFmLjzeekj7H5XsfPOXTh1IY/72/udy23fczUnqZLRnLVMtrHo2EoKqCybyEiEhGwtmad00fnWKW/wsuuvhvdr7uNQ8c1/XS/RMTNr7jEyv9s598HbvzP66x0aVqNPJkIF2gAmgBZSoRjR7ortmZiG71gC0f/pvOc1/yT/ufddmRk21ZTr163PNZaOK0j0fwXqu6CDEiMYAKMEdPs3dgIHiteY727Xv1+j/8X2t6P7jr0Iqz/FMmfX6hwykLkgk1ExySm5To5hTU69ntte9WbmJiGUqlULKyiiUTKyZLcrBIyAFaCFJjgFZrYsV84FU79vOHd34+vKx94/hp/c3LtPu3XvsFnPfc3wSb/9snJ2e1MKey7ACB6OlkggGBgRGFYKneDLZk+ZAq/BRuu/v3T/+jv7vquE4enurk/PYPnalrr3kLU/UajCxZilozpMX7FYPJEEBkyLIcgRUwPxXYnbsHy8b+h//eW/7qZCTnU9ODBrBSGmi8/rd+14vWG7BkSaxARBeCO2QOtxwqKoWpfZM2Nvrf05/8wV/vIjvSusbUx+2SvTvtxwdzPW+szkYq1dFi9YbQC3N4UBQZQHhKSCYqwMMjH4kE5KIlgmZwBxilZG7y6Gglerur/TXDF8aX8kPZ5Qu3YuXhBeLU9qdX/d/blue3vPNHWcz8lBq1021gmLKM8EgmVhUqMqeZGVQksCwLtOYLFp0vcs3qt4Xf+43/t5XsnpgHCVjPgi4l0P6SvdtYtIs2e79/5L/fm2hIx6XlkFj3t/92frjl5v8G58s4MFJDvS4o1cD0kLlLGWhRTPPUwhRYdW+oJib+oParv/qfJ+r97BP01zCK9b/358/jlnv/nkuXrqnyAYsOmCc5E2URFJ2to2Dq3KWLz/mVna/9uY9DgrRyYN+76s9fmOTrB5o4J2aQCUwJjoqFIGdgUFTmAByqlExw52KMGgRgvSSiJBNcJQVFIZkpKiCHod5xoFNgOoi3Lh/B+wevLD7FdfsmT3WHa+KaHXV89H+/iFOzPwWLz8Lwkqg4QJaAIipZlYEgXDBYUlUktOaFamE3lw3/bfXiZ/3fvVe9YOp4v04JxL7VDRwZWDLZLobzli1H4rJOC6Ne+TAKNCGxkpmnxb1sQHJZFpRGm9YJwQ53UO1mGWZHVlZTWB3n0WzN29qDC/Infx9u+JO/vhwP3PdmyL5TQ2MZs0byqqgDcgsOmRnNoKSKRZeYP1og6GO46Kw/3Pman7sZ5Ekdtzplj3yr/981y2offv/bkNde6QMjGXoy6hArQA4lwTLAO7Numf9rfMl3/eLWZ7zoMABo62krdn5GP9dNeuXwMMaCIVYlzUotIKkDoyFHzQFzqlLB0sXKTGaGICIGiAEQEkHAzRdDIwbKYMwYCc9gYKtAq1VwSzaIT6y9uPh4fubo1lO+C5HE+rf+8WVx5/Y3OfhiDI01GJoVAq1A1wAhi9HhMkGgp4pVB2gvzKDq/lO14ay/2vsbv7z1eKpJ7g0k3l3Dlny03J2v2T9dbSy7YUNKGK+S1tfAQQJDSmhAyjL25AaSLACgJAQyCTBIyqPKKrE119GcGefzXEeyHAdSjXtHRqrNS/K4E+tn9+OMqdaTobg4/uu/t9omD/4FYuNlGhyqnKFmFhKUAFUmAxlMktE6LWHm6BxieG+65Cn/c89rf+yeU6Ge/NSNyZlh4tff8gPcf+gvMLJsTFnDBAdRgu4ud6EWg6cCmjlyIF+14he3/85b/63nRcMO//v6q49M8qezAV6d1zGQg0SpDkssOGCWoaYIVoKzYmWLiUQQJikudpSREJh6vxWg5OhUYOkEc0Megw+EwNBJKLuJB8bG/JahNXhf7bJ0A7Byjry1PJVJes0/ve+s2m13/GQ5dfDHwsjYIBuN4BEhuTNYrzjdYoTDZWTFbts0OzkN2TW+euPb9rzll657UjUaCOjo+BimbMXCjjQxd4RnlB07r0xY1aXWMHBJLaKZBWUhAdFZsVJJMHlPRBMS6Iv6LiQcAIyQu8wNwcnggJUGOdUtEltVF0es0q5B8oGlQ9qaL9Hm/KpqF4b3zQKovuWdrTSM/+QbfsQ8/YmWrRpRjII8J5BS1bWQRyQvSUmhcmhm+qhFvMO+83l/vu1VL9t6ypj4KX1U/j/vOBs3X//XaAxdrYGR6BCCShAuT5DMzWItYX6e8M5H0kWnv3HvT71uKwBo86ba/uurV7Xa+Gk0NT7QZERBqasOXc4MuQJYCcoiLTPFdpcqK3ZLV6sS5sw0m0XO1Wpo5RnK4FpgZa0qucpSIYshL1xLs0yDJqsvdDTUTeBcB7dkuT5y4VXl3Th/9YFTm6SBTX/3ueXVzR/4QZWdn2WtdgYGBqi87hBMLrncQoyCCyQg75acm6/Q6X7RRle+rbj81R/Y+6rx9rc5fBGwZ90ItsT1R6dxUWseT20XOMeFlQOGGo0Zo/IsI8HeuCxULFSpQGIhgJ6hzl6cjAaDQyaJgZZo8t7lisFIGQxUrsUO1yRUqlRUFUokFqVjFwOvW7na7x1a7ZtxcWs3OTn3rbr+c6W89fo3/QESfsFHVoAhEV4RcsCsSp4ikYrQamVodfYh5n/beerEXx34iZ8/pWR746lM0NlrfmhHcd/d11q7vNoHFsfOAxBINzE6Ki9hzEfAmeI74933/gB09x+B5xc8c2tXN224afoBPO1QwSXJNUxTBJnBWJK9V6PDuxXYclSp0pHM+cBwTXfGGu5bCuxAzWdwfmhheSfBswS5QBELZUAIAd0UcJQ1HOVAbKUVR6fDUit8+dQUN33yfbWw+oaDCwCmTtmbKGDrTzzjMMg/3/imtz6owwffiGruMg5FYxYtyWkQVLkE82DGxFpmw5kZZy7zo/t+N376T85Yddu+vz5wyeoj3w5vWlq1fO7m+rkHdurK9qwuaQIbcnD5WMSAUeiCXQAOV1l1BRdA682cRUCUKRcAufkj/SwDnaSSg3D2ahBdTCZSSIQtmCSnQjCYRTLkGBAxEiqtqAqdd3gvd+/baffUbxu+9uhnB64bfcbgg7R7iyfany4AglZHZmQW3D3JKIOMSh6CWaH5lmm2tYODq/5w4Zzv/dfDP3H+KRfW48l6VSTgCXyso9r63/qt7+CeI29PY6tPU6MuK+cV4ZBFo5ASYoBlCt15Ym7mdq3e+HO73vrG63sbbflg97qB52y5D68drOOiwRyhLCBCBRxBTqUK07OO+9tBt69aoi3Ll3Brvt724bQdR0ikr9PrIgDD0dMG93/aR2++lZ1u3jj6qt+5t0AfgGQbfuHNT8Xk4dfJwks0OlZHo5Z7FqiUYMkTksPrMQQEWKpKtTvO9tyUL1//3wd/8L/97b3ns/hW2aQOLR1q3zRy4cE5Pb8s/XIT19NRzysgGhANuVOsKnZ6fkIvJBYIymTHomIiDL3S/dRziB0OBAiwAFcCISYSngA6aSZnUC+hDQAywA1M7FUSRckJeuFg11GmCkcy6v5Vo7x2YB1vxBWN7U9o3kPi+Cu+/3vD0PI/1poNE0VwOB2BQlZVFaanS83NbdHYyv9v8G1vfee95Clp4/FkIWT56ibuCXUcrI+hrAZnAvPiM15qW5jCadlRoFOSu75sxlpt2bI7i30zn4up2pBgpDLAO2Cv2iKYCRVLIssUQu1cHpr84fF3fPH+3T984VHg8ELtkvzWoe3ZjVUXGzxgRayhahdEp4sZS9q+fJQ3LRu3LyyMdx9Yui4e+Uqf4esIuQpAArbPAJjpM/KXLZDvBG4cf+vfHLJd9+/R9JGfNI4tYWhaBcpdltXzKtANKYEKAbWGCdWycGTvS8pb3vV+AE+4NrP2rxzAg7WzDt1gzz06mS5ThTMHM43ksEyOMlEpAahMHshgQVnvbNALYLhTPSGSXtGZiATBRBhNpCgQDsEKIZAQKTNCIOW94E4vAOK9RAgFWgID5YFgAl2lyhgR8sAcGcZTxbVHpnHB5Jwub+xb+KR2r/s81p9+kPxs9QTcK3VXrvxY4zmvvMqnp38iq4cR1nOHd82np8mka7n+9D/e9UO/cg1OUXI+KTxoHVw+WGxtntHaY5fOzvv6+Y6tStCwgNzBgtSRetSD61fbluZp6T6ct3sbie4jWW/Da3/lR+D+5xpZMooAeNVGiAREQIZkBEBZ2UmcPnoEQ6M/v/NP3/oukJIQ8enTn/bgtvQz3QzPCDXknRIPNolPNBr+yWVP030Yr80DWxe+Xo+5j28c6z74hbXxmg9+ryYPvwb15lkcXVp51qiXyVlT5b1QUtarqWlNO+Zm7uQll716x8/91BefwDiz4Z6JFa0H9PTDM3xJJ+PTI1GrlyhyR0oOUwA8MDjdYGCABRNEl0NyAXKY0BMZJ4wURQE0ySUAMhnlZnJ3BlEmgBKNBI1yyVIlT3K4ZCnIGQUCjJktdsAC8ApdE9yMmWWoVxFolWh1KuwcqOvmkRX4zMhza7cAm48+EfY88dv/tgFTO36YM3teDlVrkIdDag5+DpvO+7ddb3j1TSd7Gd1JTdC6fWJ07n4+c7KlF3ri05JrNGbM8qyXHCkqqkroFiUWauSRZsNvXn0+34tLu3eR+x8Sd9/4a799oQ5M/oMGR5+CwSF56tLMwUWCBg2lEiy3MsxOZ+z6u7jp6tdt/2+vOHTMQ9r3/ubLd7X1Q2NjwMplum5swj6EC3bcfSyr3seTEvLINvzSL7wQh2ff6PXBqzi2Mq/yOrKqdAhIWTDSEdqz8Onpm3H11f9114/98P1PzFtP1HFn2LT/zvRdrTl7fl7T6Vkd9UBJFc0EMcoLMoLwKkkAPDgrJjgIk9EC3BQYQJogMwMBUc7Ku+gakNSjb4E0CYEGmMl6bM9oUJDgCUxJSg4mCY4EN1fPuc7YRIYBlGipq9ZiSVM95KgrEgsVvFtivkq6d2SIH173dLse69vbH7mPvmGSvkb16t/ftD4M18e1esXM7HNfum3m4o1H+635J3CIQ9Prlhz5EL/70BxemUWeN1xHBtBykwyUJzIjpAzmEfXCtf7ovC2ZulXDE63s3dLKG8iDCwDQuOS8+xc+cc0trOYvTqrRrVdgKgqmxeCvE6nyzAYG4K3JZ4W9W18M6R9AiqsPLmx+56r/jAdqU8Mrmcauitsxsm4nuaNvYU9uyKPcKX1ww+/+wUF78NDPY3ryJdngcAOxJsQQSMLkUJm6bA7eWRub+ObDGwTkm5bjc/60PVvTS1olL68NallOJuv4VBIayFD3TJmICKBg6nWQmuBMQliMb7h5cCOrni9dVQkJQqXEqoLcnUUjx3w0tOnmpSu6KZOh5kA9JeZZhaxe0RgUgiEEY4ymWs/lRtUT/EKZCLekwkkoMrqrItFJiSXErB7EWh21bhfnzh7V0s2f8LPXX1b7gHTubd9sbHrXs9gBsGXxC8Dr+7Z7InvQ0qbhwx8qX3RgP3+0meucZmCGhIqigiAKvbIkUm6A9/TdUblCt8JMG7p+2drwH2tfmK4jd3VgxMa3vPn7fPeBv9aSVcMdIdaj0dHr+LMKThgqgzFINjdHpvDp7Fkv/8nNr7pixyOOtGFxTb3vOR9XRI2JP/nXDXb/zT+h+dn/gsGRVWg0CQti2YLanftw5lN+deK//einP/tNCLxLMOw7bd3RG/w7Dx/QK2o1nJPVMYKMqaqUYsGOyIjgFGCoYHCWkUpRDAEKzGgOoJOgjrMqXXMJmqJwIM/4YJ2+P8/CdJn5JOrhcK3WLRsIlRKdLqsqi92Qci9i3elDqctl1QLXJfcxOVe5sCoGLIlRg9EYo4EGWeUolND2gGiBmRPmizozvYixCQByc5Yl7Gib86zjC2vO5vvGrkrXkbuP9g2t70FDAsvr/MxDh/HCWoazhmuMqlAVjooUkyEEwmgwmbjoAEOA1yPDQIalhxdw2cy+dGDtg7YHxGa4EMbPvt33Hr7XqvT0kNXhEvTI8JdcrAi5A7WGe6d7eXnjR18I8q+OdTT1Y8zHr9HseuMP7hz/q7/6E93+xZs5P/NaW5jbCACqNe/Q0jXvLs5+3rXfNDnvnDjr4Of0ovk5Pq+Zc0Ne86YTKitVAuUNDSEheUKFxDICCAEWjVlKiJXTikLVQuIciIP1qG2jI7w3H+DmsWHtQa6DGJtv4Yxm+XjGpEmXZti3L8OaPMeeNIDDtmryIMfLeW6an+U5Cx2cmVPL6gH1EEBGxsxgpSMPEcoimBJzFxIh78XFgXpOjQYMzVe4av89PjSzhcu1edWHcMaBI/3Rbae4By1tqm395+r75+bwC8uGsLphKMpS3dIhI82CMgZmMMXFOIXL6S6vIhhyUzbfNT+6oHuWr9Rfrnnlrg+SqDZJtfJ1b3xrSvGNXLIiyrsgBJNgDkGAi0xKiDGUXhaZLcxdh9M3/MTOX/3FB/pjjE4cb3rdX/3D2tq+I6vUMZbLzt+359desO+biXdKz4zd23ecOXWXvaI1gxfUM6zMc4SUySoCciaCYIa6XJUSKgLITGYBKCrGVoF2EA5Z1BY1dOvSVdxWm8D22obiCLB/6gk5kfXCLzUAw8UDaXW1HWd2J33T1KSd0w66oDaK1TVBNbEIkMsVkjGoJ5YLuiAhOZlikFUJ1upiYX4e28cG+KGJZ6aP4szdu5+MtvG+B328PE62YF3V0XkjmerNYOoWCJVDvXgihMTKE0Vjr7vOIVBu3qsJLTP4YE3NboWJ2Xmdt2Z2zeeAfZNbye6GX3jTLSyqWYpLnIaYKsA9iTAPRjNDSIDcA0OsQF7Cffu/71L3P7qVLPvmdGJ403t/5tUP4gkqp5NguH/bOQ/eHl61sIAXLh/USGYMKRFJ9MVmJZgrocK8DOZRmRlDV0CnjUKurSHijqVr+YWRtX4PRqsdWHNm8YSUsz3qwwLk1i6AwxIm87PwQPPAaSMDN5XLD87a5W3ZC462dfpA0OBARDQQVrFISUBQVLDMXdHd5QAyII1kqGVD3NTq+qsO3GoDq8ZOe5906XbyXf3T5KlG0PJNtbltxapCduZwDTUDGDLIaTWD1ymKrhJJ7m46phoHKipjqBxFO7Fo1jEw2MTgdOK6zr5sCEBPIW7J4J2hO3ugqooljAQSXFVKzIxOMZmQMQBdNwCuLGug033xkT/7u/cCuK9vTqcgdq9fdeSG8ANlh88ZGNCocmZV6nV9mNSrRAbUk8RSpWBRhqzj8KLLw8OG68eG8ZnGuG7CFTsfJLH4oP/WDidf9Mi7wPZDAA7pFmwudqy/cSaPV04t+EvnxItqGZo193ZvKAXLXm8LgglMFdxolcHDYI6mRWw8OouXVp9Ad91Ft75Pwt5+HuZU86ABFNuwukGsiZk1SnnBkp1cylPOtFhsBASQ7hRNizrNIOEiEAD3Al0V6Mx3OFjFNCDBSHj13Ofuju96z02hmD3H4xg9RDMpwBOMQCnAHQgMknlkowk4L9SR2Veslv5kP9nqm9Qp44gTt51++r4v+KuKpJcNNtQMREIBMGcwCHBLkBwRwQJqmTO2XGm6jWlluGf5Cnxy5Rn4DELcyTO3PqmaxrwMJbDnHmnTnnBNuu/Ibjy/1eEzYNjUzDESTJ12oUpiaRkizLLKZaGyKlSqmoERNa2fm02vmLzFsXTpxAekXXv6eZlvDifYRJWtqOaYR2EomGopwJKDciQllRASjiUprHdxIgBScjpBxIDQE/SUmRDYtWwxeIK9V17ZQa12PYtiQUpIJGgh0MyOhZh7RaOBIuAhoAqhybmjz49/+7GNfXM6hch56vR1u+5J37swpxfHDMPBlAHIaQASFMWSDvdFBY3KaPMVqukWDg9k/ODZF+ovV17h/4/n7nzgySbnR3vWW2eXPnv3devP4N+vWoG/Z8T18xWm284QI2MeILk5e3UoVhmQHIWSqlqAxWjjhxbCKw59Xi/BwviKvrWcUgSNKpDzqlj05voxSxlCio8zc9zrcc0U0EREc7gBZSk8NDsQpDwbuhWuA5JDdKiXHgG1GC5Rj6YFAEYgi/Du/EX2wA3f0R+pdIqQMzatPXh7elGnxAvqhhWhQteJpAzmAFKFIhUQzEPMZSLSfFdzkyXuXboU79hwVvrHeDFu4Ird+4/Xmofm1Tt3jb2k+MiSc+P/VkPvaRXYXiWIRD1zIBQqrFQV5JaMWdcBAe1GXSkbwMTMnL1s9mP2XB1Z0p9Sf6oQNIk0UsPBSO1NBdpMSA6lEui1wT7m7oKqxf7vEixiwFQeffaRsbJy3Xm7AN7PVPay3uwpL1GC9fznR7wcEOo5QiMfZmvuOWf+zQeX9k3qZMe6+sy11VVH9un7GplOH8xRAxlJMEkOoaDLEREtZ7bgyGZbmK0K3Lh2Pf525fPK9/DK3fd+M5os3779tm9y8NLRa097Lv5h2TK8s1PgvtkOkoIbnW6JiQAsujGDqgQGwUZqyOuGc2cm8dLO7UNPkTbV+nZzanjQyJbqoLu2dgrO0lUGotdF8jgQIBjgEuaKCgdLYSfW+uwjv2f/a196BCHeyVQCcMgWSXrRiz4mSCr21GmSBOU5oOKyzr6dF/dN6iTHZ3D6kS18br3ipiaYK4FWQx0AWbKAKzEwCw3UiwDOlZg24rPnTODvln1386Nc9uDeE6lSmLy1xLJdW8aeqQ+sWOl/k8gbFhKrinQSNGOAMTIiICBLlcxKFEMBSMAlO7bie3BXOmuxiauPk52gcUU6GAbt7rkuZpOoGNhsROQBJurhLzgh+kNyow43QXluRLuNjlfctmKVbsXI7i9ThePSFTemVns+SL0aPUEgE3tyCaAkA0Hv6Y0lErK4xh7c/jJIfW/hZAQB7Rxfve2B+N3o+IXDVJSjKo2VoNxI0QUCETnqXYBHW5ptRH1i7YT+BS/ceT15YsrCkkgY3bV76GXtjy07nW8vE+6YLdRJmSiiEaScidZTrbHkBQo4qlqGhle8es8X9QLsWbeqb0SnAkFjb7FsY7o3ZL65VSEFIjequZgOfNhbDkjBmBxuotMIzwwVgNStMF3P9cXRs7DjK5UC2ejK+zLYTisrpJQAiyRoYI+gHwpZq6fVQQaw1shBXrr+rX+7qW9WJx/kE6Mz9/E7S8dz64GrM1BVkpeSO1TCZSGyFmqsVxCPzmO6Lvv4xBr8W/N5G24hcUJLZpJw8vD8kmfPfH71cvu/peOL06W5DE5HsgqVSiZCngzWlWARaXQAY+UCnz13d3haP9RxShA0vPEMbl+xzj7hwr3zHbWgL9eLdaeVpTJPNCM9GKuyYjW7wNks6pa1E/4FbCgOfaU36L7yRx6k4p1WHut1gafkj45xOxb5WjBEIKvBTeeE6V3Phlnfsk4mchYMn+dZ0wfwgkYNm7IcMQFlMlY0CCUKdxIRWUfK5woeDc7PrBnjO7PnbbjlCW84eVKJenJu+PKFz6w7Pf1bSrp7roM5AQtyOgQHGBiQeYAk+kCOKPq5B/bxRcVN5Tnop9FPboLuhSx2HRp7VrymPoAPzc7xvvkWjrqrNyqKvYgxJMbAKkZULoTKVeuWmFVH161Z6u+Nz/A7gP1fcQ7d3g2hjcrvUDd1I0Mv/PwIw+pp8fZ2bi8qTXiIYL02ioW57xr/xw+v7pvWSYQbNi4/8iCeUVV8WrOmYY/SXOolxQyKnszNpESgVXIO4s2nn1/+S+N8u/lkIueH9uDqgwtjT53/3Nql/KdU4p7pjlFRFsiwKEQtiF4lZ4JYa6CexMsObcGztGvdkr5BndwedO+4NbDlwfGrsw9vGuf/ZaXbOiU6ZYWySqgqQQl0F1JZKS10JRdnlw7ppk1r/B31C+xz5N6pryrs4g7G0QdQVa1UuQTQYjg2zaLHyb3IdC82KUAhgAMNqCqeZrfecEHftE4W73lTDdLZU1N4VrOG5WYMlVgmopNFVMGZ5QEOg8oSBQptWz3sH82usruOp/rmJ3wPLjk6M3qaf3JVAx9M0KEqIiJTzQSoYmkVkgkqnYqRVSPHWHeeV3euCxdK6B8xHydO7JFX67fsa65f/ZHBd+fbyild3S55WlVhQzBfEozRiSIZDoPY2RzEPcNn2B24IDywqEfwNVGtG91u2/ZOBpVjXQUgEHQieC8ZLUuLfYlEUEJVAclyhObociR/PqTPnMqjek4a7K9W7d+s785qODtmtLLivEp0MsosqiYiUgqVEKZbmF7e4AdH1rQ/ZXbwpJff5CW7pvWe8Q8ejLai5fiRkYBVwZQKER7AHIJLVJedrJLDcNaC8KL6gYmdwK6dfeM6yQm65wHvbwG4XR9fuRkpjrVCttaEMRaqhxpbcXWcBHwvLmgc/Xqy6LX2g4cq8oDJN5nlcBeCDIBBi4Of2YukAHKZGxMCVGvCWu1L1/3Ju5bv/RbMt+vj2+k9g/Mf8DO6BS9uNjAQoKKo0JWAQGRwmAe40fJ24a1mri+smdAXcNXBw6eKuCFfsXv/zGdP//TkvnRxUWA0CyJcZmQSEUkaur127yzT0FyXl2R3+vkSHqE70sfJ6UE/0lC+6+ACgAUQe798p30DL7jqO2Y1/Zn7mdLVWQisPC3GnB2PVmntxTkWZ7D0/il1zorT289Hn6BPbFy/buzwpF1ZAhsHAEul2k6AATlIemIZ5CqphlXcvGq5PoxnLWw+1TSRh5/R2hw+Vf/Y3t1aL2BtPTOXRBnY+x9RgBAU2l2t37uXTzt39/rbpD37+/rRXxsnXyxIX+HrG8DWN7yw5MDIFi+L0qsK7v4QCT8UfMaj2xcJoDdKiEs0f/TZq6Vm38ROXO8ZB8JZ7rqs1uASmFRUi5KyQVkEzJI8OeWO2aVD+ExzIruOnJw7BeNAkwMX2GeyQX22Dc5QAqQIkOYgKYO5MZD1yEEUvHjmjnge8Mx+88opR9BP2MoER5bvhGMWyWEMD5VyiIIWCRqLreA9OJwi85hba+EZ8X2f7ldznKg4OjY8O4erAJzVyEUXi8qV0JuAEkzOSEZ3eDdhc3MI1+OSrUdOxaUiIazYtm3NuD6mhB3tpJBHuHrjbBMWp5A7EAZqsEBsmj6iS7Bz5+CJcoGQ4iaptkmqQfq28WY82YyllyG+NGDm4BC6IUfHDbFRYE2cBe5NwGKX9mO+kMNHl27F4QOHTVjmj3DRRQEKDw2WFQN7HrTgEjyvybqdM8Ldt10Ks22nxHRi2sORn5Pgemc/M7rycFdPbzTUVFKqEioZSSqzCpGCI7q6Fdr1Bj6ZrQv3n8rHdRKSqjtHd+Wfn5vmGc1cNWBRAFiQ08SkFALiQI6RhTYu6h7UGgkzT/q6xYhLyzLb/a7P1BpDNsSpmRHuPrQCU4dGadUwytaEv+51Z5bSGCvrThRlBz/9xjv07Cvfu/v7v3/Ht3Ka0klB0IsKY0O4q1hWfR4bZ45OrivbcWWqMNJSqMG77YFGeXCoNrFvqJn26Aj2YSmmyL3tr/W6WWgcdvKg6Of0JNcF0iECZE8EBHT4ogdNLfrVISPy2igWFi65NKX3ndTTViSu+8u/Oz3u2X2eRx+0elbB853G5lQxfnoLqy5q10/rLGw988zuiWRPh/7ZT7MM42aMXqnroiswGOQB9AD5fMXIyJ1Lx6vP8pJdh/rHjn1HR0fHb56fwTPbJc+NoJJTPdkOJ4GkRKtFhW7g+mKfnVHDpm3At6cc8Vwp7xzd3tBtN9a1eXpUU7NjLIsVqLj6yC/85uqBzsJZQFwB0yiVxiQOOSxjFmrMB2swUokFYgUWnZfwczedu/o/PvA7+1/10t19gv6qm+ncHA+2Nk7eU12x/0FemkqeXg9cWjcNm6EWgXolpNa85hamMLm/intqB3B/cxVvV+u0L6Kxfd9Xm6HGc583gx1f3O1VEuNXe84LiT3vOeiYBrWRWS1ooX3pkXd9eCmAAycpOdvGX3jTK9RZ+H4oXR5CHAQEJR5OsKNx/7ZZpk/MV1Wa3/DaN+6mOOkxm1J9yRGONCdLs71YGGwNbTq9CD9xdfdeoAT55HuhOydG5h1PIbXEK0piKQNJD7aoNFsFaK6NzsiAbmle3Xygn+rq9Sfobt4bD+CmVpcTwzUNOVEZEUlQzipBrAcGUitmZ3D+EOK1AJ44graAdTurhr3jX+t+6J5mtnR4LSb3nakqrW39/M+tgvtyJB8DsiVgGINjiLQmwAHkOZHVCDOTGZ0BVKjcRC1Gy80Z0bAS3YURzBz9nvrnr7sewN/1Cfor8cORTcO4oXPh/u140cwCnmFmSxs11PIAC0CWRQUSBmOoSiz1gKEiaXW7zfNbu3Ap5vyakXUTn9PdA/fw/C8vwdv6wqXzGz5mD1Zl5dawAKTFFOExriYEIllPK9okBBqSBIQMLOc3acud55ysBL3+b9630WdnX8t67SoOL2245V0lyJDOgAGUA8nBqvJUFkJKyaqyZKvbUicezVutWVWY7By544Bu/8iDEzGb1C/8xkFmtaMYW3HU16yerdUGO8Xo6a32CybmDoc4DwgPHSm/VUfLORuv5BfXwKAKhQV4isrlpHdRVgEqjVaYdoWa3wA80O7T8yLO23V4+Z4N1+/bi6tFO09UKaORMCSUyVlVhhhzDLS7PAfXF2twbOTc1+sR//Y789lVreVx557T0ZpexaRBR7aCf/Cmdeq2V0alZT49tZSByxnjsGLIFQOYmSnWEhkpioIJZqlKDgEWSJBmNKMLveHTlOB0TxDImjWGSitaY5qZvhLvfOc/4FWvSn2CfpTztmR45kPVlUf24/sEXDWSYSzLVIFIZaIktcsCoCkQMAgKoA/VwGaOsVZbS2YPYklnksPrz54rdA0e4LO+xJMmna/7jXmV5WKCsFfFwYeqOB76xkWpJgEuJYGiVSFVK237nqcAuOZk3Iv2xTufStl5GBqNXhtEKlFD5Y6QyRgoOFJIjoik3N0oQl6H0gCE5Wg2weSAu5iqpKJIROqgs9Dh3OS87b6/VXpqo9XZO/CvdrD56tfOUZpUlu1Na9dvyc+/atel33vV5LvI9MTZFUL3U5gguDFCHhNKZbRAmCdAvURhKmEpy7B5dDnu7U+xfpQXnbS7ujs7mO2QdK7IAJMJPblRuVSSzCJZVlx/6HBaC+Kur/cEMrHj6OjC//f7PxZ3z3238riJtbhUtdAgRDCC9WHCjCAlZskJgkbLokCTPEVYT6rSqwrmiIFIBJwuQaXDBUSjR5gl0JyUTB4NBapQq0VHLYyON5vDu4GjfYJ+aBOdNdS5qXPV4X14laBLm3UMB6JXqmwwc2pRkQNyA3WsglkqS9AyWa3OoBLrig6+68ADMVt1zsS/grvu/1JD0cDSe7B/xwyqaklpQEZDJi3qwix6zUq9iSsOSezly4KC8lpEV09fckR/O7WMsyddhGN+cj2NI0ItuAKUCmRBSQarkAJ7AtpmZubsJVcdhBAhClF0QIt/WTOCQNIQwCHIV7C33cVYXCo4EQWlsmSqFuKDe6f9wHv333T9J987/lfv+IfdP/vDT9AGOavZ2l9c2IhaATJClByuAt0IMg9oMEhlocnmIG6qX71nT5+Wv/RotXe/DU58IU3z6hw+FBKqikwpoIZ6T16KQifPtbo7Ey6Xn3Ud+cDc10EAEW/+kx+i/BcxsmQ1QzT2iHQxeW+97+oddgki9maTAskrgIB7AhwwM1jsab1DDBQDTIADslBFkvBe80NF0GuRhQrUM7pPzZqZ9peXfPe3LIYeTzxyBnFXsfHAZjyrBC4YyDmWZZJK894dWHySixGP8HN7owlpgtNJC1EEEUtx/dFKz067sE+71h3i+N6pR71hHqYzsYPkUDAIBlNPyk7qBTl6k1asZxhkT8yOTsYQUMTxobe/Z80UcNIRdKiZI6GrSCtSVYsGIHkEwbC48qT1BtPIAD1SEZCgyUAAgYunENqx3z9854xsNIObkCwhKNVYljkSR1ClDZg9ui5svXX2mbrm7Z/ls755T/bOstHpapXVbMCDKkQPSFRKSNEQskAUEiQdHRnmbqDfDfeVYtGtz3HHgWkcMrBJR1RAKaBupoCKpUQP5nXQV+G+9iCAx03QG//u35bqyL7nIq+t5cAw4ZKqKqEQLYC9ZjKQvSF1x2Jh7AkF98g3IkggVTnExUYzEiLEXmSDNMYKCezRPg0JUIVmIGx+Iaqb9mts2a3719m3bFj0iVcHPblp6NAeXXx0AZdlNQxmGWRm/rhtJyAEyVQxuYBQV4h1rDk8z+dN3RqfKiF71AINji5YtNZDHYT6Mto/9uh46Fepl7NWDJJhKQ7cteFk3Ii+ftU97mmSRTsGT+5QcjvWvkPIFzWlEtjzaqKAKCgKnrkY4YwQA0RbJGlffMpWi9xXAFaCrBDgPf1tBCGrAY0BZ56t9vn283b+5c3LvnlmATBZLu8UGHVJlnrpBJFmBgPdnPJOiWQRB5ecZ/v6dPyV0dikQ13H3i6QkinPDApQEdyq3hPbI0h1SowUD8ZliwVQj8/u7rxlTO359YqhSmZwCwQi4ZaU4Md24SIlC1p0EWQIxzxsBVIRIeQwRgEGT3C53JPoSpa8krlgVQm1F8CZWYWj013fe2Beswu3cdmq/xm+90Uf7pfZHaPAa54ZW/dvP/Powfj0eqbxRoZoAstCZnocccheZ6FLTEyoZFDIGOqZBrolLpidxZVL7jv7FuD+h5MWywdmsCUchvsmU++RpsVIdO81e/MKe/XRINAbhSUJIcucWTak0s8G+TGcZAINetmLb+Tf/MOHMDv7g3mtWIas0VVZROSRiAYDAkADg0Sj03qx+l7AngbDox6t1ENDefFQnF9wpd4ZxQkmCohMCkYLleUDBRbmN1SHF1bgm0zGkkB7Jhurko/ViQJS6vG2EwGRAAsHuxXazSZ2YH11pN+q/FWwWgfyBu7rdHlJFjgCwiyh6lUpwkQLSm5FxeXz82n9EuDeh8+/XxspUxWJtuR0I9yAyGBWETCZP0Irh4/0nlzqbWHSlRysBBfgcqaKIXmEvIKrENwBVSzSAqtqTvDDAPZCfNCQbeeyjbeUP/36u/aO81uaID6xQhxn31+bvalxWtXFhaNDHKhRnipUwkOlWV/zKeySIxkCneYsK4e8RLQMNhw55F2cX2wtJ/CIrPJChzP1EA/TEx7W4ehJT/sxUsExkkYvHWmGKlWMFiOjjaBaOHv1B/Y29790betk2oO7L7ro6MR7P/JnvOWWLX7g4EuY5pchKUPUCmTWBBlFi4wxIMsYssw8WM9bZgAT/RglUySMFI3ojWzvVczwWDPaYnyRpGBws140KVV1esrC1Pw3Hd7wBM6+X2MCxiD4sZL3xRJ4MNAgqRJnwwi2AnMLfSb+qtYxPzY2fuehg3wxciwrO6gFccGklMwywoMMcmGJHCuBc8NiI9ljE/Qv//K+8JY/vA/dzhU2WMktMAUBpPGYEIM7ei0yEtwdXkEuICWIFMqOMxWm5E5hAcK0gClG7FFzeDObg/vpaUGV7cGc79f46Gz2ih+Z2nrOylmkxY/5+2/4lq/iiUXQc0PN+SPlufWosQYRUCGlCgUhIDB7HB60Qy4FxNQjVHlCmQNqEGwZ1s/MpE0Abjv2Iwd/5nuPTLzupsMGgUZIBkmPCnFw0esTAYIkiGARDjfLc6AoTovzN48COKkIGhJ2fc8Ld26S/q74zGc+kO9uNX16Ifqu+9aynF8F01LzNKqUlmGhs0bECKFRVBgBbAi1vCELOYkomiNE0SzIzCwYYAYHlXpRRcIlWkCiiOjIRKhoG+oDX+yec9UR4I+/6ZDfQkurLcMge9sbsF6A0kwSgSKBZji0ehV2AlNzfSL+qqeR8ugnuA8ZjpZJFg2VqkVdBAoEZDLlITUWOpxYipj14lmPjf3r1rbGf/3P/8MO7DifR49eljcaudOTOYKqlCwlp1S5UlJZOVS1DZgGOQdgTll2mIF7gDCNWu2Ims1dWDlxIK0ePpSOHj26/zWv6SLG1HOiH3FA+rU3ftvX8cQhaAKYb4+izJbnOXJIlFsFqQQXaxX12EdYgVTo5fUoBILwihWTMgtYVkRMSOsaD3UZ5pnzp35+Dr44kvBRcWcspon1kIySw0EBEdYLf1kGwCfsgbvHAZyUMcutZBd4lIrgvSAB9/BMgA8CIb/nUFZ86kONNHVwDLPt1WmhGOZofbV5uRrz7XXoLKxDwhLF0HD5oMEGSMssBFo9GyRjVKJAMuaEigS1usayvB1jy9578Ge+dxI/+01eyD3nBqTWihAxtDiHAWIvlUnC6QBhlcGnIDvaD298bYyOaGZqP6crMWWLBU6LhRWCALqzFjgQyaXYPjcI4PGdSATkv/f664o3/uGf2vyRV2Dh0FOYiiGF2jwrTSJV096o71JjYGtYMnjAvVwo60OTYXR0d7FieL6x4qzSnntpZytQIcb0kEd8DK997XGzhieWB12gWSWM1SG6swC8FC3AFB/PViEZYGAKoiWAVAg9oYCUehV5w2WFlbOz3gTQXoyLQFk4wvJLbmLPXf5KFdF4OPJhx0Sj13Fm5gyQN+BUEQqWADJ9tvenCr1usXkAhwFsPvbEvNQ92w3URj5/e6PbaWW2ZduIHdo/Embnl1QhLCGqIZbdC5XSqLreoBdDYmcIQBex/oCPrHnf8u9/7n/ufCJqoWdnB6siLo1Ag7Ku6ISBBikl9aQ4XEUAjkKd6T4FPwZWqlPfgqNFqS4IkzEoLCZtvFehEIg6HWOYVv0bcAreveJvr/98496PbXQtDFt9yZyPrDyYr1g9t/CCixb2rz3xQ4onDEHLQVzPmoQGCCSokihF5RaQI6F6TA8aIMwtCQmOlAERgVYZKhGVE6EqUR++/9FEo+bQAc3MdgDUHxnqfqho7JGkq4dLYwiDk6JZQ5bWwt1Aen/nPrxuizol5eEeeeNRpwwzgIaJrVvqAzfvjAvX3RHL05YNBswPs+nCsjX7d3/vK6Z3//GvPkGfp4xiHM4CYiI6BMzo5qAvNpMJYsqJWeRZP7zxWKibh0wta7OrDLmZ92phBALmJrdgzD1hGHNl/o28xaGfuvIggIMn6xKeWB60BUtk7zaDyQkx9OplBD5mkkhcLLpJrOBI7E24pCcIgS6qqkokzNarR5KIDQ8fwcxci1LdHyre0EOvCR1LTTwi8CFqsRIeiJEgVl14AI0vPt5jXB+LqniOXRs3dh7xt986z5VZBqBuAYQEJxYrcwCSvRi4kDJaG/WQ+jfoMdDIElW2kuA1Wxw+tHhnJbkIIxC8Qr07G/va0F+J8k6oTzusIja1kAJCgpOFd2IbsypRPJ4Qh8wNAPOuqjygroyZKha1koWIWuGsomEWQ9N6JEEzcT+qooMkkISQACaQAuWLZZa2+NUrs3Mkupzyiog1IIWNhz/9mUbf5I5fTHXzsXbiIFxJVKgIVc4El8eeO82uYN2oBZzR6TeoPBaG8pkQsLMk3KmmHFCFrgEIoFVgJaBdlgpYePx10H2CPg5BgzCbDuXS3iR0Q87IDI2UIUfE4ytzJwADjQwgMickIMVIQ0TuAe08s4O4fKr1aEeuKFWlh71qHht99dUXsEfavZAHQgRhA3FqJu+b3PGLCinqmBg7e43qi21pvfTwYmtaiv3k4OPDcndHB4AQFntE/VjaxknJE4AEGvrjlU9wD1oAnJNZaZs7bcyDyGKDA2qokQIf13VQgETzTDUPgCcU7qJH1RMRAnCoWfftXyZ+Y+Gb3pBKPsIHt9f7Jnc8h1TYa+JerJ9dZOheObY/JGBIJvUnET3+fUsKorOCL6aOF0s5SAbrPfRCmXl/TU/0EIddtbedB78nFdidKpRmigBRVfLH5dO49ZqPjSZIdDgjogyNokSRAfcuX857vux9mbt9M8k9EkxpDE0f65vcccwlbg7ABfOe/kLPMaDMAchAmJEGGJD6R/LHgZDQizgnSIvzjnp7cbGEMcAQAIxkfYI+0QlaAFZerJ2DddzcbWO66FBWsjJn5Y+jJtUlV2IhyuEQqZAFZjB4u62DqcXb8Wx9WUaYIeoR3Ypf/+e2AFBDxjDQN7nj2IEuq+SJ6Vh3Y08dpKeCKPaEqA0eQmQAxvqE8pj4LAgLPQ8aCaIEmkiDATA3GA2kl/0Qx4lP0ACAS3cfXrnKr0tdbC66aBkUM0MWesfPnkQPtZiD/5INCJoLJJBcDDTWYgRbHRW1kreuG+FnyV2dL/25qtFMMitIPsIpNuhxzt6jGWAxqsKSvskdvxhbhk49ogUtSocA7EU8gCSg7B3P6Y5634N+PDjXUqVm7D3cEEgtKmkBbothDglUajZSP+l6MhA0iWrwzOLOsVF+eq7S4XlhIG/IJDfIkaAIiMG+vOyOBigiU4JlEV0LKmcKeeXYvHYMH8+Xp6+o7cu6+TfTNdY7L1tktzsC9vf1cXtCa1Q9+TwB8J7P3NNBO/YfRJCpZIbpTr8s7LGwc6GZwAEYIx1c1MoIWtRcAInkEFztWuZ9gv4KOCEF+3nmgcO6a+JTc3fZioVKubpcMRRQGeTJLSb38JWIMJozGgBY1S6BrtRqF9y3YhQfyp9TXYele2e+RnzkGz86A4hgrm5rWd/kjl80YkgxsFBPdZxGUhIlIRHKeiqWwaU65lI/xPGYG1WNbuWjIDJab1bcolA40dORQxJkxDwKtvoLdjKEOI7h/F1bV1+Y/j2LeG9rATvaBWvdik1AiMZK+vIQBxwhJOReuRWFul5wczPH+1adW7wPS/fu+5pesn3jnq9AJChje34p3Psu9HEb44gpDygE+WIn/yKX9KZzWO8IZ6myGvaHfsnkYxo+a4Vz2I15MJrghp7a52LLmABBjRpmMJb3G7hOFg96MdRRArvvbd+1qdvdlo52Z/R9C12sLSOs1tPfjoD40OSrXri4qkp2FrpaqNdwz+oV/pGwIvssL9j3NccWqZP1OlBwTFqUX6qZ9BiGuphfqnwIb3k8sk59PCnwtsdQaydxcVC7DMfK7AC4UTDQu6jB0S+ZfCykkLlXwxktW+y15aI0rx8TgBTQjcQMJub6nZknE0EfQ/38kd31FUfeU96c7lo4HK9ouS4rK27MhLFgyLxX2FMlQ7fs8ggr3Vlv4rbRJXZTuLDaxvFtjym4HdsITmZazHFQBneHBVscJvtYxxSDWXSoPYjz3tX3oI9XrM4rjnCynEXbgIaRdNHNBSOtdFeMDI0almAPa/0F+9o4egh1BNtYN2WVWDIoAYKSJTcFh7xTaGbJcuzEqnqfoE9GgiZvLQEcAHFAk6fdWRyoPtnez00LB7FqYQaj3UoxgAtLh3FgYC32D5zhD2I593F0++MeMirjYg/iYrFdL5pGPU4nWhLgTliKuOeePkEft1g+H7Mjh8suO3mOJiEXRQuID496UUyJy+YyrgDwQH/NvuoJF8U0VogYXVTRd/XmUrpDSUGZ9YbVzHlNU0DWP1WeVAT9pYECAVyyfQbAbRLuGgEMe9YZDiXi0txpvfI5+aKcxtdz8kVPEfiYHDTxpeJIj9Nk1e9AO55h4day+MjEgSMl50LwZQg0sDfvFg6nevr9cozMzfu6/op9jT3jq5t73qVzKDREJgqSe686FWAICEgIeeBMrakDwEhf5fFEJ2jp0gzzR8cQq8HiAIc7e1HHHMAqxDRQ5QOjcTZjdwZ3xMO4eNkC1t9achz+pTT59b+v98qDFqPQxm+gVo5QT8+rj+PXvoDoOBhcUxRPl44NUep5AHQoD0hd84GqxEZpYpTcNd1fua+ALQOri4XqkmBqiEi+OEtYOHb6VIyA5abJ+grtBm6t+ot2ghJ0b+LvurHy1skzpnfxgpkWzygKrq06GMkcMa95LTZCfWqvd6oyP2Ly7Y37jmxecfqGrWprN+rp4EMTUr4BZHVjsodmuD/KiX98vjNBmk7koplTg6EBDPvBwHAUUKCQINJ78rEevSdWaIZ6aVyP/RjBt1L+9ETGwe5qejwnqyGTVB1LsgsmUggAU0JChcMYqGb602lORIImoKPrlhz5LE6f2RuvXJjH0zJqomYYGjTWQhN5oCIIpqQqSJYZNibgonYL7W33YX++1e5cukSf1DUTt+A7d31DhlC252tmFnuT1Ho/Hmjwx/lSi1VFge7xmQA+27e74xfr2Q4P6HAFIkig9xoq4EgmKCWkPKN3KkyU92gNiF19avlyTO7B6bWgZUmoCSwkxEAkuSyL8ASoTJxrNvUA1mb9ErsTkaC1e9O6hevL5x7YxedWrgtGmxxqBEWql3RIkBQACUXqqJ2RMZryYFZL5s3CNDrfwcSOHXbRsiF+ft0n1v+ntOeOL1OrewyEmakBALms52U9XCP7eE8A/R18wmDcO816tnu60HwdrFMCHZW73Huy/clNkeSq7pydLseNJPrx00fa++ZNw0euLU+HYTAaEsreJhBIGOBC5s7ULXVgxXLuoO3s9FftK+O4PHNLiNpy+vp916eXH9iLHxvIccWqES4faWowRjZBhCR5KVVdV6eQ3GpsKkONpFipzCsWg6SP1jA43MT5nUo/vG1X/KnZf5m4TFo5ID1OjiWR2kdXyFP92Cn467+exdIPQ+p7z8c79nYbo+n+SjiYuCiY5JIRRER0gyOAwTTa6ehs7Fk32l+zR+1dw77y9LnEcyWFIJWQAtgbeWSAu5R7QlWKW+vj2Cnvi/WfUASNO8fX77yh+q9TM/5f6nVbN1BTBoFlwSq52klQCopmlgdnjEA9zzRoEQ0PyromtICqXcEBYagOH8w1nORPP9LBj3c+13g6MDHy+FbIELrdlZJn37CbtNiKBrOE887ru9PHc1SN8PpS7Mionb1BhAx0gKQpIhYRlozMMtbn2zi72J6v7a/aI3FunJ3FxYU0QaKAeqpSBCDv9XfnAphUDDVwLy6s7evHn08ggtbcxpUHt/C7Fjp8+dggxy0olk5Xpfmq0nxVsQShQMZoXm8ENJuJZh20rWLXZUqBVuWIZY3RA5VcNGc5XLMBi3z2od34/vbNvEja9DiaDQh4GoWFgGNSXIujUh63AGkvdO0Q+6KKJwLWlwcZ+AAkpwAaIWOQMULIUkIwA4uk8elJnSVdmvUXbRFbZlbML/ACNy5lYOmpN0yDAS4QZjIzqnIuNEaxGXig3V+0E4SgpTVLF65Pz5+ZwstHMyxpJMASEJw0MBAMJpolc3NVdHRdKioqJVpvXIOAAIZMDFkJWCWhgtT7Bg7UQJW4cmoz/guuK895zA9VlTHlQ0urWIOJMCf4CNVx9WZwfM0vGuFeOQMfxCtf2Y9XHu9Ys7/tJT6fEuflkAK8CJ4lyupCCgmpEtqIWB26/jxsmemHOXrhjdA9GC8oOnpKPVddAblFRgYGCbCAkBvjQhdBrs3LlqStX28+qE/QT97NJW6NEwd28+kC1+UG8wqgc3GANq1H0se40QQ3yU36kgo46uEvJAO99+9OyhOUQUOdDp6ya7tdLS0f/Fqfa+U/31kz5xgtQuJDcrZfb5KQYFLMZmDWP84d/2EOLRkKD4LY16pgjMqi0UxMAGCSK4H1SJSODehWa/pRVAAYH17Yx/NSxeXRICUdK3oSAGSUV0IoHXO1Gu7DGfFIf81OGA96ZfPgDpzbKXlGLUedgWTUE6sRKyVPUh6sIrFqtq2rF64dOP1rbS679pMNlp01FgIIwY4l/L6Otw0AgilpZOgI+hUdJwRGrm5NR8PdJdAJhnpGREuqUgIJ0ISQGcq5LlYd2MlL5UuHTnHv2XAfNk4t4CIaBnNaCSFBSkhKVgEBZKcSHdi7dFR3YuWSqb6lnSAE3bknW3100q5s1LSinqNWSnmq8ITy2aIWnedUGqoryyPOObQbl+vm1c2v9jONsaHVXharaT2CxjdQUUUIdC9Yy472Te5ECXPk8wNDvD4EPCghRgdRPTRJlrH3nA4ChqYO+zOLe5vjp7YXPTF8cJtdWrnOqeWISKLJXNarYerlbhBLsBsz3VNbXrsXuLUvkHQiELSEMHs0X5UqnDmQYTAzBAMSvplBrV/x6Eo6ETolatFgtQzL2x2/CJPZyq/2Mz5YG0vSiLgo/sFF7UkAeLyd2+5y9yIh9UXJT5gwx67OkiHciaDt3YRkklPWq84kECAowbKMmSVeUO3lOfJTOFm4Nyxvz/KpZlydGeAV7BHiNYCBCUDlOFof4D24Ympvv378hPGgV9eqXTorC1iaB9UkBAme8ATfQMKSMaaAEhXLeoAh2RkHZrBRwlccYWTVwjKFUJcZHg6nPbaOXa+9mzAzUCKlhcD8UN/kTiA813ePDPG2dhuzdHYMPQ+aixGuQCmPCM2opUcexBW47/ApOTFHQtba7Od0Wzq/GRU8wQKVIiQ6INHMgE6F1JX2xxW6mzY51zewE4WgH0Czm7S2Ftlgb4xklYD0REsL2eIvIrxM7DJJkVhG2BnAyvpXsDxTa3ojYqjDuFhW9/gI+ks8aIDhsBY6M32TO4E2h+3qNEftliDe3eqgDOEhRYljviFMsmiop9LOm9tiT3uspPNJie2nrZ7ZjcsjsTQPKANROGigjM6UBaYEoFVqvpbjjmVnFNv6lc8nEkHntaWtAqtDUOZAcqFygUY9oa3oFEAHksEqeUkgxYCRToUNQO0rjTCqqZg/LWRZnhzoOfSOh/sJHxdJS8kBC1Pt1ev6NZ8nlmeIxjnYMhBww0KBjkdkAugylyCRBjHFwJLU6fMzehamhie+2mns5FyjTbXu/dWF8/N6Ws1Yk8Pd4TChdEYklZLU7c3w3rNkCW7Amv37+9Z1ohA0AeRqCBiSwSohVUJFigiLIyafKDg8OBxBUYQIKBoaedQS7PzyCRlrPnlTU53OBLOMSQ7yG9OzU3J4Xpsa/i/f0yfoEw2rth8ZHdGNMeJQBTRkNHdVi1Nlja6ExHIg51BR8dKpm9J5wDNPnXThke7Sg4f5tBi5rh4cRTIVUrAIJcFYolCCJbIaGMTmZWdkd/XG1fXxePCkiyXJQexXQKCJUM878cXZUk/sA0SQm2A0miSDYDEoxIQa9qcv83qa99432q3KNQDdAArH5hI+8jUBE9FLHvVUnPhIAhfAVEp5/QCWLu32Te7EAgnXfb45u9G2FInn5IQSQFEP9SFVSRiqQ602xicP4mlL7t9+LYB9T4TzIt9Uw50+cnTBG915N+TUqjWpxPJ8fnFABSQEPHDm2GTX6428681V1sLoI5QbCWhqYrR1OBssD3VrXdSQjXo5tiEVGKgv0B6Y+0ZCDhLC/H/y7HaXT1nSQE2iBXi7EpoiGUxVZkAn0UUcyUf8fiwvJ/tWdQIRNA3SdrpBZSUro8MCKQHOhPTEbjYGBacCQ4iEScmAko4C3ZC+bGeye3bIG2vBALOACo4EIYiACzIHjLDKJNri2IgSvdHFhuSLCaX5uQ7ZvWdrnvcJ+kTE2dX06K7s4zu387xlDaxvUHmVIIcqGGiUdUp6LUMoSlw5vTVeJeF95Dduv9JEvbiWZ02+q7xkZp5PSxXOQGUDRizs3xf3su63dz408Yna6lQuvDs7++h88awKOmPaQ5FnuCkOjX9KGrwLe2bD9M12zuGP4pktT1cUsrVeljFLnF+4m7tSo3vH3GfXfnbwO0buJ+/9+qQI9m5a3T5cvqBmukCkpRIdAMxyyCtAYvSmlnZamvU2rlu1qvo4Rvf18zAnEkFDAObRUWJLJhphSGCvaELCExnjMDAZAhMSIYH0skTpdczh9OrRxulO/63fOVfiCIPZothkr6Z50dvQsamEvYHFvSwiCbnDIVgkWCST0pR5tQdVv6v1xMT+dm3JugeG99sN7UJL8zpHQoCXSS63lEfAS4lRoLhq6jC+Y/S+8euA3d9QrFX3LR06/G48fXJGL0/EpXmGVYM1WJaQyqRyrs2N7TlcMEe7auQo51uFj5M8o17DmBzlQgunLcxx04qPLnz6cGkDRw/z+TXHRFbzVY2cDYvwYOp2Opw4OoOLisPxwuXT7Y9Jqz8L7J98POJFEjj98fKMTodnZwG93JEJRgYSQQ4Fk7eBHMYDy5foBqzT3r4w0olG0AAw4zN1cIo0RmOmCu5PNDkDcHMDASSVcKgysqLP1XIewPruowh64jNvr2Fy8imIAzWRIsRjTeUUlHojZGHHSk2oh4o7vDfYB5EGoABivpcrN+3sdxGesGEOSe1dyw8OXrt9Fy4NuZYM1FmD2EFSV1RNAAItxaiBdtcvnb8/PF3X4H181tenNaHNm4arB4rnTx3G98tw+cggm1lA6SVSmSQYYz2DGgkra9QqS2oHMs8yxFrGLlyIdY512rzqyF6c0QkYzppcM5hU5saiAhdKKAvBMGCKJFakCs8/eNDXp/+sc+nz11wj7Zv6WkQqgVgYXzU7hSs6jg0jOaqKkmgZoAgqGKkgdOcKLETD5pGz/C6s2d/Xff66fcrjAfUV0808POhiAj3SFNAL/NoT3Z1FQJYsBTBUACtyMh/WNmD5owi6uknrWfk5rNcgE0XhYZtNOBaLpiTJ9XD5HQAE+KInjap0ZHFHcfaavX1zO5FJenKuuQ6315t2U+Gcd8hCWJR7cRK9cIbXAtioYd2BKb0Qvn7i6wtrgHP3pIv2H7BXZ9EuW9agDTpaPs+OOpxnrwvPc4PlASEToifUmJBSwsJCFwutikUiYqxjCTOcUatxVbMO0ZBXSZm8N32tdG8UFRr1TGg2mAXD2Uf24CXlHfHsx8EL7Nwezut2cUUt06gMSgDcFC0qY0/VzFwwOPfWB3ETVhU7+40pJypBX3prx3I9WCS1HOw17RE9en4CnU5zc6vgIclpyCpKheNANsxtXxp/i5P7NsniGg9B1SPsiu6C1Atv8Bgp6+F4jRYbVEi4l1BKXVp4cO8rX9n3Hk50rCgOrVifPithV5nQtd7E79yglIKpW7nR4c2IZpVwye7d9h2PT9J2EXdMjBRtv7QCz2sE1eiqOh06oALBmYIaSWyiAszZLogiBTLkkEMqEpTIxEywqMAMoTdtiC2BKUQY4FRJ1gLLLKrqlmDl6DRzpgw6f3K7PQVblgx8zc959LShI/v9sgie04zIkSh3VgZQBnNRRvNuSYSku5cuxY1YdbBfwXSiEjQJHzs7bK1l3LLQRReGUpAZeyKhX/r1Db+PIFRABMgIzRZKbOKegdW++9GBnwhbmL+KWb4EIRCLXYEEIQYXqGN/JkiGY75Ur/ikN7ybMrBE0S1Uz275CjV6fZxoXvTa/a3hM3X7YI7r5uY5C7AIhuhmi50r5hTKAKZ6jpHpDp5T3licLz2+UGJRYuPRBV6WUcFMVWEIaVANDWEEDQx4ZM2JEMXKkldVQIh1ZbWaBnLDYB3IaxWQOWkVgAotddCKhVIIyKvIeimWRRftsqvKRCMZksuikNeMYwvTOHtqf/1rD7P4YlozP8mnBnJ57JUdukkVSXki4UjJ5aU0Pdy0z+fP3nl/33s+kT1oAPkZ1WRjUNcXJfZ2kyqQqko+oTFyFxgDS4tKrZJycsfwsN2G8d2Pyiyf9kA5ImZno1YLlRyEIKWerIBZYKAdmxLxcJzcF8cjeU/81AVUFVAUU6le29Y3tZME43sODw+kzyrhzrmWPAYAki/WVzKJXiVV0VQLERcc2GvPwcLyx24BJ7CwoLWJ2BiD4GCpnMaceaJQFThiHdxfdXGwkmLXOOhCCoJ7yYiKFUstpFJF1QWisZKESJoBDQVhrsBcIdzRyPHZdhcHOxVSCKQZG3kEIz0vpOVxvtb46mGYTbXJPXxaAMYbUVUpgJKbIxCSHCVd1UKBlgW7Y9mY302iX710ohM0BgamBpt+c9HV5pk25I4UkqonMsTB3hWrVTGba2s+N92wbkN1+5c+3fXJfzlTVffiiqFXKtcrSIWbkAwQCcJB9YSTtCigRKlH0rCKDrBbRZW+h+dc8WDf1E4SL5ooBy+o3TFg+Hyri2ml3mHJkpJJsOBMJKNRgxnHWrN4Bu5rnv1Y3YUEkCYx5o5VisxhEJNclRfq4NCw2f9buzr9L6907UJCt9ZAFQwsEvPK0WpVOjg4xOs9w/1zCd2UgdbAABsaZh2c67I13eUXh9emd624Su9Wzm2tSh7oRSDkQnCSXWE4tYr6V/2gN/h4q4XvDKaV0dCtEgqQCsYsCHCpcjAVFQ40htPn8d1hR99qTgKCJu8thgcX7lozap8PxqNwpIxoP6GFDwQqQygSOVjDA2tG7XM4Z/eBL3ERqPu3PMWhcWY10MKilsZiozcfFrF7OH/5cBx6UcErUQCqUqwP3MX/8oK+zOjJhDO2Tq5ebdc1I7emBBlJJik65IG5B0Q6NBLB6Dh9y724AnvWPeYMzIFu8JoBVaaoCsgKVlYxFSWm1dCteEH16RL4zEKBXfMdGJyDhNJsF3PtCrcNXYh/G1iHd7VNdx/twFOyHFSt67B2ib1M+PySs3gLlqbJKgcCYSjpoUS7KKBS8lpOz+vZV0zN67dhh3ZUFznx/7P35gGWXVXV+Fr7nHvfq7nnTs9DOnNIgDATCIgMgqKC4PfxCerPARUQBQWRGUFEQUAZFHH++FBQRpF5DoSEJCQh6UydpLvTnZ6HGt9w79nr98e9r6q600mqk07SYB140P266g33nrPPPmuvvdb5zZx5kZQcaIuI0ZCzyk8cAPOArQtXp0uBWyfmJ8y9H/Fk+jC88MC4fjj43dYP9PCpDp/IjLnFWhNa0wy2ysoTgMxZowsAjuFUUmETlaucOZIhFAnoJO1ZucS+M/zs7AdH04nW/dPWEUxMPZLNRi6aB7lRjgpDZmXvcsxNQ/UbEhKMnoRUjrFv+AdbzeYLhD9eWbRrtH3b8Gfzq8amdG5/4GBkJUsgiDIwibkcioAOT+CCsVvDGdIFl5NXFMeGDgDLNRHbOCxwoRvoEgMYLdhgO+kUAFj6SF2iLQyHDuMZidrYaaMoS//h+hX2MZwVv7dw1dQgWvHg3m34mbEpnAaiEQewe/UiXTy8yr+NtZb2f5oXFB0/e7BhSF0gk7o0UDCE6Ps9uzMkIcHw/VNXjV1Rnt+IWNLMkDqJJiKlpCwLMAIBJcquYxKR1+eP6bvxvjTrzI+TLEADAM7ddtPygxv+ecst6j9IPX7EZHTCgIQkmBNGOqyiJNdsDxFIICA6PYFembQ6AAYDnIwOhFI4lPfpU8Nnpk8Ct93J0UF3XLyS1AVs5vBUmJGV2RZJEzDj4VNVK11CkINuEAweAkDPQmrBy+7NGl743Xn+84/hGF4xNnDOwS9t/y7OyRt4Utb0/lRwEm1OZBlyNDHUdRWxYLGAdpruwHMwuu8GAIfu6ixrK33f1H67Y6QP6zyjFR2UDWfRbzql1cazx74Zdy24yC/G+YP/vvCKia9M7Qprdu0pp9YM5XsHn3frwdrfryPhCwu/cfqlu/a1lxVT6Fub+S48Z2gM7cklo5/D08f344ULm7ZcUHKDZ4nIgTjlajec3x962OQxKKErmuV+fyi7fGjI0CkcDSNCTGo60SmdYTBX1uowTHR13YZN+jx52zz2fNIHaNZ6Gz3Zbpw9C1bZPE0o7uHAJJJU/HCFh3++Y5sVEy1d2BcxMpQjiwGp25WSq5scLqOJNAU3RQUmuRVMJjI4aIBZkIrkIZEskvblmX1h9Tn6FM7Yvu1OlWUzcGz7QwGtl9Vdg0dj2Hf6m6aRIpFIckQDkEqwkd2ixQvmlbt+LLPoKwqNbbpt+ebyG60Wz5e4NCcbJnSQUCipI9BjkJemBYfH8ZD+i+10Cd8/JqNBQLYYuwYM1/qUzosNWNEgSqo0iaHk+n1bw/MDVAxcdOBbfMSeXRJ2b+qdAF90RIafgJv2A9hfT1TpwtWr9n89PGN0Us/JG1hNQkWCLJrJkLWSUnJuWbSQm7Fs3+SdPl+rb8noHp0XqFMIUhIQrEqJEqO5VJZQKjE6OIAfDFykrfOz5CQP0NKmYWz25eOf8xVTwMJuycWOqcFAWZY0abZufGgEh5vLtVcTrTswsG8/iZLc0ZLwnf4vrTt8YC8OjbftiZKfOpIjxshuSgxeHbpocihZ0XWVMZkoDwFohkw5A1EIqd2xdhR2Dzb57aXnFP+K83fcdKxFcvZf/dvg5I1XPEl5XDDHvQehpkNXxcL6JT0ldYtSI4uv2fZ7vzKJ3//V+Zn24ziGtuxfuH7dZe0bdG27xGMamRohEp7QUpcToHIBecwRpro4ZedO/cT6Qxt3Sbfe2U1EAM7Yvr3vu+u/NzbBJyloLZqKXaGbOVqZ0ESBx+6/maFs9bm07pvktvYcJql0+8o1+7+WPbs9qZ/ry7jJckeRlPIIJ9wK0SYcu5uD+vqCR/t1R1NZpeeF4srLVk11cF7W4CLmig6A7qnKSxSMSO0CXhbYvmwprgK2zwvyn4wBWtrUwKc7i/cW4dwdHynOabd5WllgTTANm3HIAvpkYKttpQd0Dx7EaNjBrby677aB/g3Xd64vbsjPbG6jbRkDtl2lS9aO4gbdMlXiKaNuZwTTCAMIImSQZV7V8IJYEGIwZIzInQwdVzlV8ICkq5cN8RsDp5WX4PwdN9wVLtY68MOHMaUneP/w3MgjOhrwBoyClQVUlru5aOQKhFCcwIsbVl9y3Yjdcu36MN5ZxHbRSFMHc7TbREBb2eBuFvkd2970kkOIoYM0Tz29n7FoaX92y5Ld6Uu7D2pNCjrVXE0v0fYuu5aRNOUhg3Kyv9XCE6e+p2v7f+rs3cCdhYlIJH22vLxM8WuTBX+uP8cpGeFlCWaAN5oYPDilC/fuRHfq82xL+NY9aVto2+pFo5fGZx4a1XMGG9gYGx6LYInmbBhssk0b7WDCmrxk8dn+RSxbvx/adtSrXJJP7ghngDi12dBASZYuJRO86hpEEJkm25iKOa4bWRY213DL/DhZArR0dt6+anLlxBfSI/cdDI+bKHF+M+MpjRwDAwExAzyYQCLASBuAd02xDa4tkjaVbY4emtThQ/tt24Lriov1zQ3fwaK+G3ju5tt01fKPTO3Mr9w/Zk+cKvBYTzo1czRVIgIwix4Z2C+Huo5UdjDacYwX5NaRQX53wRr/2sDA8E182DWTdzmdJfJ3/+BxHbdTQ6MPKltz6jLntP4GIQoBLm+1ksm32MMefgPcT8TFzVd/6CNnZG9420U6vP/JKPxMVxwkPAdBekoO71q5syXn3vUv++Mr7J1/+x0sXnvxrb/8jL3zGPj9GKSXbhnrfGn1peX+cGFXWBWMQy5mSqnIMiudbFaFEDUbDZ46PqHz+9G+FMCx7c9+escdI19Z8/kDN9mmZsH+ZkQfoKbEwoWimTNrCY89sAvl4q+tP6yb4g08fUvnLtbk4MH/mnzaxGG+oK+J1SFzdgzuUoxEViaWnS72ZwHfXXNO+ve+hw5uJr9ZHvkaIA70LRqfLM5QwClZRKN0lEyQyGREpCErE9AuMLZwqTbjwubu+ZlxsgRoAhpfd8rEV1rnHtxuF7Xa+Mm8DwsW9nMoj2oECOxa18WyWynIlS4guhzGLDOErAqFw5ZhpHRbO3FI5+w87BcsGpj6snae/lWuumk/gMulpTe0rhn8/oEderjv14r2OBa1DcOAhkk2gtCi40AM3D7Sr5uWLdG1WO5bef72Q/eUEm9470eXlVPF0/NFy7MCNXXqiImqY0IcJAFWkiFGgZ7KcmKsw6XLP3frT154n/Hn1a9710OyV77+2WpP/LwL5zLLGujvAy3U7easqC1KgryLbvdUFO0L/abrX4jy2os3/P4f/2f5iIu+fvv/efod84H6/sDxgHzTjpuXHdj4zX3jemjsUzNmMjmDgOgEAXgEiAwLD47rkUPf737xrgJ0JczUvuqUqaF/P3hHaiLnef0N9pdCLKUOo3X6qQHv4sLt27B300j3rwDsunNwhrUumbrg8D7+YiPq9MzU7bgJcmZEhOhjbYwl4Nurzyj+te8RIz+4K7nR1g/bG8Yn7OxFTZLGZKW7iUmCzBAChakulWfYsupcXgdsnj+6nQwBWgJx8NTVB76efmLvHfo5A84YHiBhyIKjtC5LB+RJyU3yYEGZGk542cYUHVISosMDiMzUyBrsDxlWTRUc2t7CxoFLOht0xan/gYffciu5b0La993V5y28BjcMDrT3smGBI50uBkKXRYypzJeWk1hlEzjYHMdHtkzwzXNoMSWhW254moXsrEoUKc1ZoqlqUMG0rzy7HcujbfGRhZeAvNfwxtnXKp/80FueZbu3/qEa2UNTX38f8yaoIMGIOmP3ntO4jIFoWNZ0eRKSj7Bs/7RaY0+0S7/81Y1/8dcfWvjKl3zrivvwmebHXUyfDWhPfNuvPHAzrpzoYngkKLcMjUQRxoRSbgDzIIw5T913qz1GOvt6cvNdcIT3TS5+dv/Xwqfgd+zVrxeBD+tvoKnEpIRuIDoDGZqTbT15x03hCgmfIXFkcL1ixeqdN+Bn5ThPGbxDIDNHDoaUkMa6HC2lb57xsPKf8cidV5M7j60FPbp2wdgBOxuOVQhQx1VIs1TBBFMyh2v/8BCuxjrfjnlq3UkQoAngprUbbrk0/XS7jWf05XjIYBNNl9pKLAF4crgcouQmMCTQQ0872fOyykCTQHcHuiVKC0gWwTygP3VxxuQkl2+7Pi1f2V3/b1J/vcsfGq0emGaJ3Bed2Y1f+v6I/9tHf159zVOEhJASNIcenmnnUPQMRF3odoJitnl4wxk33tvPc+aXL108+Q9v+g22D74Yw4PrvL+fCBEmg7pOyVE1mwM2Q/WGuwDCQsykoFA2MrC/fzHGDj8fW2486+Dvv/6vNr3xvR/b8uaXj81P/RM7Bi5sbem7vXnx4TGeMdTHdTEgupRKyWFASEAQWgMZRsZH7Yndb7e+SeKaYx1qqrm87bC0+ov4YsC+O/DLYy08Ms+U55nK1GFqRKTSuPrwAT1r2SUbb5TWXN+DJ6SNIwc/kR5XdvCYwQE0SqmMxhRNVnaByTZGY9Q3Vp7hH8Ejd1xzp+A+e+zBwjSO87OgpQRSoSp7IVVVgoxqd0QvuHdwpPwBBm7fR8xrPp+oca86CSVQN61cs/fq8IyipWcP5zhjqA8ZKUeSrLYFgiEyooGMfYxsGMDQYTe01TGBOcFIRAQ0PCp6gJclOmWHXXaRhglfYhjqdvSsrVv16+2rJh93J3Uw9Sb0fRhf+PgFDn+kN/phorPbnXMK7Ufg0SJSmsTA8GXPecGz7pVzxOq3fnBV67P//odsHXi1Lxhe3+0bROkB6gip04UxwQKg2sCWEAxEBBVpgBNyEjDQgywOlBxeBG80H+JTo28u99/xe+ve/cn181P/BC8k2zO5ZINd3shwU1EgofInRgIkorozBbvDTWW54cxD23Ce+92vP3JHa8HT8YXla/zD7rqy43AYB4KpgQQOZPJgOP/wFl2EQ7cP9DKF4rs6ffQQn5JRyzMoMSGYo9Ep0ZwoNGmG761bi3/ve0J++d3pZEiw4kZfU3Z0+lAD/Q5a21mWEUCAIcLcyNJR9GW6dXB5eeN8cfAkCNDYu2752Jb8SXv36Dn9gRsHcuUpQWXJKZRoq/TSAMHcFBmVK/fALAUxUSkJhRILuDlFBQMDGSnG6ChioW5eoGsdlkz0BQPMUskn7djMF7a+271AQnaiLsAmqaGJ8acxhpWKGVxKmDNYyyqrJSEDVHRFhi0857xL3kweNw638qNfWBP3bn0tOp3fwtDwiDf74CCjqCh6hCQkVH4ts7zFRVQC1ObG4AAgB5gcqd0xMYAjC2AjIyu9M/FK3HjxH536sS9sAjm/Ak4UFC1g8DG+vdHkDzulxkkYDZYSXSBgDHCACdYXNVR0/Txcs2rlPaNv29rDK1rf7G/wc63EXQUYQmCeHJlEDeYYGevo8d2bubq+7/HQLn9EKvDQvow0sGxmRBaUt4WiE3D18DJ8Ck/tfJ/ccg+NJKsb4+N2mshVWQZ4CYNXG0/Zy/WTBGHf0AiuwgX53vmZ8CAHaAkRt/O8sd38pYEBbLQM6pQsKZWEIg05wQwJhgJi4V100GXhXZQUwSBjTqNVwQVimtYbgpPBg1kKZJnLOrlicqRBqi9PeNzoVvsFXLl63Ym6AOmD//IE98Zz1DdgnoqqVTs2jqkNyp7saP0wN9GDSjMwM6DVSsoan2//6i9ed9zB+cubFzduvPYPypj/fxheNqLQhBXwTBKRKCaTGQUDhdr3sIeDe/1IJiYTHKBDUURMBiWoTEhZE2HR0mGa/VL6xjfevPFv/v0h80vgRI5tE6esLi4uC94MABmRISElydFAMzXQVxZoNUhNlHzC4bH4qLkkG3zIvonVj05fKU2XTbU1IcAR4YVJTQPNcMbEvvI8CQHfWLe61eKFfRGLYqQ6BnYdTIJGOzjQXKLPLPzZ+EVy19Q9J2JYddjt8erDcEpsNcRiwBSDm8rEMkKOLjx2cWNjUJcC27rzc+DBzqAv3XTKlqvw5I6wLmsglyFW+WMtIkQQ06mZCW6gm8OtB0nQUEsp39PEFAVJlsBmQGnE0OgkHrbzunChtHjovn75td/etlCbNz+HIWxinitEQ8hCdCjMKX8mmNzpqQQ7bagsd2rBom/vMps6ns+xdI8Gs//6p1/2vXf8b2RZA3mW3EFIZrNUTactmudoMyOwFtCuHiWBIkb44ECO7tTPpUu+8adr/vLDj5jPpE/MIFH2L9AdCwf0w3YXLTpT0yA6lSCkgFg4AwwWAhdM7sFZwLqBOdxI4LRs/9IluFoJ+ztdSC55pUKAACw8dAAPx45VG8fG7NyUsD6PDA4PTgWLKsZbnBzu43c3nIcr7jlzrsb4DXGlSq0IFOWCS6SqxRED6WJoFygA3Z4v8L3zms8PcoCWVvTv2VU84tAUHsPogxbAaDLWtSp3S3I7YQUCk1IsWHhSBoExwCzH6gNdPgXf7TtTum9qfLz4Y+ejbD0ZA/2e6kaTUk7GOcVnlBJkQi44x8ZFhSu6//uXLjsuOpsUBz7wZ8/h5OGXsZEvjTEkLyuEiDSXdB8MCghzqyCQehRylETGRcOGaM8IN1//5g3v+NB580vhBI3zRvYOrcSVUwX2dAqlHGImOEp0QCQECRQbQY2xwzgTm33V3PbbWydWnIrNBmwrE1qkSaLJyJChqWTn4Zbssa0xf4KAlQiiBAYydEtmSrpx9Wp9Buv8trlNy9V9B3f56UXJZRmrunRl/AaQziwoJiIWxKgNcwsebwfnb/6DHKA7tzZXHz6IJw00taKZQRBkDllFJKhCyQlMxiS4eVU1docZEAb7NJDnOm/HbeFCXLHxXmfR6z75gwXcufsXFOPGbowhCQxmFaw2x+aSFAg3gWU3Yaq9mwsWfGLXGSsPHscX5LoP/t0jcHjPi31gcL03+wq5GwCGkHlKiZLu9RU1Wf0gggCTkIUAhoAy5BmHFwLS03XDVa9f85a/PGc+kz4RY3M5dDqvb+S4qluwAzHPCaQSSYIrwGVgIyoycf3hW3im/J5tsUikeKa29ff5dXJNCh4q/2O3LMoifd3Ubjw1FfaoZoamAPM6+y4LdQb6eHFzefF9csfcrKcOYFGrtLPyXIPBSYhwQW5V8TBQeXImBW1fui7dAGybF0Z6MAO0hNC53TcVJR8+3ETTEtwLlUjmcIg9YOMEEmy8roQzmMvpZRIimfdHLp0c5aO6t3XW3SvrbwK85IuP9vHJn0PfYA7LEIIhdQsEBpfP8VuYICahPUko/bAYWf4NHEdxcN03LluOG69/aSr9MRgaKRMQwaAQrN7tBNyLYuNMBl09TA5TQpQjogrSEoLyPGBoJCHEp4edO1659lNf2DC/JO4zzOHYMLq7b7kuhXiAUjAopESUJSTRk9NyMmTAkoN7w/mYSAvm9urFnr4+bnFwCmDIDZ4IukNGLhqfwgWA1uYGFyUzIlVn2h1LTtGVOOuOg3Nc61YcyFY5sb4RmZlEQnKDCpEiKTAm9y4y3po9EreQ89S6BzmDXp1P7ONDGhErciCkLspQokMpgSbKZHQ7VrS8t76CJIOMQaitLsFJCKkvygSsmdiXnwGdfdyMjkWf+96w9u96juV9pyhkNXTuCGaQJ4tmxxYsl456JGQmodNqe9/w53e89rfm3uJqBn3uU89FUfyMDS9gSojGQMhrgztZCKHiy93bDc4cbgmyVHfTOJRKqEwItKrqGUKGkYX9AJ7Hb339t1Zfe+2i+WVxX8ehsWWnhmsZfXvbaSBjBFJ0dCpTYXgSQtPY7HRxZvcqnSLNJdHY1WkMazsME9HkSjLBkotlHtGFaTAEZEUJlLVYetlhmUXc0Dgz3XQcfp42uss3mWs1gaYAr6pBICi5wwilTsGJkQFsRn95eP6eP9gBenNc1u1qYzQNG+Eo2VbJVEcuT5LfHwdkBVgywJ2SVKpENwopi1g4Cp2J8UPDx4mb2NBXvvYspvRM9A0kwkB51fzEVHu/zu2bRNLT5JgBuoErV38d5Jw7qNa/75/PwKGDv6K8OZQsuDHIcGKvoFNwVp0FlRMMjz6hIJlY5nnA8PCARsd+LfvXj/7vC6RsfmncpyxaODO/jRlvbiV0GCALlYWVqfKFciGFqBigVVMHdSrm0DRGIpXOQw5Mpd55NSm5s+sul1X2a0kqkFSDKjiYZ3YN1oT9cw7P46cs7BzmppC4JAiQy+uTJwEgjyiKBEnYHTPeBuyad+x+UAM0gdFbymVTU1gXIjMJgsstIMqUlSYJcPoJPubUCtLyanJIQCpRWGIni+xvR56G3dmy44lrG973b5s4vvdFHOhfjWZ/RpFBJYg0LRc615cLqWBot1rq7//C1te/bPNcP8PyXRrAVZf9rmX5Oegf7qZSgS55ef9w/KvmddbdkQGsVnIlFFx3IirPnX2DC3To8Ev2vfPdT0MI86vjPo2BsYF+XVtKB7oJCBUCyChVki2QI8AsYunhSZwBrJ5TPcUGy4kYMZa8dlczEi4XoMrJAqTTBcCNllyHwkL9EMjmHkT3NxelKazPgCYdpdySiMoyRaBLaHXMA7RjcEnn9nl448EO0AIm9tkIEkeauYqSpIxmmRrI0XDS5LWz8f2RkVRac1FmGQF3V8oayqyhU4q9HJnzu0qWbrjmqaAel4aGUIRICmJZOpCqcxyImjV4j5+KZUlm4Rpc8Lj/htncNC5INP/mrU9A6j4dzf6MiVnOCMIthBNrEVkVBgmrG2qqXS5UwVnEdMiWu3fLYP1DBULjTNuy7aXr3vHXD5tfHvcli76iGFqqm5oN3l44AqRgIM0YUZnzOAjkDTXb4zwVP9DiOZ3a+vtaRk7W/pguQzDCzAFV4ZoEDYGhJCyBY0MLws65UusA4MBBLOh0sSInqFSBYrKKHmsAkABI3aEhbG2smFeue9ADtAQTOWxETkMnSVCs+JxVQa0+PNc79wmd6AkwVwoVk5oiQ5loAUIEhlqjWDDXwLj2De96GDtTL0Jf33BpBlBIKgkzVpxh9Fxfj/xVzXq6+qIgEnxqorDIb7df9PPXzJVa95Crty7U3gO/6DHbgEafkQQlgfQTvb9RrAK08wjKXfUfVX+uiog0QklqaHDEwfAk3nDTy9b+5X+umF8i935kD+nbZQ3e2E2YYkCgMaA2gld1exjJaMCqfTuylXPBofs13o2GdoKCkZnBzaBQNX6RFapVkV1NAIPGm6k4MHcEEMRhrUwFlstlnphYlaoFkiTkYOoSh/sHeAs2zvttPvgZNJb3pdwWigqdDgGhAIGUWFiHrSgTyOhQEuViz2GkerjAe/MA3OhuLJWso3Zwd0QPyVQysYiO/skpWzwXdtjKL/3nYhvd/fsYGX6UN/sRlBC8AALhIRKICG7VcYEOqz0GJQOdMq/UPZ1e+ceVJdDtXJX62h/dQ07OcfaHsU9/9hnWwbPD4CJzy+oEV3XafmIx6Ko9U9OQuii4pbp42HveIDPSSDOjYhZ80aIm8vDccOsP/hfe+PU4v0zu5Vhy4x40/dJ2B7thyLsNb5Ql2kgqjTSIjAb1RyzjPp0NLO+/x9fcg8nc0pgZLQtohkDJaAwIFfKILpMKS3I4PG9gAhf6cQTRszNN8vQsx0gAOoKcEQ1zc1Q+n1Z25e2g7WHErwO2zHcPPvgBGnAqMJChhoV7+SYJQW5mMpGB9SnohAQYN4FwgRRpDsAdlBhCJUITHQrudx/ZLpJi9l/f/RlNTjxDMav9t1mBgtPR/c4deoTD4OgpMsEMSg4ruq7W5ARHFvzX9rf97VVz/T7r/u0ba7Djtp9XDMMKWWLNHxGPpz/wxKDSR2PUACsb6d4/NRvDGj/4GxsOXPykE3hL/6cNnbLCdgbDwdJJF12Su6jK/lsJUCgDFkyZrcTt2T3yofG0Pe1uaftaLR4oC0x2OkzJlSiESEUz5IrMaVWpwQHgjrnL52L3gazd1iJ3NNkz5ayr1xIIoyVB/Rm3D6zM9s3jzydFgK4IGhRIKETRjKBRvdyPCjDZiV3JVcGbUkBgVDSSrJpjzCKCC7Lg98ic2Pq2Dz4CYxO/jWb/otlaGnededYXxwXCAZLOSgcjWlZyakrotDdrw5mfmTNPWSKvvvgiFK2L2GyUNXO80jiqM3XowWoUqTcKl5tKAYIaTcdA80y19/3exnd/+LT5pXLvpnC2jrubue7olOgwsQAh1RrpKlEgMCGgOZV8Le6wudDtZP1pcyr13YNj2HJ4Urd1E7Z1Ck4qgQzMzBBhVc8ijrcz4Yrm0PiELYNA0NRLwVQtGTkVPCIN9PMWLCnnfQdPjgBtMtDdK6lukkZihlVphIxmdmKZdiLkgBsYYMpBBRM8RrhX8Gq7L+Ok3Q2/88wdo4u5945fQtZ3AQcWpFlA8j0Eaa92JHcRgksoPYFlCU11DyA0/3PbS37l2rl+lxVv+tAa7Nv9i+zLl6nRMLCSJKk43gTwYGapAUAAA6sWcwklQSxYQA96qt9w7a+e/caPDc4vl+Pc9ghh5cD4wBBvTcIYXUlkgJEQE1wlHcki8lJcNTHOZff4mgZf+Yy+H5z2kPQP6zb6X65aq/evXaePZUE3lG6TcjjqnrGYKiGy49mnRztpTdH1JVYx8uEGAwRIlYiiIZBsxVy3YMG20fm7fP+OOeKLe9pdX9tOsFKCu8vqsz8EmmZkfAw4gW4KPYGgHhYAqKKIOQsRSRiLUeO666w1tt/2189Sa+L5GByxwolgvMeOZkFwAlGAzCo1TwCBTJycNIeuxilrPgaynOv3yHbvfILkj0L/ABQsEkxUJcp0ZNL0wJ8YqWqjkFVbFmUwkCkEhOEFuQ7uf0Fr56VXAvrPY1ZR58fdjEPtuCi71Q/5fmW2GtGjVXV1J+HuUG4SxUUT41o6iHvIegVg6KYD2YW4JAMwAETsXX/m5K14OKQzBmNP/5aSC8HmLmAkP3vwwH9MrsmB4dyQXDKYqaJbQ4RUOpGgUR8LO+fhjZMkg6YhDfeHPe4al1hKQKg0LzmzyE98dKmanWuNLKtDrlcJQjvBXdg9eAr331X6svavP/xo7Lzl5Wz2LVbsY4g5gZlOQHc/ptdgr1fFa5nlioadYEUbak1OYNHST2x70+9tm+v32PilgyOhNfazbPYNl8GkECAg9ABfzoIZHpRMT4LoKA1I9e4VFEQ3KGskNpur4VMvWf22d54zv2SON4ve0VqwLN2WHHe43BgsQ2C0uunDBY+GTiOw2Z3i4rlMAhJiRW1PJDqYsENeYioYEsDoRKhq2lIITEhhjuvSG50u12TG4Wy6NOPELIH0rqMEeceKmHbM392TBeIQMNCHPQbsKZLKEFCIrBItA7yKeBWN+AQOB+gRBtIpuIsOMjnBToEOg27B6b5XxygSrv7Hz6yyG65/KWAPU3PAvWY4z31r8Fqms0oTArzE+GiS5Z/xC576GXDumWT67/f+lIJfiEbTxABY5SZIeK2T8WBHkQSgOhvX1QbARZRe7VB9A6ZG/vi44/bf2vDp/7d8ftkcL4Jk+5sRN5uYYDIRhCmaMbo7VEARnlsXK3DZygXH/frdZHlAiIYsGjIEWSKVKivhuY/9kw26VtAwXC0X86MjhUpMZQG34SHNyfkbe7IEaACDy9p3NHLe3i1ZlIIKKTpoJev+O4eQTCfyAExzAm7uXnrJUgkeAlgCWekY78t8C/obB44+ai26ScPx6ktfiqL8WfQNlwmVRber4FwvSlBVBhdixVqZnIjotG6KIws/cPsLLrxjrt9hxUfeuARTu5/B/sYK5c2q5yv19grBVD3qnr4HaRpU5kyEAFkPchElT2UyZDkxNBSUOr/ol1z73PlW8OMcZ2vPopw3mdCGKg8SGsmoKAbIocwstgqsG419C+/VQnaQklXEJEomTyTcAayZ44tMslEmWxkN/bQqb1CdoVRHTyCVGm82eRvOvHFeve5kCtC4YOHYokXY7o6O1z6tTlTomcwr+yqdUDdfATTC6HC4SkKepOAOG2xi99KheOuxOqSG/v5NP43J0RdhcLjhlhtcwSI9zTGfMAEhCYShkicn1e12EeLnuOaRVx7H+Rb5tbc9hCk90vsGHDSLCPRUVm8CBz2J8mnO+AM/VGmQwGGVGk4F61BkgEKI7jJ4aJoPDCzh2OEXHnjDOx8+v3SOJ9HY1lbJXSjRltT1pMRqegWaBIeCKbQcK9pFe4l0nGbOlhdFwQ4SOgS6chQolWqdrLnPqlvUX0qLY1AAhOQeQo2I91QjzTFmA2k35o1hT7IAjc0pG7BbBNxROlIMQqgATAI1IWd2tYvTWzsRnDBnZXMKF5Soim7U+1kPbgoeFKq6cTlrWsnpSHQ6CSLIMNXX5C19a7X36IC48bXvuZC79vyhsuYy5f0uIoSMqVNMmcUKl2CNu1K6E7BRPRwCPMFBS7JOC7RwKR/x2I9uefkz55w5LHQfwVTfkxWz05hFSArBKoeDynimuoC1QtM00ic5SiU4HTPqIAQVnDLR6ZSLBshYCSEJoLPSQ3H0snGpzo99Gm/Gkd9blXlW78JWJyCBgXCkQBPZa/JtDpcOPhK7d/zGhvd8eh7qOI49ULkdTIHjSpTVxpLVApDJapo9uSAUthTHS+lJHS9NSmCFVElKYNUumiDcPreXGT2IPgl90aoCZt3oYKiNb0VaEka7A9wJzJvDnlQBmkQaPrNzdd6H746XKqOBoVQZBI90km6kgpmTVhHHaF4TAmAeYB6cDsld6ulAAEBpbogMCgwgLMEBKcmZ4KggZom5KQJkAdyRn+Lfw3lx1+zPuOGfvnR6Orz/D9C38KFoLpKAiJDgLEIWrBKXlsFcsLJ0ehKRZoUvr4IiDW5GZwLTBH3i4D6N9P/j1pf/+tXHc3GH//7jZ7M79FwOLDMBRmN9Kqj0MIQAD8Gchl5PgNzhFJgbkAeUcMglJHTQKcBWh5wcJyYn6J0pEAk0JlVLMXnXBVjpQmXGQsANcNYCSZ7ElLzaoAymACig3m5rcywHqiVedyY7KAc8Cxw6RYjhudh31f+BlM8vobmNBReWB8sB7E4Fsj6yRELpJZzRsjIgyOGDxkZ2yFYB644vQGdZbDTRsJy5C7EEmsyRxSinz+1UK4Gd8bBYYNOlkiVSg+ZKiglEigqJConcW6zDrnkGx0mXQQNYzQNLlviVJG9vdaueaBYqlNh1Ah5glZu0OVwON7cEr9IEwADCGBAtelSG4AEmWjJnG+3Q0qS10QpddGOp0pJKdystVyPrZ1+KiJMdHXbZ5SOr8QNgy8Q01nv55Uv8O597BVoTz9DQYFeBcbpHrtYlqPqqa6++YJSRqu1Xq58xBBFkgAvMAgpOTZS08A08/dmfR/c4ulol4w1XP17AKsQ4N7YMkJjcawQYZbdELpTWnuzy0N4Sh/ZtVXfqK+p0/9MnJv+bh8cu56EDu2z0AEIxaWApRYfkAQlkjUNRNm0BKTN6MJtu/04pVbncXI7qBoRI5Pmw793zovWv+7PHzLuwzHGEVDj9cIJKFyNIBMIhTYc6M+VF1waAbceXnS7oJo/olK5OKtExZ1E1lSEaIYwNzyVIh8YCLVLyfjnrJhWRYKme15XA/iZaC4B5/Y0HaBwX1kXuaOm2dT8YGdO3ptpclWVYZMYAyeUs3WQUHe6uHo4AUmKguZFgMA91/KnyO4lBShWgXR3m3Rg8KNKY4EqIGiqN+USB8Zbx6k2r02ewfv3N5DYHgE1So3jNG3+DqXi+hkcyD6gOZPK68MVpFKFC0wQ30nst1rWYUNWkASQKFglOTmbe6VxtZ572/q1PetSe47lWG7/0iSU+dvjxyIcGxSjgntttPRVGC4kViUpZIffxQ2BZbLa+wU/5+uVfLc96yA0LFq7oTHzv6iwOpcV+YM9ZOLz3id4efwbbU2eHwUEpRtGt0saTAA81ZbDmKrIiYcXk1S3SbEzq7jYQR5JC6Ot3ddrncd/+39r4hvffcOubf2fv/FK6pyBadrMs7uxOoZPg/axhjQqQoFMiwbxbYjlwdlPafA/Gw2cMAGMNIC+xx5bA1ExdCYFlqL3nDIjKOYBzuiPSphqaCwL215UWAFjaBfqEqd3Lo3F1iMgJeHI3GY2UW1LhRAaQg/0YX7A+m9d/PhkDNABg/ba9y/et/urOm8OZbedFAzkaTEie1FWB0gJCdZgHUmU1CbiSYDBzq4XUgIRU90OYB0UzBPcqeoqiRwZKNJojILYdqQu7bXixvth80tTl5DerLENfj+WrXvlzHO++TEODC1Oz4cnE3AAVXufL7DmEVzCGVezOinhHWI9Ox4qvR6NYlEJrYtKGBz669RWv+M7x0OpAQt+68jwlnGONPsloc8pRQySAiiRdesL4hMvil7hp3fvjq3/vG1vIDgDMopAcArDlbOmLk3/7t5/Q9Vt+GxPjz7Q+LWbeVztgWI1H93Q/rBLurouSx5X/alo7mlywmDp08Fm+f/uV6/7x6+/b9qtPns+q7m4MNcaZY7sck04OEaBJJRNqdXVGGrKyq7N3f3Tq/+um9R1IxrKnnyib3QKmZjtantMKTQSmU7xjZ2S5NVGbeFqNaFnUpt0fKX81JSULcLF0+JDDKuHJwMkSnPIsywenWnp4DMqDWHYdsSSYw0rK3RxwQM0+jgEj8+7dJ2uAJuFSsXngQPjigV1axcgz+owxCmVyVbhvJqthDcGZkiS6EmSVtp1AevWvnsmcpDtIg4fEsqRMSYgEoit2oanJxN3K9bW1Z4evkfsm6oDB9W94y1O0b/KPbWTRKUWeoSQMSkjJEWZqNIBZJauhJNUktx6sIUclhBSApBJRyTE1XiLP/8t/8if/Zc4dgz0kaNu2Pv+Ldz8VMa71LEPpYpxDJFQIcE8Mji7GDruSvogLn/Cmrb/8C1fhj37/Ln9vM9kFcMkpN41t6fvX912mvTtfoUZ3NfuHmAzR0WvWZy11bUAdpBktzJ0bmZiFoG6ZGLNcNjQwjIP7fwebv7EZwH/PL6e7wRLDtva2/1y/m8Rkslob2lkwqbb4A6LJSvC01hQ2VM5SNDg5s8HOGi2gMwmx5GgA8tCH5f2ZolftRWWS5AEewE1lFxuS06yo+vgJKCXWstSAQWmSKgog649syFHQiGCAl6rKyAJKqBsCJoAr5gP0SZtBAwD2TC19xplfGvnvtm+7A788FXHGQFBmOa2sVWNFmYEyUxeFSa4yEdMMBspNAXBnFdfVUyqGM5lFuGJkajvY7XJX3s+vbnp4+jhP31rVpI1Y//a3Pwp7D72OA4seoqwfZoZK2dlroaOq/KyehlPd/TgtIQKCMi+9ZMhj1Q2TEthpm1rta9LDH/aB25/5zF3HfVGvvHItOu2f5MCChocgpLmxD+tZL06NRbRaV4ezzn7nrS98zlVz1ZreffrwPkgfXPu6tx/ijq0vB3GODQ1Gd8BCgNzBqv0XXh0h4HPukqmLup4YGaEyUVkD7B9Yy0P7XrrmvX974+0vf/Et80vqLg8fWNT0fTtlLRdjMHQrhX14AmnmDoMFYiD2MUx3SB2hxcVZxSPRHPKS/ZIYGgyQIpxFNYkMpMuERrOBxkymQsAgT5iWQAeA5CgNSpEknGZwL8lgqKEYAiox3gh+CPMUuwduY783v1S1mt5wIF/V+q9VQ/73qdD3DxUsuwYzQwtAIVCJCoXQMKuTNlYkIBDyUPdnlChVogiuMidlpr5GhjxmaLYL5BNTuKOZ4Ytrz+j+B04b3FK19RnWvurXLsBNN7y+ZHicDy9OqDl0watHLwqr1nSq0ZNanAgzxUO4QhbdUQKpo0ZZCBMTB21g+EO3v+T/u2SuwXHmihr8+1c+ChY3qtHvDtDmWEgzCFFeotPap+Hm36159Uu+d9zvT6btb33NRy0bfAsmx7ewNelRRSkvBDhCrXI1/Ylqp5W5hejq50yVDKtAaGBAaORPCLfe/HsrPnP5kvkldZcXD6GLQ42MU3WrNpLDjji8VC0mXiS0ixKTRcJkmWz6UZSYfpQlWg6WVRsCkBJSWXkTlkqWQqkUHHLIu6WmipITReJEUWKiW2CydEyUhSbLQhOdLiaVUDQqBYfqPyRDT/WAzERakXA4lDwwH6BP0gBdNb1dNJ1186F7JvsfWnxz+TL+P0R84fCktk9MotvpoATYAVHKAIU6OTYJZpJJCoDLRMgzAjTkJX3AA2w8CaMFJwvwuoUL9ZFV5+Pf8oftvJ7c3EUIWP2utz7S9vgbkY08xYZHWJSdmrFRl5rrI6FmPWbm1LR6fU1rSxXnzQvEsix5aKwFa/5T+Klnf+x4TGBnUIAUeWj0QubNBcoyyUvYHPWjQlLC2Kgxy79YPPunPvbN44RWZi10f8TT3vV5Do78CcYnb+DY4cDUrdLnmnYd6mzK59z/TvRIeFUHpFeNwKEh9A8Noiif0/jep5+Dj31s3szwLkbzFLb6ck2RggsVelGZfFdmNy4BtDy5ZVLIpJC5zzzq53IpwKluQqcEk5vJKRdUSpU5bUhQcCAKbDiYu4c8echc1ijBRonQcIQ8IfQ5LK+AFkiqpEUFmkNGCFHRDSbhQJH5vvk7eZJCHJVu0DePwJ941q798uVfbV7at+3QjXiyt/UTRYF1hWmkkbOEgSkBIdS6RAZZZQBbtSvBYqUmjZgItVwT7YK3DwT8YGSpf2fBs4pvkndMW/aset9rTovX3PbyFBf8jC1alSyUHosJAzKqB2P0Gj4QIBoEn2aI9BQ5RMIFWCBgycxdnGqV3tWXseFR79zyzMeM3ZsLuumvPrSunGo9FEuGUZSy4BLhlM1hL2x3hI7fqlM3fOSOpz71wH25sR9/PhOkT67/w7cu1uju17DorkEzT5DiNNrDozeve0oCQ2Urw7IS4y5VIoWofBBs+inas+/XN3zz4ttuI748n2MdYyzMUmQqiwTCmCglGgMoJACR9eWtGPN1p9HM8cs4PbEJKiXRIxFJRVjlbBECZI7MwOQQRRpCVXKAAZSm+fEVndO81yPFhJQMtb5o7eYtSMbMRUgcy/q6e+c50Cc9Bn3k0Y3cMynhmuVx7V5McPveHbrgYMvOniqxKpqG84xRUgykEQqqVO5Z91GnlFSUJcc8aBdzXLd0ES5ZusIvw6O37yBR1Ok7N/75ezf55Vf9McLAc7VwuaaEkJelZ8G8lxRyWhWupxGn6b8JggwwmOReHfYroNqt7BjanVu15uw/3/7m599rI8xyy9YLYHa6Z7kXZcEYgkMWjrpkVUt1EsysCuCEMDlGM32x+KVfvhx//PL7fnfJVEr/El79hgEc3vd6BBvxRr/ggeYE3SWKc0NgZtxfqkxaAEFaSCKj8iYV8gtU6OUr3/LOG+54/R/cPr+8jp4cU16i0SqTvC+CXSCWdd4SgMpfBRJmzxYeA+MiJJkiEIweK2SkQhGF6qTqUnCCVevT9Fn5CGVbrxyLqmDd61OASXSjkJBYwgALYFkqmWMcnTSvwfEjFaBn4dLA9l3S2f+1DJNfW/hdnrb7dpyfSp2uAhsSuagsMUQodwEe6IFoRepglvN2EtsaQ7hm6VP8avQP7Sc3H9EVsuEDn3mI7xp9tWeLn2/DI1EhIUMCBXNkVavskbGkF1Lq56zi/1rNAJVJIl1JVnSIqYn9Ghr8++1v/Z3L8LaX3KtrsOIz6senXvkMDI4sSDGgaQJLD4JVtjNIABK8OjdWMqapknM1puDl+G5l4/+9Y93CgyfqvuwgWyt2Xv43jbf87RqfGvs15PmgmIOpXptRtXHBHKI0HQG187kRzBGIsmJOmpGLlxGdzrOynbteue597/uzbS972e7jxtB/nMeKLI1f5WMOpEEiN4KidQM8UIQqpUYBHmfBiqww6yOpNrF2iK0aSaY9gGqn4B47A1KN5XG6iV/s/dlmidXBSAEWXVVja0KKCV0lZDCw6yr6yUPo2jyD40cxQM8E6s1dAF0Q35cv34xbBgY6t2KEU2lwcpTDo21YOWml9Xu5sA/tBcs4hXU+hrPiFLBmcprfPDNDue5PP3SGrvzGqwQ910YWyC1UB+6e1NZsbPnuPpsMKBISnbQIpISQypLjE230DX3MfvHX/x/uLe4LoO+b79zo5dTDkC/GXRiET3OPXQ6LuRedtuWBJdvtYEODX2tcsOz7+NCJDWq7Vj1iauNnP/sB//KX12N88tk22IACCRkJJMDniBvrTldas5KyqtUidxzc/SLetPWOdbf6h7Zt4OH5ZVaPBUHNzMemJjFVEkN5gBcJuVXc91IuJWPlfjY71xWPOuVoFvbBWXfA69ujI3+UOBLGkuqEatZbJFGghRKKGfIIREGhTIztFrJO4v6hPu3HGf3zJrE/ygH6aOgDwCSAvdMr+25jz61H/tWItf/2H4/ljutfIfhPsn8o8xgr78paprMnp685nNM9CUR0UOZIyujExGEhhc/4qU965/bHnrrnXn9fEj616xwEnspY+5x7zWBlL3epA5xQKbUHJyOlTjv4ZPsAV6763A2//OoD98ftuPVnf/bmjW9731/7tpvWsz35UPUPICXCavbcve3Y1rTAU9XEQpJauLAfExO/rg+948DZ0r/WPO35gWZrMJ/8/qRzxYEJrImByYI8KyklpU6w5HTLyKoNtPJ7611fzvZG4VH4dO9ZHgMSkQFH+KpY/buznisC0ZZS1mXZyJBHMgSHKykpwGPgjtjwy3HFton5+/jAjZNXSIGGNb//5gsDJv8kTbaeYM0Bon+4KMvUYDCYEgypKnqQPArmvYsIbYAFFd5hNDmnxgtOtS/mykf88W1v/pXL7svHPe+LXxwY+4/PvBeN5i9jwaJIEeiWVUUUJgnw6KxEiggHURgRTQijh6FW+eX4Cy/5tVuecdr9h91awPqXvvo3UUy8iUMLVnjWD4iinOC9O7mqdwavHWpCCEjwUmOHY5zsXGdLV7/hgne8+tMfvzeMmB/DoV3LB7Arrpw6jEVo5uoPpaNlCQWAfqAIsqw4xi+G+7kwF0MYVanmrjDeCGWGldZAAaBNx6CIGCZw/qLbyCuK+bv445BB34exSWqkV73vqb7r5jdi0cAjbMGSIjlj2U2NvJG7UmE9aKMqcfFuEltOZ3eVLpIYRbeJMcPkxK1ct+kdt73hl7+PN//KffrMh35w3foAfwz6+sxhCK46vWTPx3kW1AKYWZX9qwS6rYKWf+uWp2/aeb9eWE+IL3j2v5Uf+dj5Pjn+KxgKTQ8NKaUQw33bq6czaQClW4xDi9so952V9m1/xff+/O/2Qfou5oM0uGLPJICbT8bUiJw1TXksdOu2+Yj5AA872T7Q8HevXZTe+O5f99Hb38EFg49AcwBCzGAZY4xQSmZWO3LXj2NR2KaD8qw/u0q4FyXbk6XGJ7ahMfjB297wyq8dl87GXe10Bw4/FFljpWdNSw7IqzaxWu6DNOPMzK+aQ+iO4AlKxTYtWvrVitxy/44tj3nMmB7x2A+rW1zmY4eMKp1WSZPOftxVED7Wz/WyaLOKoJVbLopNjYwk9DceEW+59nXrPvr58xDmKdJHBLyT7CG/m883P+YD9Kb//s/VC//v+1+lXTe+joM8Ow02cGQppNIqZs8iioR412e/2ZUVIxEMKXbGxYnD+31o0XviB/7iQyciq1snNX1i9InK8iFHqHQvULlkq1ctpNdi+aw52EJGc0y2ZHm8PGxYvPmBus6PetEvXBM2nPEua7dv8fFDwcKJxYhZJtIBhcxsaChX5JPt2195zbq/+vRZkOb1SefH/PiRCtBSWPfuf35s+amL/wwt/DaaC5epMVwImSrqplfC9EhQz5dlulvQarH5I9e9GWF1I627I7nA1lTA6IF9GB5+79ATXvDhnjrcff74f/evK5DK8xHzKCfMDU4i8UiH8CpA9zYPA90d7XbH+/ouv/U3f3P8gbrcHyeTv+alX+HAyL/Y5OQEWq3GiUwNheQwV3IPHhvUwFCmVD6bm7/12tX//qVzYDa/8o6Y/qC0uk+6IJMuiqoISnN52FGPYz1/nM+ta0qIR7BI5seDNh50DPq8L35xYOz1f/os3737FcmyR4clq4syRLVb7ay/2SipFEWvBUB65qo1ZU49kQ/gyDJ13Uwo0OWQAIsGTXXHPWt8ePJd7/ibreSJqUaTsKu+dx6g1R6iTJEmINGQLNVGAahbAADIJVa0VxSlAbadazdejhAeUH7pNrK94jNf/qfG5/7rLBXF89DoD0eece/9cBRGVpbvLoKNPmCBmQ4eeH785uc6a9/xT2/d/ocvmgc0AUgXxcOX3HZeu8Xzh/YfWJwOH8DkwPqK+JgABADuVDWVenJHFEx2VEdfD0BKx0rD/Bhp2eznEmSUxxEmhg37hwf9OmnJdfNFwf+pAdoC1r7jgxtGP/G5F6PsvsD6hlZxYMRLWAZK/f25PHWizeoI7EmEznDCZgAyr/UhUBcDnVVLRaCl2O2A3c6Y8r6PxKde9IGD5NgJ+x7f/36GD//9Rcj7ljiCQqW0DMIR1Gvt6jkEEmBdjVNCak8qiFcVT/mZH8Jf8oDfgl0/+7Tt697yl3/LndvPRHvqfOUNJdIMJnilRpnqqx/EWSeXe7i1MXNHskpwwuEkQLOwYEELBw4/lzdcFTd89Kq33faCh970Pxnf1OG1C6f+89YL9xyw5zrxsK4w3Aeksn00hd7gs+JqHYBr05TZMfauzjRHc9frF5gdCEqVFItWi2gnHB4Hrhjcuu8L2rX8G3Vhc378TwnQZ1+rfOo/3/9Tuvm6lyLyIgwvzpD3wRKQp9IBMgUnA8Fk0zMp6OgZpro7DzNBXGWFVFcefEJRJo4emqLx4/GJT37Hlp/92T0n8ruccdVVSzshf6z6Rxq0DFQCWFYB2nsfXRVIYxHmoWZvFMnL8a4YLt5x7tqDD06EELa97ve+ue7Ff/C3HD38eixauFTNPqo00Cu1umSovQt7kq1pLq9rhpn7BgmVyKk1Nbw4sd19oa795vD6f/nqH2194VNu/B8KawRcYaePHcavDAU8Cg2odFgKitExx6PMHHa33hw8QjXvzr8eAnITsgSkfmCFd/iUyUkML72tsYvElfMNoQ9SHvuAvlswbHzPB0+b+JuXvUbbrvsrZnYRBwZCYYYy9XCAYCKZalvhY5WUdMTzNQqd4IQhMaCEIYDKOt3EgwdKxPjJ8qee+edbXvQLO070V2pfd90ZSGk1swirOxx7nxE9p5ZZ6KxTlXNLKiyEsLNcsezqB3UGkNKzf/ffFbP/5uRYGYquHCUtVqomUaopuAlz1r07xo8RIM2MWZ7QyBMO7fkZfuu/3rHujW9/EqT/gaD0pnjbzX764RKbYpODKUMf+pQ8sAqqXjuT3dcHZkk8cpbk41HPJQPLHJYaaoQ+DGYDWNimrd+51Ta5nz1vDvzjnkFvukmN8h/e9XS//vrfMrMncMnwYApZ4SKzrK9M7TLIAjELDlAdpO/ZzE+AV65/RRWcwVYbGD3cocWP4YIn/tntz3nm/SImb2Nj56DRv8hBJCVQjqpnxqYDdc+w1SmQgimJ3a5BdpOtXHnzgz0Jtv/0ukPr3vvhD+iaK84Ik2MXcmDEvfIzqIBPpukNca6Vo2k9bs463lCU1GAj7yCLJhZP5Z69S9a+4b3v3i59Fv+TOg6/cygfPzS4OBdiHtQpkkximboKwVk+0AkrCRI0CzKy8hAtHQOdCQ4Bk/NV3RMWMAzrvpqa+t4HV/Kybz8K7dbowOD5X9388Td3H5wALYVVf/6PG4u/fv0vsDP5wpQ1zuLIMEoKhGVBJm+XMbISje5pOwT1jsY8OhO7899JpEATDRkTQtFNGB8/wBg+kR7/5D/f/qKfve1++m6Z/+ZvPYQhy4syiVbp0PTOpzb7KFmrtPewcrXbXTYGvr/9N39zP1784gd93mx7xYt/sP7lr30/xvYvQ8zWq9nfEOvNrj7c3Jeg4XLGECvHcaApM2FoUQvjhx5ne29dvO4P37AO//jJf9j2qz9/+H/EQj3NtGSLJlqTnFCB4QBmSAzJxWA4oYRx54xFbO/vwMxzDiC4aCVIA6xSJC3yqImRYT+MeULHfQ7KGz75f5f71VsWYSp/DD/xxkfx8O0PQTG+jsjevHnvN/xByaCX7tFg88/e/WTbecdvKKUn++DgIPv6PQEmJSgJgaAheN1zjF4hympGgfMu5ZCUUmKgyWEsaGgEK2xikpoc24vMPlb+/C/8xe1Pu/CO++1U8InPLy+tcRqyPLiEWDsNHQkBsurQUq9Y42AqxaIYQ9/QVSBPjip5Suic8YjP5t//2tmYnPwdZlmurKmuu+UMosR7s0578ishxMqELLCidQFAmQZsaEHHW4fP4OSh1+KqS9af8n+/+q7dv/SUbT/2i3bZ0u7w6slbulu0daLggpChP5gzJ+RCPiNqPqsQyJnnesviaGi5MgqeQYxVCy35LNxp9olu1jy1UC28shA77YKTzHXT4nN5C7C+BLbNB9rjS95s9RcvWZDfdPlZ2rbtUf75rz8ORToPzYXLETiEwb4C+fLL0uqN38WbX1ve3fq5X7LmdW962yM5Nv48tTrPY7O5Ss0Bk8W6T6HiMtv0UZg1WFbjswJ61vGJdkSANhJlUdbqiAJhKRmDQmTWmkw4MLqH1N/jl17w/tt+8rF77s97sO5P//SZ3LbnHzCyYHkZG/XEL2u2SajhgQrW8CSkYKA54tSE49DhH6RzH/+/drzyRVtOpnm14f9ds9y/9a9vY0z/B8ML87bLGszEUoI5Zfc8Z47+kdl1BJ/1XEg1ORwJSIVjotVS1v9JnnL23239o1/89ono8Dx51y+I7WtWjP3AnrFrH59aGNYBGI5kyJLP0GVmHyE581xPje7IAK06QB952HHc83UMlBWOkIwtJ9t50C0r1uLjQ08uv0TuaM1H3HvGiPC1r8U13//+unj7HWd7lj2E7fYjkNJ5MFuLLAbkffDGgFHJOb4fyPO/iu985x/dXT/GCQ/QKz9x6eL825/6BUyNvUzN5jmpOQCzBigD3as8khWNuTdtnKofMxMtCDARXnsK9hqkIcjLVBWdqtRUIp2pCDp8+CDy/ndNnXvBX+176fPvd9Wtdb/7e3/MFN+q4YVSCFZ2u4iZKUE0DzX/uVZ5g6GEI1iCjR8SEj649f3v/t2TUZ9i7Xs/dTZ/+PUPWH9+kYZGkpc0KyREUeGede94RNJ3ZKCerlARYBKql6vrDglddlvBHZdreOGH/bzHfWLH8x938Mc6SI+uXVBsDqftPaj1nY6WpAJ57pyb/uud8T/N6eeOtakGeCfBOkC7b5gHVq7CtuxhfdeTm+fV6+5iXCTFm9/+vpHmtpsXCY1HCd2HwbsPReCZyPLlaDSCYkNgligCCSFFYyinqPGDN/O0U39j6ytf+c17OoGekLHx8ltG8OlPX5h23/FCefspHBpYgpEFqVOkEBSQuatq5wMQKg6W6NOY2PSi1cwxzHTkQq88BAWV7jRzQU7SMT6WY2L0Fi1f+cHsKc/4+3trV3U8Y/lV/zLQ98Hv/TUGFv9y2ehDNGNZdMBAuhHmAcEJmCNJddNGUfkTjh8excii12x7x598EH4y6gcR6//gbU/Tod1/jqHBs9nsq90FQNk9Txlxlq+NAHh932mcHaRr8xApqcLvQ2CCA+1JhKmJXWD2Hzj9zA/f9vJf/+GPfTaNiwKwz4BuEyjmVpQbPQbHaeSo6zR6HK31IyvbQFECV3h9G+fF+WdHShdXXr9zUfPKq1eWN15zejh48HxvTZ3OstiIvuZqZPkSD5axkQHNPpSVYRGsACyBEApYAkYPOVR8oHzDq1+7Y+3a1v0boM2w9p3vfTjvuP356eDhF8TBpWuQ95VOWIlkIeQOc5uBxSpiprlN6yP3SoFVe13PB6XqHDRoVtAG4JInJbog0inPNTl1o4+NvV1//sGP7VjLB+Q4tu7Vv7geu/v/RUvXPaEIGQKFCLqYrDRDSAGhhjjcBJUuegkqge2x23TmWb+27WW/842TVolGsvWvfc8vaWzXW9jfXIcsT6pRqbkE6B4DhAJUH9lJGKwK0tVUEAClOseLTqJwRx6YrDMV0sR4x3K7BH3le/w8fWv7//ngoflIMT8eyHGBlO3/p8sW255L1/r+w2dj8tBj4el80tYVxsXWaGahkcMRHUYjCZJIKVUu27Qqt3BADmfqCIcPb9Xw0t/Y9u43fv2e3v8+FQnPuPjiodYnv/J8u/6m30LG88OixVnKB6VSIdI8E929JGtditrtchb5mtPP9YSEOO17V2daVsEDSoJgVcENpdO7jomJiEbjCmw6+223/+Evf/qBUIObDkL7m6vMstUIQXkWkIqCzl7m30NbK7zdRJQCGYJQdCBpZ7H6lFtOapkw0iev1Sf6P/zG0zR2+HcxNDCoOCDISBPkDoIOVmQVTZ+x67/pCMijp+k3fRoSZ+/MvdKqkFuQl6Wx0ZcsyzJ02k/i/gMb+K346XUf+MePDvz2r1w5bwAwP+6XYQSSZ6uvu30ofOGT63jTzacf+O1XPcqAc71or6dxMWLeRF9fpmaTIcuCGzFVJkTQggOUg5CCgy45kKqlEM0QAd9/OJmKS8PDzr1uron7vQLEV731refFPQd/HUX6JfQPLmSjr/L984RjtirNemaubypKCYlKQBYaSA6Y5CzazonDLXS6X04r17zn9j9/w7eRHkCowAzrfudVv8Oi+04tXNh3T3YkFFFKsJyysf1Q2X5/9r4P/MGJEmu6P8fqd31sUbz+a3+ihv1vDS4bcTYZKEguTyViCJUH9awuiErc6oRthYA8YWIyoCiuRNb/sU7/4Ed3/dmrb/9xhj3mx/2egABmuODSS7NDmzcv9B0HNmjiwFkodTaL7pkqivUsyvVoDg6p2Q8zSKCDNn2KnE1ekCryTCXoNkvaoYQDSgzMgFLaccMOX5S/5Pa//r+fvX8CtBQ3/uEfPzodOvgqhviTGBzpR1+/XKDV/iYn7pStSsohGFXBlG5F2zQxPoa879/S6Q/7ix0vff4DzoJYvX17X3zXX72fjL/qfYNz2WnqKmcCD+wdh2V/uPUD7/7bH5W5vPbTX9xgX/jsnyI0n8ehJUVZdhuMGZIn5r3uyXpSenXOObGnFXcnkjA5RbQmWzBcisWn/BsXb/rmbX/0wptQlvMBZ37cc0B2j5suvbmfN1w11G2Nnobx0bN4x86HYGrqTMlWI2YLGPMBxqxfMcIDHQq0EEljbQWpYyeZ3jtH+hGhW14lLKC10RpvoL3no37Ripdu/z9/Nie47vhWkpRtfMUfPc/Hxl+GvsbDNTAYSxrBivQWaTixKoUUGJW8S6UOY9ERO62dWrDw79NTfunvdvzkGTsfjHu9+l3vWhVv2/Fx9A88RqHJucwNElKnRR08cDOWrH7Rtj9/3fd+lCb3uj/9u4dx+01/AcNPKG8Aff2URZfLrJaDBVKNX9Qqgycog1YqKwJZiCXdo3ULemtqjAjfYdb/38XAqd/Y8acvvOG+GP7Ojx+zYEzDRamMt33iE0txx/4Vdmh8NcbGT9fY6OksijUayDdajCu9TAOMkc7YZYjR8swSgpdeKblHAqEujLv7bNjuTgG6YgzXuu9epaoeSCkpFGWJsbGORvLf3PbOd350rm73c8egpbD+9171Uz4+9koMDj/chxegJMDkCAACqZS82mlOWAbtlHcYVXY1MUoU7Wu4duV7Jl//pk/tO1FyofcG4Tic1qPorhJH0lyuoZAgJTAVQshuTcuX3/QjNeElbPvj3/zBur/857dq82X9TN3zmMVmyhicAZIhVC05M8p9J261wUKQAyzFjNZAmecIsTHAyYmna3z/4+PU4e+vf8WWL+uNf/7FcOFzb7v1qaeOzkep/2FD4hnfuWFw6rpLl3FsbF2YOLxy6++9ahMnJh8mT6ch5AsU4hDzLKrRjMqDpSzSGB2kkBQq2oqBokXUDkFwuFJtgn031nq1fbVgCBCU3GUGVkUVstvOBF7cOf+i70J/cRyzf67H3D96ywW2a9u71T/4BC1a6h2YIRVoyKodw7JKawLphAYGFF1nuzVGpW/ovPPfvfV3/r9vwe9lLdAMR4jFF0X1/bOsSvy7BWddE15wVBp4Rb1Xrv/9d/ySj+98jy1eMqwQ5pAqOuSFWBRd5MP/5G9/zVsMOAgAGaAtlRLRdA/HSYutWsC6P/nLJ/OW6/4EzYFHa8FiS6FhyQXzEpFwqqBgJE+cfANVTYUEwEKUJyfcFQylUuEs21FFO6HduY0h/64vWfV5bnrkt7f9xtN2o5yXM/5xDMZnA9noJz6xLG7ftwaHD6zjvj1noNNej6y5DpathhcLARtEzIlGTlkMChkRAys6r5PySmgSBOSEzzBEe1SGIzowa4bGsSzh6JWliEwICVChUub0XMG86zx0+BCHVrx267vf9LdIxYkN0Kf+wyfXlJdf/Bf04mcxPJJ3s9xIQ1Y6UHgCCGWNkEgYirvkyx/3cEnuoxayq7B09SfJsFk3XR2kInifhRiGgZTDAEvWah6dfbPsZEe8XrPZB1oTVvnOVy0uZfR2twkjKQWQtALmYs6BmCvUALIDKAoT8snQSg9P1E/YgpEgS/dMO0Pt29ctExUvp/xa+OGgzIweSkwVLaFMJnYljhPar2ZzP7KB0ZTZZLZwwajOOmtvyLqHt/zUT5UIId3rTeo+B2nD+je+5enaecdb2D/wUO8bzBIjowWlMoEumdXJ9BGnzvtwsnIesdlNX1dWK0p1FLeUYK0OvN05AGbfZWx+2xau+G7Zv2bz9tc++9CDds3mx71PqL761bjpmmsC0Le0OzGxDvv2rWC32MSktVR5qjydqiwbgnGBhZB7bLhledXTRqtpYxUIJ1RGGlVPhVePaQpvT+DvWOHxqM7YYwVoVZrdqumllqBEJVlB60xQ4xOXZmc97kW3HGfn8By6DhQ3/OFrfrccm/qzMLwg80ZMpStEp1tRupyJFoLyRiyNCDpxAdolIBUKZWqp1ZlCu5VobohsIFqAR6FEJayYMeBoOoX8yCARes6mVZ+sVBlRsaptktVVJlLNjWmGBoMBDBWtzB3eTaXFvq43B/qUB1L3TMRwN4ihMubqtIFiqkT06FmAeQC6hcMgOZylSsgTpVKpW0ppCsQhhLAbg31bsWjRdjaa18asuO7Q7/7h3gMhjD/ggUeyte961zNty62vR8weqr7hwKwZhCiVIszvxHi87wGa6B001PMOUyV+AlmtXU1kZkKnI7SnwKLoIBU7ZHYZBhZ+NfYtuUznvWDHrc9fNA+BnIRZ8XKgv/+jXx0MN166uBvtFJtsreKhA6d7t7WGzcYmxMZaJB8CQj8s5siiw3IiayYxmCtZ7+A23STVO4L1qJ+qJw6NdzIyoO4E0PEYQfLYAbouD9aM0lBTbOHtEqP7C8Tmny1+31++/Yrj1N65x1Wz5r3/dGq4+tIPY8GSJ6KvySJ1aTAPMEdXVUwMDB6Mzsrc7ESh0FV2JNCrzMyTJwQY88wqDRkJZaqVb4/qoSCmGcm9LJYUWd9CzRJqph0higkkueDyWNufKMARKp/DogsluGcZHc5sTpBOUFlZezPAIe+ojEIJY0SO4NXRSAZYxaWsLbPd6Q6qCOoWFBIshkl02qMofAcajR+iMXhpuX7jJXjok27Z8fh1LTxQyuqSrXvTm57G23e+DnnzAvUP5WVo0CyvUSS/HzLomsLUE9WqefNV50uAM3hZFmYGhWglvIiWEtRpJ3SLcaRwG0reiM7kpVy47Lp4zjnXt571vIM71qANo+bdq+/HEQJQlmH1JcjzH34lL9r7l+T79y/zcnKVp3I1WhMrCF+GVC5HKlYDXAizPpr6YWx6o1kVplEdz1yUaplhMlR0fJdoVXMxZgfo3g9q1j1m4JGaBJyOE3eKvEc9e2zXe69/36AeMuqlQmsCmjx8DTad86vbXvPyHxx/BeaesOeXv+F5HN39QSxbtUghkCpFmpRAMhI0OB3OsrJw1Zyazeb+AQm4S4JRTrlLIVQ9EjJQTJV2dApeC2NCAAwyhiNd28hKZabaTDVzoWf9X2/HdArJqi5G8wzOAETAvAt1umCWgRZgc8hek6p27xAzBIdLpUomcwRmKYPJlCKYKFCqJD4rMMxTKkiDB1htUyDJrUAqTa3JqLI7HgJvwsDAl9WM306NcM2O173ugWG3GLHhT970VN1+x5uQNR+loUWePObGO2/S9yVAV2olPSd3TUsCzHSiVlPZE2AhuihBCqKQJOQhCqWX6BRAt+vemQSDHWKe38K+wauZZZt92eIr4Gl39qx1u7ac/szOfES9d+N5H3teuPSWbFh2fl/A4iHt3r0Q3lmIkcEFnGqvUbd1Kt2XKpWrUqe9rJQvtCwbjDELlmVSCIkWKTPSApOARLiBNJqpsutBciccCMEgdxhZB4UZRZ+ZSTd77+UMTe4uzEAqLXpMR5N7zqCreVl1SxtSLS0cPcFGR9sew3u3vfcdr783ypV3v2ouV7bu/b/3F9ZnL/eRhbWWcY2xJxctVM0JBvYMXatk9AQF6MruGLKQKJinap8zVYKVXgdoJ0G/E+x5zKDAuh57dLfb0VdE7HF6ASrCBZRMyAJFT5JkqGy15gDVJCBa5clalAixOgAIgSysLv6yvrQ4YtOo7jplBF0VHi6ZaJlq6yxj2YK3prrsdPZQ6Xu+dOknixf95pfuOGvVwfu94BgCTv2rDzyuuPaHryX5VA4vQMlGMAumlKY1sY++F3RBc2X8SLMMAGZ2054CYm+1sVIypruL1UA1RwEkFwQEM6jy5yW6HbDbhTrFhFJ5gMBOhexmDg3egmZzu0+2vh/PP29/64XPmVgIlJuz2EWZ/mdG3qq/IWwCwiQQ8q3I/ZJP99u2bcvVHl1lrdYKdNqL0GqtRqezUrE5bM2BIZXlYgFDNOZgaMLYRBaJmAFGOCkyqDrBkL0ZX4nbGnptFRECeyJ/dcOqS+QRWEbvn20mGE+H6KOXlqZ/j8c+vt/Nv+mIJSoIbl6JfyFTMmNhjkbRAg4dvAWLV/3Gtre/9uv35rLf7QpZ98lDC+zTb/wEli9+chGrmGaqRYxSWTu0igiZVSatgEnA/RYT7rpD8Udght/N5eZdfqe7zjw5jb3WIiXOsiNMTRCp3K3hka9y0ZL/mPyVl35t3yk2cf9CH8TG9/zdubrp6leksvvzWrB8hM0Blu02AokQglN1J//0qVGS3fu0WnP9PpyDjLVUnYLrU5UZoW63i6nJbYTvgIWDQNiNzLah1dkLyw6pr38vhhfsTmOHx+wRj5TvvrG9/KJXlFdcgISYOVAZ5kK9fOBBnLM1Eb9KbwiUBQGEs6+7zg5cuTPrj2GwhIes2BXbHTTj7n1DcXR8xLvtIU/FIGM+RGJE3WKAwZYI5WoIAzT2IWkhoGUIYQgWI2JGmgEWgN7meKzPcxKsxt5ns2OhGnNE3nqwtiMhOGGeKTEQsUQY3ydMTf6zXvCa39725A3tEx6gN733W0vbl//bJ8PKZY9XDKhc/2btQOjhgYQUUaG+fj8G6P9541gBerqYoQDUjoEORzDJvEzqTIKdbol252YMDX0MP/20j2992tNuvF/b4Qms+8Tn1/Pzn38VYvhVHxpuMssKdwW5mOEIv0a6acaI9n4M0HOGVqpArqoC4FX2rxJICSiTAy6UqWAq3eVTFMZBm2BKU558Dzwcsr7+fd7fPGB5NuExn0BuhzE0cpjDC1oqu6PFeGfS2ub5ohVFe2BBiotP8dgYcisWKmyAQoIOLIbsFCigp8AK5oAvAdJ+IHQBG/j8zbHoyywLReYtYxo9YD42au7jFvYcyFLnUAyjZeadVmgMhiH15+s9hkyJfXJm1m431e0MUeWQuu3F6BYjZhxBDCMCAqQmgH5YyGEhqsIyI4iIGAxRQUB9OqHTAslAWazggVqfj72T6kmaLt1VgD6u8sj0fCwRLfNuATMzRHSh0f27sOKU39r6hj/+zH1NSY85Nr7xP5cVt375E+GUJY9HbAI157kybRWcadZJ3KoH56lMD0SArq45IRlEgxNwL2FICJADqWS7Q0y1xtSffxVnbPrHgRe/+Gv3t9DQyr/+8uLG7Zf+riYPvwBBGzE4gBKRAUbzau2CpAdVouAnS4Cuk/r6dwgaZKayFOSuGKz6CU+Eaq0RuTFJ1i0gqZRccFdV5EUXREeBUxA7QOqq7LYMSJR1FViQLGU2CQRnMIfoMrkb2zZLnF+Awx0kIqTIlKLIpoMLqg8qU9WYHAyIQopMypVSJgsNWhwSaAQCyCDIakkJwmqCKc1koS7UBIcBohEWABlBA4yW0JVUIpjBzKAkKTlJ9gzS4EICQdqPjhmw34vAeZR1kicBJWCNAHF0FPLy3/Pnv+BlNz35Efvv7ee62y64cvlpRbj1ix14qnV9BU9IhIEBZsHotTAOe157mBMsOz/uS9DWDExQFSYEhmqBiIQok1vOpiVm+WJNTTzXrr5+U+vN7/rLM/bpMzcu5fj99dnueNlTD6yT3q5X/MnNNnbHy6F0bhxaEMHajrSq4cjcqq3mJJkr7o6ejkzVkAB46YgVdEekGv9HdIa61CIgBTHFPBmrNihCpASDKg2AugtNEqh0hLejpGkIRK4eBibzWbiMeshEqEUgJMUoEsYQpoFSm968WRe5KpgWNEnmhAwgvd4gQasdjGpaTNWzb9XbVUwnVnZAleWEQ1JKRmOwaHKXylRxpRgEOEhn7e1mdbXoRxNu553hjqOfmy2UNO0KhUQGE1VC7fZ+DS/59E1PefT++/JZ7jZA5+sfMlVehtvQaRdo9Gcgk0qHXDDAjZjx15Cge07K58cJPqd5WSn+00kLFhyhxj6JUimErOk23BQmJx7uO29/Y/ttr1+2+mPX/vOO5597vzmVbCPbAP7vule+eodNjf++H9j7dBtaGJT3J6cFT2JgdFpiTQd60C+l2VHBxIXg7oCL8ICKyuWkG7wWza3TqEr6m3XwrWKUwyt1M1WMWBGSYu8A0UODRatz5WmRsV585LFPu6rPTxKMlUPRbAGf3rWUei1yXu3cFeAgcxOqVoCZprmqcwuk11h8XWijY1o2l6mXh0EJTrLSj6VMrAhUva47hRpl/lFDOuvNcvZ8VEr1fmbVtbEjywnTO6RogokB8IlJEukaLtp4yX015LhbZ52DH3lzGnnKT0VMjD/Fm3mfmzFYqE4zMLAmqGoaWxTAeYf2+x/i6LnPkBJ92tucvWZUwmgIoQICRTPmOQAbwcTEueH2623RW99xw6H/+w+T9+dnH73kO1tHfuN3rsLeA6apqZWEhhCMyvNUerIqUdV0gLw/AvW9fU2CIN1oMtRu7aCTVM0WqmswEKziG9QBuSLYh96pcvo4bKy4t0bCaqaBkdOsp9lGFTatiXanR03hmo6WmGlBPpLWy+mTAGdxGKpegIrbM+sdK9YSazcczlBvWE+tinCsyhTUKgADVtGLxAoF6X22GcMGO4lj8Z0bUnqR1wDJhVSUMgFG1PdJM+bPnM2zBhCCRDGqTJo4PGkDgx/e+o5Xfx66b5DvPQr92Jp139Hh/d9BZ+rn0M/kpmjW8KIsGYwVawO9m4sT6xc/P+4CL6v3bQMsswipB23Uk6xq3qAIg5BYWfRa/2AkbY1GD/++vvxVrd5++IM71i64Xz3/tr34V29Yu+3wG8P7//pqHz/4Iu+0L7SRBVEx99pFhzW8cNIdczWrJH6X62NmXc8EQc386+wjss/qXZsuUB3lzV393D1nXanig9+zkiKs3jQwze+d+bB2xE/28nCf1d5lvfhcH5a9XuvsmT+r5xVabxbe+4PxpIY6Z/l5hZlLUiNRCUY6LSaTkpceEorcosEsVJunjiTuOZ0BSpyaCOZpc7Fu3ReR7ru44j1fQjOsf9Wbn4Z9O/8Gfc013hy0lOUmBAQXgmaaB5y9Fsf5cb9m0HXeY7WmQM/nzzmDh003R/aKtiKchEAPRcv84IF9YWTpn4V3veH9D4hxgBTXve2Dj8DuW38NZeeZyLNT2L9AsBDcvSo4SXPOeO+PIuGdd8K5vceRgYg4duTsaQUfnbUB8hl6DY0mznxqHWOx6ji/m/fan4/OaGf9fdoTFJy1wRzVpFHfoJ4ZO2s3pB6m40neu2g0BmQn73F69nqxHq5cIUbuQGGSlDygLI0WugoWFBgdbsxiD+adxqA7cuSGgnvvKBH03q1/+zdvuDeNKcedQcMd/W9/3TcmXvb6D9rUwZeF0D3FY0YFsfIYkKoWSzOc2CbC+XFXe6ZLnqr0RRQZqtMkpxdZ1dHkMICGkAopuTNGa0OWNfs9DhVL/dDe39Kr37kD0n/e7+7iZLkN+N7KL++4Of/ihy7XwT0vUui7wPoHQk8hrBeoTwZMelZ+PCsQz25NmJnrd2KV8theQo5jdVji6FQWR4ISRwaVu94Y7ubS95Ja6chQL9fMl+CM5cJML96R2hSc1b1R4+3TFyKAoAJldYA+ecm2NVWnhn96G6ULYIInWko5nIlk17O+vSACuu0VhgC3WU1Ts09NRrHbDnBew9XrP3kigjOOJ5xueu/3houbPvMCTh54Kfoa53h/vyxrkDBBQU6ayxGqlI3Tt7OqmTC5w4wzM1LHykSOwoV0zx9xNgzEYzx/757TTHYw60iqGqsL4gzdEDOFAq8FUmbwQd7tZb7zuq7bRWfpAkyXk2b/nENeVpmKBVGVPMF0flZjnkiwCg/1Up5cDIGFGR1AM8QpP3SgAce1cfnG377ljb91yQMIAGar/uLDZ8U9O15qnfbTlMq1GBhwZU16LWZlUuXvJq/wzaMmrR9LsOaYZw3OCpjqoctzxZKOOT+PPU/veVn5rM61Y7UtzSo4zW1pziEEcpbp8p0+n6TpvYGgc1aTme6k4TYruB3jOx7ReUccyTS+m3V8hDSEjtC+uCtxlCOz+umbWv9aj+pXs5tqYMZdtY5//QWDVYqXRQF0C6BMCUU3oSxHYdlNGFzyA1+x/EZuOnsHr7zkF318/3Ot0Ze5JKtwd/ZOD6oIjPKDB8rY9ff0fejdrztRdNbjdVThhle95ULt3fkiZXgSs8ZqNvqbaDYhy1yq3V2mMzmQRnULJ4wIZpXbLYAYeHSH5sxx/Ig5aMfMGHTMAHeCAjSrEk3wGaqQE0h1PS64VQJHNa5IVQIpFQ6fYHKEGgt2humFMvsNdYws62gfkp4uwOxpP5OL6V7GRvWy1KreURZE2/9fufacV+945fMfUIeaFTvVn7/nz5+G0V0vIPAE9PcvV7NfsmgQEAC5yt7yO+Je+axrdlexq/6GOqIlnCAZ5nytTiQ09T9raFbGPpM26MiFVq9vq4vedeMbHT4drH0mVdKRZmry1MumSFAiPDmNIWMwAimpVknqIJVCWeZUCgJVdlplgLeJuJOMtzHjHWrEm9GMN/ri9T/c/rIX3o4Yyw0X/2C5/unD/6iBgZ9S3xDYlRtU89cq1FoZqdSBHzh4e1y86tdue/sffflEXcV4nLNOtwHf3vSvN11dXPPRC7Bv/8+oM/54TIyfoWaj3/JmhnygAtEdFT/FaYFVEwsSEBXBEEp5N87uaa8IP+FOq8LDkapozjtnoQQQfK770RwWjqyeYDMB2mrYAJUMyMzJELM1IWYfh6smkgr3dVhP9a7+PdOdTxFiRGk8Ahe7E4JJnJC2YUn0WmOV44efEW+94vurpQ/tIFsP1BLetYpTMPvUmi98/7LwpU8/V6MHfhFT45uY9S1gX19UX59KhRjKGbxvurjGWVq+qjZ3p83KkevF4+5yU49PTIMho2m+2/X+rp7AOSuxqBONGZSoF7DVU8Oa6aHQDGVxJts/Wvemyo7VI9YLlFKQ0WGlS25MBVF0xU6niVS24NpN8qBCvjuaXWZx4Idq9t2kNY/ZM/ySJ41fA7SntdZ/90XVPPvm95aURbEaVvVIx1oRqQeTwEDKwVZLbDQvK5984XV4+4m7ivHe/NKWF54+BuDr675+2yX47L+exfbYI9BpPdInpx7OvH0mY5aTJgWDm5k18iCCDqJwh0EhcgaAm/GZtaNSjzsfz+yoDLoHBiSb44LTXKaWgapIhDNKpD4dUKcDcq2HUWthzCqqcDpIe89CdYbCMyvDq18vpQQQFhFYW7fPYIQAzHp9yNNz1O5lfJnBeHtsewP6+4Y5OfG/7MP/72KQVzyguhHuuP1pF9wB6QPrP/j3X9I1V/402mNPUzH1aEvDI7G/v6KrqCdgNXOPeuVSuScCplh5+vT0EcyMYAwMdSLWUwSZ1xV9APJnHQHpzABvdbDtBW8lwVOtdF95m1YGnvWZUzZNQHDaNC2wpjVKLlKqOi2VkBVtqew6yjQJYB8RtiOEW9E3eBOkG/yUtbd3Tj13x+7nPeEAaD49F156F99j9y3rSa2EBacYgFDJqLHq4CUTmEqp1dqnU1b+1+1PffzuE3kd43355VoA5Acw+8EZH/rEv02N7V0b9o9foP27L2Bn9FzSV1qeDaduHLI8G4p5DgsGF2mI0yhXr2g942nQQ3Hrv83iEs7sskdiwJUSj+4Bzpi9i/MIPHFmI6h4nM4jK0CzfyfV5ZRQi0fNaBRPv8N04A7y+rvEI2DNXoGi4ilVuGv131muwNNgqVeUOfa6z+798bl3QJnmyBJQ/yDQLc/l1T943tIf/vDGfeee+8D7PZJpK3AjpJvXvPvdX4jb9v8cpqaehqmph7C/fwFiBgZDlfIbeoHYRNCCQaQpzdo8K/ippxUDq/ItCieto9iPV/6sGuY7VtedUJkv1JKgMs0GsXTU6bRX4TGUIFzmIsvCWXalTtfkOARggvAuOt1brChvToMjN3Ldph/6sqEdfYsfvu/Gnz2zddymwjHAY9yIvDEgmoGG5CVjCBUdzypMV0XHQV2abTr9Kyda6+J+Aco2SY30me8twJXfXq7O5HoVnXNYtk9FUWxAUaymuExZcwCwDIQjZKVCIM0MjKEnKlo1z4Iz59NpJW7DrEBdo1mc09ft7ZnT5NWjMZOKmQ4ArqRKR9XNaJKTbpx29KjUqwzJHGKaqYw6QEaHEpkSYTG5xZ6yfAWY9SK/kVKtogZH5dPOaTZGL++gu6QKOILde5WDHpVt2luNBJELU1NJh++4hacs+d2tf/a2Lz3YC/xsKZ/66389y3fc+ii2Jn6RqXgYpUXKmwmNRpJlJrPoMhiqDNu8QH1QY4LoEizYNJ+N0ymBzQ3pmsegj3vTn6kBOCp1Cs5qz+vxKGfOwWJAWYm+A6jERAjVHSFO1m3y6LYTOi1HSoIwQWGfW7jRzLZ6/9CNHBzagubQHl999t7Bhz3xwOZzT0CRTsrW/94f/aWk31T/QI7QAIrkBqt6C6xkhgQePtiW2Wu2vu/d7zvRbKh4f9ywmle7p35cgxA/g7IIKz772YX5t25YrYnDKyymjQ6dwjItROqMsOuLUfoSBGsA6oPQhIWGYmxCalAeYNNpX1GFthofiZHI+maCrXTXRWP1EK5Zu/qs9lgBYDcBqVtSIpAMDFLIwNgEPFbQU2+aTWdpdeeUsw6CThSdhKmpFpIYYhadMJKBxqDaKw1WSzyTLkbR6mzPGHyaS1L9AJ0GsqyQ1iND9DH50sdiOsz6rtPf2UBmGZH3n6Kxiacsl76zh5x8MBf9ZrIL8mq4/3Ddl795sX/9axeG0dFHYHLi3HL08NnWP9hnzaYxbyZYDN2ULEeoiJ/VFheM0nQ5FF4ZNLuAQNMDFLR+5DPhOc6r2f82k3AEoBZ6tkpvhJKDYSZh7qqESGSRQnKgLJzdblBRAKlogZwUeYid7lZ0u7cwa2zx4QW3cvGanen8x+zETz/0wLYY2/eHUuOmv3pTX9FuncbBoaiasRECTclVI6Bip02lcosWL/oWaCf8Q8QH5C6nEiDTLmA/qsdV9d20dUAevvKVRrrxxr50y45BrV45kBdolJjKQ5eLOHbodHTLPhSpibJsEp5JCHIFUhFKhtg3hEKnABaRyhyuDPJAYnYs7jXcVQIymFYuc4VQ1l2cTlBSWTAVY0Ry5kEpD5kmpx5r/XE4xKwChFNZUQSCcYZaRxARboKnLgPtFj9lzb/bnoNdlGWT9Aha5gERAU0URR+9HKLKhSjTEMBhhmxAFnKa9Vmw3LIsQ96AYkDpIIis6gw7kRmawwMtNPv7MTn6E833vO9TIC/Bgx1kqgzftwHXw3j90mt2f7T5qX86Mzsw+igfHXsGup2HIk6sZKOBRpY7woAcNMEpo1CDHtYzP1MtekHemSWmedjj3gbtI4IyDRYq36WCrFBjVawMGp0wh1JlGgRHoyihskh0dVSmFovuhCffQ/IWZNmNWrD0ejWznbFr26ce/b8P7Hr2qqkH6nsWt25dhDCyEllu1mtprwXhKAWjJ59qJWYDn8te9KLNeOtb8aMZoO/6Tvs2oI3qMXqMfz8Sgki1YMvHP07gebho6TeIbwC3/8zagWJHdyAbnYzdnTvzMHU4827HGMKdGaAhCiGq3jiI/qHkg4sLZrmY5bKsIRtM7ucPdDExAZ16KvVf/3V++NbFmyQfgMFUVTxVgS/qATK1Z1WlGGZyuGmbnvPz/3zbQzfcOg2W199hOdC3ALDWD7fHxrad/WnHDf1+uNOf2p2hMH5oEbu+FmV5ipedTZxonY7oG0MWR5DnQMgdDCekS6u6oKUUSDSahtbEebbtjic/z/2yj9/fzSvHtYcI+85dPgHgctAuX/fZr35CV1z+MIwdfjSmJs7DxMQZyKfWW2z0I5oQA1IIRgsAqyOp0YxiTaOcHycwYFdHVorVRkcaKwcUo6RUAkUploWh7Bg8tUGOerRRFGkbC9yixsBOz/tus4HGDt+0cUf78T+xZ985yyZRuVzV7/QHD2x+MNw4lQfSKQJhJFw9RxcmQJGeDMJ22OAXtpx++v3SjRtP6jvfk2OcmQlH0J+/2fvDmzF6zAB/gsa6d797L1otQ/+wPFZwWeZWV3N7O2otGWmsUGwKGDuc4VufnZp23dbMd9gDTO6ZeYtDd3rTEHFBWWSHPvSVfr/92lNwaN9FbE881ifHHs7m4JkcXpTP7o2+9xmgKhNxGJDnYHMg18TohVf+4z/+K4DbT8554dj200/eDfLzcP/yKf/wDwubY62N3LH7cd5pn29TnTMFrgxZXMQs61eWkzEDVVkaH2mywvkM+l5k0JV2dl2Y7xEyZnRUK9pZpzMBhkOkj6LTmYCwi4ZbU2xssxXLbwqLF92BPYf2tlaeMbHrN3+mfbKJyduhtETK+mkVYcGVYCSCKVCQugXRN3BZeNazrsJfv/F++QxxfrrN4UaNjWXKckPMgvd8EkMVak0VW8AJBHMKJSCX5LRoQfv23WtYqLZo720+Ny7fpY803/Xa09Aqf0qHDj4PXpyDwYGIRj+cZpLBaEjdAlkIDpZzwloFVfKY7mSjr2SndWZx29jpJ22APhICKXcD+wDsg/HSs5MPdv/qn5enbZs3JvczOTX1eGjyNLivodkQLOQaHCYs1tLJvTpAxShI6uUFAlCAxopk4xUG6ckReo0uYs0AdMywRo+0L5vdFqxaunN6S9Uxbw8565Wmsbkjb1dlqAOCVunP9XQlj9Cbrv9HIoKFugOzpoPSZn04IdWsS7NQa4rWSTF7fKqaoZhKqCyrk2DpksoSZVFKGCftAELcg4GB25Rlt2Bi6hZrNPZj7fq94dSHHAxPfPTojUswecxA/OKTbm4FveQlq2l5lBHw2rONhsJLBC+lifExLjzlC7c+9RH3W3I4H6DnEiunfMhCo6EQzeXIHaCpZg4YVJlhwANJL2CMJRSizBah210A4IRwI/es4CSAq0Bete61f/EFG739f2lq9Lkoiw3sG0mlaCXALG+o6LYZAu6RrVDJW9YSV54M0cCsbyEOjJ0H4Ks/UjfKhc3kBIAJALcA+PLqd73rw1knX+OH9pyt1uRpcN+oTnE6vbtMRXcpoGEEayDPxRgtxEDRJEJmFTlISnBB7g4L0QTzWrTdkgCLBF01hVIzZAVVLek9mYBpMuk0gd/vTPjr8ZFmUSmJGQnQisl9RKN4HZxruqdqLY1p4gTgSU53GnsECRdQSy/U6HHoEUlTMqVkKEvBU4IS4V5I6iDGQwAPoPRRhHiIWXYHnHtc5U4NDW5P1r/XBvoObHjt7+/7plmJH+FTySYgFhY3KMZYiyrUErIGDxK7U0JRXuY+cr8ynuYD9BxG6JQmpdDLiDizlqYXUEWdr2lxVrmMqyyWyZunArjhRGeO2976Bz9YId3YeNOfXoFde16MzsHHZyMjsQ0LzPsgGN39Hj0tOCtvqwOM0djAxKHzlv/LroE9L1ox+aN873a88pUtADcBuAlSWL4bTf73t/ubN1yxSD65EeMT6+itdRw/eD6ysABmi+C+kPJ+Zv0mWDQqhhhNZihZFrAYFIxO88qkhEy0qtmYNPU0IIgjRJV6gbRXnz6WHscRAkSzePXThgJVaZqQZBXSUPWEVpKtEpDoIpgkVXlEA6KXKRB1eTwlQEoASjhEOaGiC6ZxCi3JJ5F8jLSdaA5tVt6/G7GxzwezfVmr3FMMrpks15zetRc9ampHnrVQHEkv3v66V/zIr/k2YLFbLEBoWl0d/P/b+/I4O6oq/+8591bV27s76exLd0LCElYJoiAOiorjgqPOwLjjNqAsigIijhrAZRRUXNFh9KeIOiOMMyiOKC6AiAgY2cOSkKSzb72+7vdeVd17zu+P97rJ0pCOQohSXz7vEwjvVd26t+73nv206rALmCEaxylVOn+99tKzNuOyszOCfka1He9ZhYj1yRsSj8kjIkaJPYMrXK3Pe7rGtZGoBqJruj99xSPYuPxcHu49OSpVTJoIGbZ7VCv88XxJhQRsySdHRA99rwvAsr8h46nfDIyg+dkK4JEmYQp1XfudaXbLSEl6N3dof7VDOZiMND+XkqQdPu70kkwig7Il6YT3U5S0jUFWwRZhRETMzK1KPERQhm/ZCAQEkGFWarUyASm4lXO0Y1mZZiyaSFMYINMUddWDVG3LK+25Ka8TJDGkUBLfFOi9h6bOEOCJkIA4hde6wPeCqYogqKpyHd7HangIYaEfxeIWCnUESTwAX9/ky+Vh7uwcTjo6apg/v7bh6KP7xtTFnXHq3+6erwO27Hzb6I5/vKWYgtPYqpO1PGXebU93FciMoCdigybyonCjhVmw3WJtR80tGx5DRcgDzrCJBFi4QDV62mouq2L1he+9d9b1N34i/OXPrBkcOImKlbxYMLOlCamZrVY+zM3aIRQa1oBmGjdwMJiXjTk5/zaPX4BIe3Y2QzWTJ8wiwPRefW9QrG+19Q0rg7C+eQoZM5XrjYq6tMCkZeH8NKgvS9Joh4vbIVIkhlUlC2jQDK+kgNiECsOAGEC5ZWXYsZq0eBEVR2AHIkdEactFIE2yp5SMcfDOAy6F4YayVmFsDYaHkCtvhqe62qCGfKHBpCM+on6Euf4oxVDS0enCVHz1wEN9+cTD3QoggbX6tHZ8/ytE/va1AYiKzcTiZt75aIIaxTGUzZ284OD7nu5xZAQ9oVkKY6h4iI519Hq8FkjLeTBK1EQi6tmwZbUh0IgXNR7t7QTwtFaKW//aVyzvuvrqy/Cb31ZQrb6MO6KmC2kCeeFjtUq5JcQZw5QPc6rpgfDe7nGK7N8EbzfDqZY1c5K3z0rbBuChnb5rAJjZgIm3wJSHYTyDkt5HbNCzKkgHB2wQN4yBBtIQNnHDxknMNklY05R3OS7ZpADEGetNsezZVryfNTVlG0hcavN27nxviioYGEDuiG4/ArgK4JcBbk8iITZnO/uJ98TqP+WUUCDLHqKWlFSgxOKgadyLjs6frHjbMUMZQe8DcGG5zrLNAcrcKnapOkp9j2cRetZmPwkiZSZLNgA4madLfzcbROufVqeJ9+h54xvv6X5k7ZXYsHa+encQbDBa7Gs7Lhkvu7BZpU9GMzCJCGEQwLsZXTffbHsAl70FT246AeDXtf5zazYjf/1LOjCSI0KkxDpaEoGhikYiENzrjz32lr3hBM06vE4AUignAGKIyM7djYRGA0C5xdXChlv9lsOQ1AZTzYqHDt0rnWaItHDy23+DctvP1TW8qp9oz43Wy9AqpdossxrCaUfxwQezQzzDs2/PB55BxpLCNDt6C0hUtFZLYQo37vfql+wVBSQj6AnAhDkHY+s796jbvvxnk+a4WTq12fuPtFn7qUzbNh892/8wvzfGuuzQacPSPf9ncOljGsfARHv80eMvRDOOgAyctDfWrs36AGd41sGmZMDN9izUrDNO5LyhBOupfebvb9lLZr+MoCeyWAccOaxBuA27VKrUcYVREWk6FNgCQaQ0OHRs+KHrD94rg1Ugf/Y77+Ag/ytKUrenpY/H6lQziYrmkySXEXSGZx3UOVJiBhMJBMQMdalykP8j/d2r7ttb48gIegKIFx+yjeN0I5JEHQjgAEwMo80iPEo0Vg+at8t7VRGAraqJFmi17cTFqsHeGO8jxlQh5hZKk36iZnssrwovul397NFPq+52s7GFQhmqhlRYSCmIDj2imL0BGZ51WrOopyRxKgzhoNmpOa0NI8CvVp64YHBvjSMj6Alg3VyqS314C1yqAMOTgXfSSv80Y87Csb4wTM2OD+KhpEzF9kjT4FX9X732wL0yYBEkufZ7VHWjqm86AMdaENFOQvV2DUQFKiC4Zml7qIhJK0GQvQEZnm2gIN+Ai2tIm411CY4gyUaZNPmPezNDMiPoiU5UqdwD8bHhZiFqZW5GP0wEuRBq9BBZce8/4Jpr9orJgI88di0F4Rp4afZRBMGy2bU/Acba0BOZZq++ZqcSZSIVbjSyANkMzzoMl+fGStSPNFHrPajWAMEsS497zl6tT5MR9AShU2c8CpF+9g4eHrAEmIn1TpIgVKoUy6gPvmHu3Q+9CHuh28a6k49pwARb4DzIixoFICrNnofjPB/t2Py2Va/BmSTNanNmeNZh8luPrRGbteQTIR+r1Bqx2MLSDS99aV9G0PuiBD132sMwtFLThoo4iCpEJsa0HiAfRkRRuD/3b33HzO98Z/LTPmAbKDgYgpNmh/VmhTbdPg56tKej7kTSzawVUXhJk5xmEnSGZx2WASOUi+6BuhguSeH9Np4y+a693dAyI+gJYuVpb9ukhIeR1FNDmjKbidcQFoWQhZbKAQgn2qUPvnG7VuZPk8gPqKpRaLNkmqg0iz7rLpLzWPfDVoEfptFGvb5BA1rPVj/Dsw5EqkFuufq0pmkNYFnpDjr4gb0uGGYrMVGJ1CZk9H404oRUPSu1miJO4KfEMMRIyIAKpU6uDb+z+5yLXgjz9Jmju3yag6tPpVaXcuJWR8edxjxanW/sTwiIFKTiYMyWsLujli1+hmcjFP4RkmQ9xTVHpfzSdSe/ektG0PsqvIe2TbsLabKN09RI4pRkguqOCsj5ZsRHVFENC4eiOnBh16e+/vyni6T5f787l3xjHiwzTLMIkuiOBS63J+cxsRsKqAdcqhTm1614xSsyE0eGZyWCM8/cqKp3aXWoqoXCrXgGSh5kBL0HiPfb/zGwfQiNhiXvWyneu5eitSmVqoGBwhLKHYxc8DJa+/C53Vd+//Cn/uhX0uXLD4TKbAosyBALtNWGGLuUT3o8LlrBANirwnmSqLQBzWJBGTI867DiwANjpLidB2sPqjP37G37c0bQe4hN7zy5F5Om3KypJIbYNSv97h7N4u1KrIBzoNSELO1tBiwvw29v/Pjct5925FNZq6PrnpvbaNW6lypTRYlESRnN+MCxpgLbk/Pj0vPo3ykJcRVtHavBnDXry/DshAgspt3qpf2K8J6+9c/EEDKC3hMQiRQLv6IkXqnkKbFjzYxa9KajzrUdmsmSMlSa9l3DCoWDECtyxbIGhZeyDy6d969f/adFquFTID1bc90dr1QfvBxhIVIygDYTZ0Y7YI3WEGl+FEpeVVTEa7NDk3pA3RbTNnUFsmaqGZ7FeOx7n12x5ui3/3jFz78SPxP3zwh6Tw/VygsfItJbJBkxJmBtUjRh9M9RafTxNp8MUgbBtP7Gw6oHKwgmD+qYalEqv0i3brq0dvYnLpx/4WWHLFYN/pxY6eNV7dyPf+7lfuOGDyJX6aZcCQRiIgKp7pJDODZWUhKSltvTKNIUMPbu6hvftDFb8QzPbihw8YufsXK7GUHvIdade2xdZs69EfV6H8eNsf6eStxs+AkCt2p00HZRxqPWK9pOivUEFvJ5LeY8Ipqlta3nyebl3+hdcvE53TfccPgi1dKEiJoIXatWta/52EVv4PUrLiGDI7SQN6o6oVKhzQp8hsgYZXGMeqNBbVN/u3UqRrIVz5DhGVTasynYc3T99Kbp9LPrLwfhZC13sGdDUAKrwjSTPFpmhKZ5g5Sg9DhJCwuUGYAiSWMYQAMTCMQDLjaIGzVYvhe54i0oVG4XCu9PP3r25o1BUINzzXhlY7AoTcORb/zXTNu3/gi/bfNL0Yj/HjbcTwsFJzYgVjI7dVTaJXZbAQgRmC3IO6V6nTBcfVj3P/KdPR869fZstTNkyAj6r0zrUeq66BOvoPWbv4KOznk+CEjBLclZmwQ91nmImopKqy0WtXqbSbNwHIgB8R5sDISMKiysc8qNEZZGY4SSRi+IV1KUfwQcbRXnakreELmQlCYjTQ5UwYES2k4uV0KEOTivgKhaBoh2jNkYL7kmBWCCAIgbykPVhFL6wdDr/+WcvlfuP5QtdoYMzxyybhl/1rFG6q+55g9289abqD4y35iyc6xWKVTnHRnDLcm0GYZHrW7gY2YOBQwAr483S/beQ01AogQiS8iXlIJcqGk6g1wyQ1VfAN8wREoEEfhWg8Qwz5TPE4V575nFQ9iyAYsnFTchIxYRwTmHQFIgjbepnXRj36sOyMg5Q4ZnGJkN+s/EulNO6ZMZs/5Xk8ZK1KqASpymDSJjRdBKDCFqEXXrg5a9WputWVgJJAqrhEAJVjwsUjBc00BiTMC5KECpHKBSCaS9naW9g7S9w9CkDkuVDkPlCiGMSAlW1TOrAJqC2YMnsLqtZl2wEOG4LsR0u58979YseiNDhmceWbeMvwCzbvrlxuSmmysYqh7FNjRgw2xDgSqPlVmmpoRKo5J0U6YeawLOo7EfosKkxM3KzRiND2mJuK1vtdK2Rx2HTERQAjUjNJg8WAUM2a6585NbsZqlrEVN2gCq1a3UMe2yNZ94/x3Z6mbIkEnQf9VYRjSscw78DlRvx8hQYJliSWLLGCXkZjTH6GcsCI+2L+85SsNKaJEzoVUTVL1CvJK2SBsCowJ2XsiLUMvW3SzH78GqYNVWlAjtlJLyJC+BiqBWU9jopvqsA2/JVjZDhoyg/yaw5rx3r6T9D/oaAWuo0QgY8FAFC8EoYITAQrsQtBDgCfAMCKPZhqWZaA2oQdODaAlsCTCtaJAWbytUtZloPvp7pVHGZ4WwQu2ElpcAIE0AlTW63/yrN73v5G3ZqmbIkBH03wZEYf/pnF/A5r+FoYFB4xopGVUJGEJQUvGs0soopLGaF4RRybpJ4KQMHf1sF0HdTHmR1qeVAMNkwGR0lOml2U1c0DJ4ULNoAHlS8qxQbtnDCaoEFQUpeRIAzin6ttRgkm/rv7ztD89EvYEMGTJkBP20YcX+FNPLX/4fMPxDGRpIyKWximiqSgqipsC7fTH8ZpNW1tFUcAOAm30AgZ3Ieft/dkzTbponWtJ5i1ZHfwcI8Ljpu3mWEEGJoWokjVOCSIK4TrDy49x8+eaa9vb+bDUzZNh3kMVBP2UzSZh/1X8fIrfecrGCX0aVjpyPQvYqxhABKq3TcHvn3agnkZv/TgLgqRNgPSmUZIzEBRZeBIZYWNKUasMBAnO3LD7k/Wve9tbbIJnwnCFDJkH/LUIVK9/6+gf1kMWfJC+/RP82b9JE2BioZQgJPEmLk1uxHAqQji7BU0+OSh4gPyZTKwAyDCYF1UdC1EZW0OwFn6U3v3lpRs4ZMmQS9LNiSve75GuL/eqHPwLDJ6KjPZIgCPyYWaNli8b2hfKbUrU85celbzaAbcWAAAaGSGikCh2qrkBp0pKeL130IxCl2bplyLDvIYuDfhrQf9PPNra96z2PYuuGGTRSnQdrmWzUjIgm2+oXCDAxRoOgm2xN9OcemdSKj97+47yAjG0G6YmSERWuVlUb7kGaNPPSoz//kf9aRuSyFcuQISPoZxUG/++6ze19gw9g3RqmJDmAg7BAChXviZhA1jbNDqxNWmalv0ShofGq3hmDREAMpUAl5oERR/X4T2iff2l82TnX3UGUZCuVIUNm4njWYspND5QKN1x7GqrV08ilC5AvOcrnRZhzwqZpkVbfdAYobVdH+i8n6ARQNiS2UQMN9Cea6i940v5fXfn899+MUyhrZZUhQ0bQGaAadH3xqy/AAw++A6l/OeWLU1Aqk0Y5Emoanpvhdk2H3lMmQYtXqY0Q1etrOcAPk0mdV67/5MeXZwuSIUNG0Bl2ZFB0/b//Nx0PLH8t1er/DOLFyBVLCEKALEBMUN+MvNhT/gfAowTdrCdKpAqtVmuq+B11TvledPZ51z0yharZQmTIkBF0hieWps2sb/9ofnDfXa/EcO2foHQEoqig+aInYwwMWAEVYogIFCBDdofojyYFK4QBIQ9mAqn3lMbQkRrD6RCFxfuRC6/2Bxz207Xv+oeNWYZghgwZQWeYOFHT3M994yCzadMJmgw/z480Fos1s4NioaiGWdkorAWMISLT9CH6ViEOpx7qRVkNqWeSBEltuGEVawh2qXD593Tgc3/V88HXPwyXBWlkyJARdIY/W6JedO0v2kbWbO7iDY8dq67xAm1UD4CXGQhMREHIMByA2TZztRXqXIN8kqhoTERbxNAqLhRvl+n7/T4FHt1YPm0Qp2exzRkyZASd4SnFlGs2l6KbL58eutp0nwunqCSTWG1JDVklZniAcnYYRfQTuE8ha/DaUzb1LF48AJFsAjNkyAg6w95ZnVa9DvG0w1oZK4AiI+QMGTJkyJAhQ4YMGTJkyJAhQ4YMGTJkyJAhQ4YMGTJkyJAhQ4YMGTJkyJAhQ4YMGTJkyJAhQ4YMGTJkyJAhQ4YMGTJkyJAhQ4YMGTJkyJAhw74H2oP6Vteo2efqYY2On2jPnuXZCCZAlcCczcVTDVU778JPTZt+4aem7NPbPVupvw4cv2SJXT1gFuqcaR3UGBbduDbJzZu95tHzztu283cXvOPsKUlbbg7NWxhKWrN2zeahSW/79ENLj3oGa0Sr0oKLLiq74fggV2pXaqtEtv9RUHH9fSs/fO3gX9t6TLvsnmLukf9dqDPCoomTVIaqaW1aefnWiy8e3v57s9esyQdf/9ZCTuOicMn7/j5rZ05dt/KiC9Y+WZebGUuWFEweh9gpM/NOjfKjq5z17StWfv78Lc9uAQXoklW5HnSnoD+v8fGcb35lJj224VXUs/alJPZnq//z21eDaJ8sDWkz6tu7mHPmG2aaVVufqwGlyRGH3bnxos/3z/vIuzvx6Kb9vYRB4YAD7n34s5/tbfa1ehyrSvvNMctu/IxuWXEkQptSo15L4vqlAL67ExEaf9p7/pm39L0HtWrROJfXuHH/wC1feC+AFc/Uc3fdfHOU9m09ltZvucQUyzNhrUV98yadlfsYiK7f+Xmf7sNi9je/2WFuvvl4rlZn6tSpK+LXvGdpbF1S/sHXjzVDg93SVl5Vf8tbfrf55S+vYedOvkQo9v/mIDew4lKumW41rIgba/O26xIAv9n+q+bK7x+oa1Z9zhu7EGYrUa0uEsZXHAZ89T5g5ImGmNuw4Vjp7/80SmtmWLaEWjzoC8nnofqdfZVMnm4suHpJJb31/hPon894XlcUbMUF77zp6M98675rJ0jUC372h0r6q++dgF/f+noqFI8F80wuVe4GwAAygn62Y+4VP+2gO69bghmV17FhF26Tn3b/363fkk3m3ZSf8QqyQRD3xj884D9u/ddH3n3cDg1ewymdnObK06lQ7EA+NKj2ey0UzDi3EeFcG0pRN7V1FCAJoTrQm5Qm//kMeI2aBQ/+xwyp1fIdg8tWL73yyhSq1PWd67rYRZU4nLx+w6nP632yS/S85IRG94WXCPqTmdQxbZIGMFoPUqm0y14l5xbFmjv/eCpRcL5OmtahNb8xuvPXX4qMCUDmvTp5WgfE13LX/c+noXoliNxOBA+VBlG5OAeltjlKRBgedFTM7bLJnTfe2NwMrrTNUGsUdlBhc3IfUH+yAUrHlIBSNwMdU6erCYi4v0hFGyCwz9oi4Onvth5HcfmT2jH9QChGaJt/4R1f/8G5AFbu7rfzv/vdqe6G//wAaukbqW3GJJSLgTZGVKJcpQuwPcA+2RsuI+i9CL7nd/srBSfQjJlTlK1Db98r8OtfBWTzJ6KzcyYZhmzd8Mr63T/7DoA/7cAJhZQoXwo0Xwo4HwVI0lgp2JXZjFF699mEqMwSVchoAsR1w7X6n6UOTvrZzyqV6z98qm9UX69JUt4W8A/m/vTWb/Pb3n0iFO8XG04KlH+54OwvXbLiK+/f+sRSKwBrgKgQolAMYWCgkieZvNfZefa7L2qnOH0pOjtnaLEsVB2Zjv7ek7WQG6GOSfN9uQSK4w7etvrlC+743vdWAEO7XCRi4lwu0HLFQgBKGoZC3mWOrSmmoFA0KDIZA4SxqJDfrRQcBqRhLkChaEUNTFB7dhuir1FDPznjUBTb9nNTpxE7VzGbNx9n7l82/0kJWtXOveiTR/vf3/F+IvNKdM7ICQdMPgWlgymnI/FiIO3ZRx87I+i9CBnsK3GoOXFpQhYpQ42m8XQNbECGVCVWciMFDoJJO/82qQVqDaABWCwTQXfjP9BW+++/jP8qD648COnQ2Tpt0kI41Lhafys2b92i+cLpiMKjYSxhcLDkZP1PAfziSS/mPBRKSiBlDyZRsOx1gg7bS9Zt5QJUwd4R0jiECQZZvINIQxUG3gVaT9ORG37ontxaohOZYt/UoHnP10NH1/FZjpMh+n8REZxYuBQutvBpg3zyhJMzt+e+DvPhj75JB2vv1lzbQSgWQgUppXXC4OCwNhq3YEr5V9f+mbbsvSLUZSu/F0/D7kXLQeZObN1qsHF9USF304GLriV1PTrQSzrU75Xlj/FkfmSXhaqTV1UFqVHsvQ0rfY0SyE5CsQwUylaD3CzUGvsjX5pGpXZouT0Rg6nkR+bs/moGAIEgSiog5z2Svc8+HZ87r5/LHT/nkfoW3bLVY7h2P+bM/3fkO34s/dW1tGWrUj1epZOn/2jjRdc3xte3W7y9m2OSQELEnp7EIZhhIkYpUp49/48UJ4/ypg0R9W7rpyj3Ixz30vvH+/qcH3xlJn/u6x/TvsGLkS8fpvn2QL31PDBE6Bt8jMh+meZ0fXTlZZffsU9zRrbyew8rP/uBNd3vPe/L5IZWa+JEjfl5eubbbs99ZPVa6ut/mYZRqgv3v37D+R9bu4sEvSmVyKWi4gEV0F8sG09wX8RYjzh9FFt6j1KhhIbr27Q/6UX/8IjEKSigiJkf0mmdj+5eHGAiQOFbpJyqp3jvO2eWEqVdX73mKnr43tU8VN1PavW7ez585g2T/3dZubRyxUZCeICxxTXVf3zDjU9kiqAUIl53O3YyVmFINOPnvxjm1LNvdVd+9AId2HwUO94iU+b/qudtf79LVMvMO+6YbK6+6nxN/GmotOUQRsJp3dHggEea3urndH9h7SXn3gyiFJ/8+L4t1GXLvjehWP2Nz90y+7Yf3lmpLPLLDj44bYVa/XKR6i3JctCKA02McbT+qFQkiBKpQNQDUCUa3zygavSpkth6Tlq8Yv41Wz7ne/tOB4RQaLvWHnjsdcmj9w7ztv43ay5IZcbU78rBB9+1G1ESyOcVBEAAAjzUqqLwjGhxPWedsgnAD6FqRsO1el97ULUXuAFsb4A44KuffGJrzXCs5DWFFxBYwSZxYbTLnKt3RMQJBASrKgqZ0NoQKymrglrh4kog2pvK0z6HFftTDKIbIfJrsPEY53ycsV4L9rPnnoEUb0Flcg5RwVFjGBju75dCdLWecNI31r7uFavwifP+OrTujDT3Nkcr1h17yi4e/GVEyZOaGtosc0ATS1qgp3Abv/jFbiXwP7Ov+f3NgdsarHrja3pB5I5foletHrn2/2w0HDz2yXesn0joF4WsCiKAGcICYwwXw2f2HRzP/ii7d+h7Ezir1CAlAUFBEAp21QbIWFWCbx1Rqrpb58ETne1ZzkJr/zxZ/HP+h19d5Gv1t2upbTJFZaWkYbVW3YCOwpdwwUnfXNPx4oG/psd9hgmaMPmd55ULB8wt82GHhPrQozHdu6G/56qLGxO+xJKb7PzSQ5Nc16yi37g5jR58rLry3z8zNF4SwIzTlhSouzNfqA6xJH0UMNcfueyy6s7fO+Cd55fTDsnHc+eGJt8RSDUeXHfuv/Q9fs8lPB+YHXd1RUKpCazlXL+vY/X6au357xpZ94buOkQm8rLR3Cu/N52mzo70wUdjqQmbhQf29rzjxbs+f5EJZNB0GzD2do7RulOObT7/m5r/fcvF5ABsAgB86p2jUh8g3gAQBIHC+x0cXCp1UgKRMSCCFUMWke584tDsDyzpoPlzcsGDa50bitM1P/jMwPYWnQUXfmtKPN1UeGol9IZsNFity8qHqulJ7x1ad+zc+kSfqeumVbnghh92+jxmqox0SKEjtaWpW70rru0557VVMPsnctBRsSiob0sAjQEKmyabcb4Yoblee3O5iDD/Gz9s48H+ThmpzvC1kYAnd4z4BfO31V/4qi1bp/PwXnc83nSTnX3zzRXpOqJotvb6/GPLkkcXHzCI00+fcPLUoiVnlIZLM6ZEG+qJVquUpt71XPW1zUBrr6uSnvvhExGGXSgUE1UKpZGmPGnWT/g9b/nxyvbZ1Ynea8HZX4qSgzpncWcQJN4r7l3Vu+HfLuzDbrSfBT/7WSR33NGmpVKX9tcmQURFMCw26Ml96l+3rSCK/2oIesaSbxSC5be9nx7tfylv6lEZGIl1iK7GEv1PXDyBYHwidG/8+bE+6T+TV63o5OFhr879Ye5nfnD5GqB/+6/O/sDn83bzA+/Gir5/cKSq9ar3Ed84/9///ZsrTz99LJOt69s35eIbvv1B9cGJwWADSBLPTL+ee8X3v7zmjDf3A0DX+q2HyfDQ+cHajTMpjPIq4ESQgLjf/vzzPd3nX/JLfcObb+l5zrwnPa1nfezSBbxxzQXIFedTkhLVhgalb+XnAdy6q8jWCqkjpadLzZ17xU87ZM6sgnGNQHpXJWsrdjNOOWViHu6TTzbdHVNegPMvOhqlcoz3nxdT3Hho7j9efvstLyYHKBQjDCirIYAJxI6IRnZ4mjlvOGcRb1z9IerfMl8cEbtGz9yT3/LRNdd+bxUATP/Ut6ak99x2ltlgj9FypWKJA+/SGGkyYr93+X1zP/G5H8376Ll33rJz7PKOByN3/etFh/H3L3+dS5MTEAbtUHSyDHjBmq0U2ge7P3Dbfe6qq/5n3Vvf+th4m9LkvCGGVYEhhoEqg/0uNJwiJ4Gq6F6i6Mm/e6hc+cG3Xy533fo6IToIbCrkJKcD22pm1YoN+d/d9ru5H/7kDWs++/HbIHsveKHr178+lDdsPke3DM1FKpqM9K2fe4/74hpg6USv0eiJ/478inPSUttklTQ1aXJTx2eu/Ez/hzEIAIsuuqg4Uhs+mtra1XlnGQZOQMHIyHPlS984p6tRX49Tz9qASve93V8+9/4nfEdUTfrO97+Sf3v/v6CjOCXyiZMRd0vXRd/5TA8w/p42BrMv+cwh6bU//icCjkMYziLldvGeybmBwNqH/fsuvG/+JR/97sqPf3L5XwVB52ci8BvDI6hYPF6KISiOhUzuT7gIhIsncAERwnkXdtEQvQiF4mT16pG4EZo+M9rlu8dU8npjeByXyicIU0zGO+TMcn/iiTtsnGBaPXSF6CjTPvlYMSyo1VhNtDF87UkWZ7TWrzRlASXpi7TUMYULpUBBgBdAnaI+4rBtw0n0ra99f9bVP7ti/Vtfue6Jhh9Mbpuh2+zxnA8XaGCE0kavYfnBuGeRrysEgIfCgqDQJ3avyeMhdhOUlGaeeeb+5vf/dR4VCocRGcM+fmzui1/ykTVEKydyjcOOPjo3dPe9p0o9fTM1JjVoZJBh+fubgofvAVAFCBAhIt9U1kmh6kQbgzuwBM+bNxXbGsdTpb1L1IIatflcwVQAqwAgmj+zSA/TcSjmj6FyMZ+SRSAKNBoOyeALzdrlx/e8/8KvdN2kP+x5MY2riXV/+JPHYd2GC3wQvMBMnlT2+Tx74dSCmZybBWkcrrXBV9tf/Pyw/R790789RvTgznOgsTekCEl9oEpNw/94UVERIERK+jTzsyp13XnnNHzzG+/QtPFOKpVma6mc85yDCjsLb7VRX8jDQ4dhS/8L5p5+2afWXPGB3+zWNMWM4723tzQFoiciNJr2uc8V2pZvzKdDg4a8aazcMmMEt1zsRskL+fw8hPZELeWnkwCQxgoqFvaoDobkZk2BDBwjkyaXqN4QHa4OFCYVyv1oEnT/0qW5aNqsycRsSdkTK4JSieHT50Ldc4lZUDB1qq1Zu+Zt7/7h3HPe+901X/z6LjHUJwO4s3NSN7bI81Asd8DFREky0Jg0LXgi/8r8b1z1ArnnTxcI8/FcbqtIoQQHqwyQcclUbcT7aX34JXhoS/fcD7/7i2v+7T/unohZ8BkNswumTRNwpMo5eJv3iEKRQiqYaNqlMUr5giIspbChUK4A2DDnZ7xoF3tuuPgEjzAHjUJoVLRaqARAwD3d3cM76ihHQ00h9pxTLbQrFcpgY5DOKKeP2xVLAoalgGKBANZA8iHSXI785MlGp3TOhcqZwe2/OWPBoxo9oR0zKSpRSBLloeVJnnIFz2rG3QRaTQisAIOYPEScRyLj2SoBrwqXePIpxDt4haCRe9LNHVDhpVqe9hqaNPN5GpUP46CUo5kzaxMl+No/nOckaAeV2i2V2iOU2wsaFaPGCw4cmzceYKNeRcVBvYI8u5YN4PF3ncXDRKRRQSjKO9iw7oLK2IPqpAJpPjIITYDQwoQWngjIF1TLHUbz5SMwMnwe/dd5r9lFaCXC3CVfOFKrw5dp26QTMXV6Toplr+JBSc0SEoMCQ8IcIdeRR6nzJN+L82Z/+yezdpFsPJM6ySkTkWEQ2QLb3C4CD5UCpcA69aRwyhBPE9l2XkRBBkoG0nQSenLuCUXe+UtRoW/9z1mseh6mTl3g2tpCsIXxHiypUVWn+ZzHtBllTO78O6qt+fzcd1z0/Ccbw7zX/8tLu08949Or33/B17re/p5vzj3pjWfh+Jt2ecbut555dO7OR74Vg/5Hovx/SzJy+ewXHVN5nFk91JlYoyJpVFTNFRX5CqvOTfaIMMIcKCpAwpIiyrPaMKAZM8Ze0OL0thzFzmMkhQUZUiIwBNao5iNopV1QmZxDe+dCLZfP4dh+ad5//PiwnW9zLSDUEIdyKfK5kiAoADYQ69rHnf/9Lvl/c/zS+z+OIPf30jmlIqVyM9qqMUxo1Lym4hDmlTo6C9Q+8zXUX/h49/d+vnAij7xvxEF7AlImCBOl3sGYCSrxCgFbZQ4ANbAcgCUwz9uV4Ae2til7FhUPAhtmG7TCvXac9D6APQQuVVViFVJN6mltu1RQ2tLXi0b9Ea32rtT+rffRUO9DNLBtmx0Z9EgT8kEIVCoVdcmr06/863OeePiixGABoEwBiCIhP65WoxXLIBAIUALIqtFwnPUjgEPDsLCAAqJK8uQn9aJTTgk4To9AsdwuuXbARFCTW9d40Yuqe7KMHOaJo7yBMSGZwICIguUtg4wC8AZQNH1mogBIlYMdWFTiZogKQAzvFc45W3Njz0n3rqyjOvgoRobuxUDffTw48DAPDW3WgX4FWZVCG7RQOoiMvm7er34/bQc1+zcrc9TfewoRH8aVigJqZaDPmuGRR83IyG9R7fuj7+/bhkZNEEaM9kkFCL3EPnj/cTtX3iNjVKCkUIh4QMmo03Ek6AgKBVRURZs+rgkIIIaZQAApKQkDHl6qzo/r21Bl94NPnahJ7S3a3t6h+RyQNFgHBjajf/Aurg7/gfq39chAn3eSWu1sYyqGB8PWXolrHgifyD8kxfB5IHkfB8FplIvezG3lE7ouOqK0q3+k1EX53InU0fFCTGo/Wiulw4MD2oLthQaq170KSJu6ExGDuRmOtAcv2AhUvRCE1DklnzgeSMcmpFGe2qup+7XWhm/S6uB9GOpdTgPb1qDWv4aGems0PGCg8L4QsXZMaoPNvVge/tM/dS359o7Si7FKcSrKFAiUlZo+BE76duGlLl2V89uWnwroMZQvGGON94P94OrQwi9vEgAAIx1JREFUcivulxw3btHqwHqMDDIMEyodZaLoBbj3jydCdbcWjGc+iqMlL7OyqjcesHtgraNmbC2pAYPASrBC2r7rFUx9sqhXJSKIAqpKKtilloVUB0ngFPDKcASfek2d402bxhYnzod3hUcuPh2TJsHUii4JKApWPHCQbN30Nmo0XsqTOkMEERPTgRjuew1U7xjPjsnBcKBwhtQBnlRJGHkTgRk7b0QqhS0ThwpArMYYDQyPNydqmGEtg2nn42dc1F/3ug75xW/2V1QgaQyTeg8K124GahNex4WAMphYoQCpCiBiGtv+ciGADI/NXc+H3rFp7mmnLcGMGW2YuT9cvhKFD91zlKxddRosH0GVyYRCiTG07UWy9LZjALpu1L/Id/1sf+0feCnaK14kFjRGAgO6hWct/EIyefojElqOHvzjiVIbPA/5qAscCAgzqG/jS+Ze/9sb17z6hWN+DWUmGJBAIc7Biqdxk27iGCRCyntog7atA1ykuTcchMSOK7jMvPPODmr0vkrypotzFpTUvRkeWq+2crmbt/hXUfuMht7zm0Opsfn0pNr3MuSmkM8HxtQHXtK99BfXrgbuHVcVK+ZDDYi1WGwOnqyvzvK7RqoUAxUNUliAFIwANvH945gDPNB0RwDkoWFtz+bEDzX5UhIQnFfvHA1Wx+Zk3eWX17tOPfWy8MS/+3+JtxUaGA5VlWlbzxwd7D2KqsMvhHOHq23r4MB6ZSqib/NrOcR/A7jv8fs40rPO58drKClAQjLOePnT39k/qfb+oyl3lBTe0eCQCxrJXdTd/UX33KPu4VKn6C9+eTStX3U+6iNHaJgXGGrjvvX/2H3p129cDTyyzxJ0X5JoMXUORgXeKClDydAe1QkmIgiBfNOkSalztHr1ri/yVoDIUtOs1rq+OPMk1K+kBFVqKhrTp4/9v41XXlwD8NBOP3lg7rlLek21f4aPkyN9IUBQyAXi64fOX7mysrJlJ9vhHrXEI3WOnIdS4MhDIazjSkl9ovCBJ2eFxDAcexgeXxITUjiSifoTJc7nibiiCmVSkHpHUXEb9iCWOgTUeS9NitJmCrR74vndgwUGsONeX3PllRsBbBzTAFQfGvnQRb3U1/85DeL9kMs7NWYa+nqPgMr/gZplVqVn1SEUmLmIAgMSSyIbtNzxHys/8t7/G53zKTc9sKF03fcPdXHjNBTzbIplwdDAAbR85XRs53hWwwRj2YNAzWjl5trt4tmKIaLEUFJMfD59HIv10syNJzCMMVSwAZgBv+Opm7tn+UwvcgS1t6vagDDYT8TB/xVf/6ZvLnvxIcMtKfuxeR/6qLW16sFwOptyRUVQW6D1/oMwLkEDZEyozFECg5BDEOI0KKd+VyGpJBTE8FCwiCGFN4Wi38mWTVBq5flLU6vgZI8ImpxTUKBNrRAAG+UDJ+0wpz1XXdXAVVetB7B+O464e5HIz6tf+9pC8+hjZ3Jt8O1aaM8hV/Bo1PfzyfDzwXTfdvkHxMzGi6rxECQC1XE8qmygve4gkyvO1HyByKvVetIrhfJVPUs+9L9j66S6fu75F7dzvf8SsvnJKJU84urhum3NkdgNQT+jJg7uaajG4lXhR6VhWJ54TBIBZMkQiAELiFF1JEHavQtxFRbCamSttqwE2G0lCyaFAWAJiLjci92SjXzuotsRFf4E19TQldnDp23JjdeVxv1+knoIPHkjLEaVDCSfC8eLdaZyRWEMgY2BJ4XA4wmHZAgOXj2UJjKX1VpOTcAEtVARkNYlR7U951IiIm69k0+lklV+0vd0GVGSXHrRjWqD29FoeIIQjAU14mkzRtmdGRphphaiDomiiIw1cNiMcL97tj8Qt774kGHNdd6mDddIUgWCiMXaNq43dlrDfPMNJAIRtSrcybiTzSoTW4ftp7JhmixGgDCgobFSCOx4wouu29KuqU4CRwQ1kBg1VGbePEbOzbVRf9zRfySbW+7riXpYpyZoR2BnQfUJ5jcRWOPBFqpCiOuS+/nDfuc9KMUwIqKQjQVgU5WcA7p2VhcJSmDlptrhScHhHr0lanIMGEAZSpbAQejb23fPYapYRpSsPeusB93kKd9GI1muSUIU5sgbkzdxuhBedriOcsyAgpvShqfAkszr2MnOxfApzzAmX4HJC2AINr+cDn/hbTscokQOR//9r9TRSvE+8GxYw6CMpN69b9ugp02DWiKQb8b7MyzbIDo+TScm2TtPQANCwo6EYAyDx/9plH/EImzShog03yxrdQGwgw2Oy23KTCAGC2vTfKI6oQIY65jrGkZrWESMQlUgpBTZQMYflLWApQA5yxoaSwYR6fhSpzUDVo0EGiiUBWAhRJrfZXMRIIEnsDdETRspqzfq0idmiCgCmJpOSPVN80QcR3uiyfRfv9TCAp59q1OK7vh+MUMqba55SQIxgaCMcUmNmpzXzLgxKEa7HchGoIFCsIGMQlkMDBG8KxdHtURjQMaUOBdaNUyiSkSUiM3vEocrPhwxxM5yMy+dRFgG+s2OBDqi4p1AXCsqnYSZxzcoeQ2b9mclESEV2e2+s7AAk4o6FlZlcoHxDRpPu/L1uhCpiKiTVNSYoIHc5F01tkqlDu8HKHVEogaWBHF9+qIn0KQV4lUdKTwAr2SF/QG7rgWVA6+GTFOmsYTQRlre6eWpi5ITgheFkkCJYEt7FqgS5pmaeQDUqlLl/ZbqHmlpNGvReoAGoCwCZRNYFfVti5cuNTt4h8ACCJQ8wXqrIVme17mjrdolbFhKaiinBgRRKAd9SdC1DQD0mkVj3OIOmT1EJugHAFE1CK2wuI59mqDbkzpTYJQMQeBYDUjItz18773RxERwVhkaqVGaOCIlsIAM0DfOVxtbV3hNa56gO0h3IxvGE0N90+ZErmkrS+tuZPnE6sWKJFCXejhRMoHToJA3jfZxw3NMDqwGBBYIpaxwARrDGG8TpuyENBHysRJSkBFScgRjZNdpAcAiIG2eRLqbGK+pxQZIYzC8iECdr/BgddGU+2WPdpC6BqtPAKi0JMYd7kvBjiYA1QnEnpGSK9QnEtVjyEiFQzYEUXgHJHEOva0y1c4Bdd+QRiImTZtyHEuHGX5klwgNptpkGDC7BihNhNI40Hp9h70ipdCQd9541zyJVYLxSgoHDWGohk1O2QNza1DwYJOC2Iv3EFCqQDreRTRKiEhSQ46MIQVJwOnI5J01Mbeuz2q9UWYSHxgBaWrgBjv6Nyy1TzD1HokTIx5MYI1MUF+40O4snQqJE9fw5BIi9UyWcwFZuyPZawz16ainVBmsbbpnJtbmgSkkXqHiNWkQ1q3bM80kcTkYmyNmJjRpmhJJli6u6k4igoIVyg5CngipTxq9uy6wS1jJg8WR+BgqaT7IVwMAoFOWjUWp8IaRHKB5NgxrWZA6aJom+zRBDxzVLQh5GEjJBCAlBkYahxf/94bnLVINoUqwFjDcZB3mptSpSjCmKRXJZA+xdfZeAYVaE5WTkUJTOm192ABzD4Vy4FuzP6aDy9ZNNK6DRL2iFXhMruHWHUv1ndzso7t5dEzBftddt4AayYEEo6IQEOcpKgZ67IvHxgvDzY81cJ0LlDhI1HmwTwXQRDjXDlUzdm3m5nOGNgTg1KUpRFMFgeJ06iLvS9v3+etyLqeFHEPVtIh5t7QwPKXcC+dWIo5hjFFEOSO1+omlb3767xf8QSsIAoyNf3QdRu9pA0CVzUmLc4hyiWlSX9PYqk9F8K/A1vp4u53zuPYxOh5rMffnP++Ec90KBlJVSqlOQWWbTJ5MMBYIAqAyfQsSrSJOm/GHQBdR+pIZN63vbMZmE2b96NHZmg6/kA0XjIqHT6GgnLZ3FhEGj79/XdPabGCJtanqAmqJKdjVlly3UA10D20+JImqc8KqYtgQEQca5icvEInGnr0590Tz5+Y0F3ioM4AHGBUdXP/yWT++beEYSRPBrtm0EMZMA7OKOibLhqJcPpi5ONphbY1pzldQaZCYhnECiBJyRQ47OyMwbU/QAUcFx17riFOoeIfQONitFVjTnK8gAE8ulRAGprX5QOyZ0dgj/iGKW+ZQaVqWorzH8573+Ltg7HZ7zOxs5qBFD2iJNm/4O4KZA2sA70XrcaxCq4AX7aj9eBECtfzeSiCr4TZYUNP2PPZuh8U6lGKGVyUP1sb+/NDtL1ikGm4fZRPcdfOxon4BLEA+URkZFiSyeZ+O4th8+OHx/IBWuno9JS+R2kA1xRG0bsOFI+df/PsuS/0485yY0kDgG+JzYMrnA/7wxaTvOjulMPSSxC9AvpIjYqfMBmy69arLzpp35gV9Wog8YieU1uv+36/OEYdd0lSvBYAZj0CkOkjiVSGtODAmkGWz+I8aLF16OrpuGz6OgspcmjzdYriu4pMclQsFuvDiNteoHQDgWM3liIgZsAqlyfrD753WdfpZKxEVCTYAUhEio/rIfQepCScBBKROvHJIqZzQffYFA3j7+4e4vb1DTWzFNxzd+usumGAWmRDEoSpHedRqfz/yvvO06z0f3ET1tE6lwOpHLi5p7I7SsOAAa0ndbte497jjquVT332b1huv0kJbhFweKKYHytC2D+Gqj53Y/YGPrBBXHSEfCMgoqSo58iBSrdiifuQjAZmI1fEiDXIKcNM9+VTYoQVAHCtUac5Zpy+2dT5MS2WLoJBTL4l6dWx8Xn/2ywXqsRjFyIOsiAkckc7Wj1369u6zLmhwPpc46MEU5hOCiZQMSVQoojb8tui6r82Zd9YFv/cmAN969fM1aZyouUIMpwwKoFG+bAb7Xzf/A59YIAynl19haDg+SIJCGRRCRMHNPJxdCNqgYR3EEPasRy6TjqjzMZI0IBtBgjDHQ9XXpud8NN99xof7VdWQS61+/JKErekWDkrqoEqeTbGgMjz0SnvjdTrv/R/5lcSD24jtHF2/4tVkooUaFg3AcBSAvBzMF158Vvd7P7SFAjiEhlSZJCwqtvY/nwIbKDHUBAqX7Jf72JLTu9/3wa2opjFMADn/4hKpPxwmn1e2ChWrmsyRn19/evd5S+5X1KxxRmVg8CiJohIFOdJGgyCiOhLvUSVDSb0QlIQtcRQFkjT2D/7r6nfOP+sDW8SRKkeG4iEPk0KiUsBViTFcT1AIQz1vSanuZB7FjRMkDKeTCYST2EiKdSiVl+7gEDdG6bQzRUJLUKtEETSuLwx+/av3dL/nvWsRlPI4+6ORauqQ+mO1VAC8gPKRV/VzsHXdB+vnX9LV9fmrfw9bjvlfP/8c9G4+DVE4G8YI6nXDHssRhvfu0wQNIucuvPA2qvb1IE7251xRpK0SaFw/XkeG/o4NC6UxVBMFoDZRFqlZIHGkiUfsIMVcTvIFtuTUExFS2x3Uhz+gIoxaGqgXjzTxPDRIztrIsJWWi1ABhlgex+tioAhUwYAJoGHebl4Me+B/B4VG6s8QX3+NGeoTqAELqTbSSANlmMhrgUisJQLgvRCLb9PeredQwIQ0AcQxnHgSpOoDn4ZhydgI7BJKowIZTU7k2sgLYEh8MtxGJEKSJpCGaKlcgM2pV0MaFkDijrSSHgICS8EwfCrS3wuNCoRcISTDrcpxu48eMDM6b3D9I2+lNDlKgzy0rY04rj9XJTlKhxNlSetqfEAmCACIEomSkg7XLMMB0qiJzQUSFojBrfCR8ZxP+rgS8+Re2sf9NUN5WQQEI3HwGvj6WfBpG7SmlKJBzhMskSfNcb6oiHIiXq3J5fJoDJ+A3g0nQLzTeIg1X3I+l69YEzTfgVybqI+7Kam/XZPkn1hThrFF2NAjoRiWLYLQUMTtOjLyFhnu9zCw2r8l1CBCiiCEhiAkYBsMaMT9u75KngCwMrarkjQBwdFQD4LoYfGyUFQiinJQcc9Bo3qkslWADcQr9fWrWOtUTIEROe9hNMwLCtJJ9cYbtVY7ibQuxKakppBzhUpKsOQTD6ackPpF1De4QNV7FR/AMcTDEoZqHlTh4hRN2MAEIdm4dpBs61sC5gABHHkX82Cf0TCIUG7ThC0xvDFRWMTwwHvIeQL7RBKXSq4YpsVyZIyFAQMpCYYS3TOtIlJCSikYaiMSwYJc/8AFIg6KQMh6C6+iao2xiBARlCKHgBP2DVZjQpQK4FxeVD1po+YQFW7HUW+4B/jsTkZO0yy8qMZoUACsX0D14fOVDYElIDSEakmsbFTIRuwBMBm0VyDD9WNNY/gArH5gAyklkiRzEIYdnC9BvQM16onmi79JXn3qH3HlFfswQQOg/fdfSkMPfx1bt3xY29omUbENyOWN98pOVILQeQ4CblqYtRVg6w3yRQNlskHEwgpIygaBUJgHwihSYlViYlhLolbJE0CaAmStevUpMQfcFhreuoOTcL6mCktsGWoUAJFI4JeChuP5NRMKqJAPpb3DeQVxM9OLtGWXIIFY8YS07hTaAFCStg6HMAqa8X0EAEa9NwBJaAKlVEidSmQi5qBgNCyFSmwcQYgAhkZMrCArPvHQeEQsaV2ECporGbEWqmqp+ScBgSozPLxaOPFpmoaN+pOywmNHHrmq+/f3fQ79Wz9ENjgUhRKjkHewOYgTEieRtZ6afjsihbZONvUKAQmFTBbE8EKJEqVErKrHjBnnoTJApD4WnyZkbEDqHBvD25ucKG9CDILUiVAzjS5wMWQZIF3tnTWtDxi0t6vj0LBDgbwoqXjLKgpDmqYMkKqxRPliTlEQgAJVMcRGiIwIKZopmQxwXpRDwOYLECea1AGpxyoNDyoICEIcCBeppJRXRwIBmIgBMmB14GpfnUqVa4e6XrBsJzEYMm1BUXs2ht54eFYYLyANdis5rvr0R3q7L1zyE9685WD2yTwUikajQqD5MivbZo6Wd2CjDEXAwgIw4D2Rg0FYhNi8FfGTjGV48Uqq3hKJbwwKq4gNA4XNWykWjIOAmQlESqpE4KJRFiGYUBQsRBQWAokKImyUAAPR3KgzASJsfaIgeBKIRgWlggnUICJBxERqTejFxwR2oFSdph17RNCMCit6c8QeKoqoUBRyeYswNGoNE1mQ8wLxqsZo0/2iRqERUXNvQilF3bEObTHUqN+Bwqxv97zzyIEd2dmzOfvTOfHDKYAIDDWFnNfIMIWBSYmhShzmNaI4cYHXukjM6rwlyRGiHKcUTBLRyaG1IBQdQF59yrS1J4YbvkVnzv3Pjf/w3Nq+LUED6HnHOxpzv/Cja8xDvy3oUP+bkMZz1YSVpsih5JHaNLVEhsmSbcaAigcMNTd2UgerA4x3YMviiZ33ICYENoCqGUsYtACJ82B1VgcHBByR7dmyg1ra77ZpidWDQCQe8AKB0BQLqrmDvHPLB9GIHapVEzC12FYBCNQ7QZwIlPsxadLvzNSpy/2K3leatH4AcgXeWWokBUuckjhpcPu0myiXb+jAluchjWeQYVgmVWo+KrwwpV6IMKJEj1ChdK/x6UHoG3oOBzZEECgZa5QIpM1sHGEQ1UcU1apv5DY+uYJ9yine/X7N9faHX2xoX/+7KKkv1qjQAQpzTCEYTDCOlbw+PvzHw+nG0gWpOR9UHSSNYy5+68d2LO5u49oYtSFHA6FBVGCqDkZSKPH2kyI5tUaVm5nOBmStwBZwPIBVVhzFDdXaiCGTQIWIvJCK46Zd0+zklWzWyBgVZgkwVqHwTgDSZkwgkzov8F7VpzUK+DHqrPxOiqUh2tB/CkaGuwkUqWV4UjKtSDcVwDCBkgbImhvokP2/1ffW5w/togVsGlFuNJSMR2gNUK8BSTAh7TK56is/C/p7Z1O17xQ0hvcjmy9zGEHZgAis4qAiSoCD11S8pAQzDMsMkg4yHLANHLxlFvFUHzaaNmDC8BFUKg+jVuvWuL6IgiAKjB1d1GZiefPcA4k6yhV6QCbWkWoXgQo2CAkqUBFqOv2ckBdPlcpdWqqsxebeI0m1y0d5lrCZ+spOYTAsIGVIAnJVy3B7xD9ST0IKOGUIWFQ5FU9JIpqmIRnbDHWEN6rSFB9ajeFElcmJsvPMyk7JbGOiuzBp0jd6vnTJzePocoTQRpyKFThYgWBkmJAmCgMKg4gAA6TOoNFINbAPULn4GNfjbj+09VCO8kWKcimZ0CNxAdLYInVEPu1TNH7O5eGvPO+zn//Tmku/gH2eoAFgzQf/cWPX3Xd/3fzi17f6LWuP5v6hheI1BAmoBEADwz6n5J1T70AEI4ZAYhxSjsFU41I0pCYqchq3I07zSBrQBgsoSoicUU4NvFf2MApKkCaAd795+Npbd9hUbdf/D6tLFT5R+EgQp4ZF4r7DIesmvSKdN/KbGzy7mOJ6QKlTUSgbIoFTconCSU1KHX+wf/eyO5KTjhs25330RhncehzV3exmXLUYNWRIxaiQUupEkduo02f91L3whG32lz9ajJ7HjkTq2hBZhfpQvQBOlJyksPlezJpym3ziY7frpZfvx48+9DKkwzNZTKA2tABDBapeVU1gKCVFKmulWu3fbZjgsXPrIPrJ7B/+ZKn59S+PJu8PU1edA2MiBKGntHUS7eB72SlkjBjEBpqSQT39Q2Pt3enjWnuyzhP9N3nt1BSB2mDIYHjd9hvEiBAMEzETcbO5qs2VklsA303uLmH+Jsdpe3M3UtNXYIRBSqre784RTl5VpeHFixKMIWUDVcD5BsJwpXZNvz0588xHASD3b19e5rf2Pgeu3gkNmm1s0iSggAQUOFiTkDFDdNDB/7nyX/5l+Xjxt8Hm9eu84BrvMUdVPYESTRv3TWRfbDj17N4Zql+KLvrkbbp27UsYcYeP06JhYtVm4DUEXpkSxN5TWNiK/Q/8k1b723ntymO0UT2cYSpQkwOjroZWopB/ANNm3EQfPONh/+WrDuG1jx6nSTxbTcIMB21Wrhb16uEFWsj30hGH3uIrbTXzy1++AMPVLk1zgYoXQADxzeCSMBygQw68gd548mq67LKjtGf9MZSYdmZrmtETcOoFRGrJKjyhD37rHoVgqBsuUaDGgFXTGJrEm8iEf4Amw1QbDlR9A+pVLRtYApiYmMl4AVLxrBRrrrwGM+fcq897zkM9L3r+Onzp0vHvFSVMqk1/YCMGJfFKhOGNiGuQJM2TMQY+8Rrwel0w97dy0kkP4+a7Z9qH7j8eQ33Po4GhbhAXodSA6qBGpeXUPmmpLuz+5aozPrhy1dcn5pDYt4qAt4w+C5Yvt+HChZoHtFmNcDHqAOFBAMuA5AhQuBCaB3TpaLJ4ECjS1CwCTAIQbrgB4fBcXXbywR6ALl661Gyr3m/Q3Y3O7hf5+oMP0nYdTcYw95NfmMGPLvsPdHa+CjafoLefAH/Z6m9++WMgEqiaLiDoBPxSQBdtRwD5FtMsbWWube/FXQyYemu+E4BSgAJA09WrKXgo1RWv3D8e8zYDQQLQLMCvB0zj9tsZAHKdnbJi4cIUgI6Ne6dr75Bm0Pq79KLvUM/F72js8Xqo0uzbb8/hmGPQ7FcLbduJoOsP7nTfg5v3HVm6wXRcf5tbdvEpyfbX61q9Ogq6uzUFyADRSmCsdvdi1WDbuR8+F3X3ES21lVlFdXDgvkbS9drNV31gdesa9vjxIlGe4F0ujSMejX53h/W4eTX1vKg73iV78ia1C+5bbsKXLNT8wdDBG5rr3fYKyNi7t5uMy65vr8rh7d0oAjJyM7jnRYixpx1vAovFSRpsw2rjYQhr1wHrADNjhha7u2VsLxj2IMaiL32plN55Z5ubOm8yubCcoj7AbZPX91x0TnWHgveqdgFgQkCT7eYwRHN/lQC95fGCAQyAFwGUB7Te+nP0N0tHv2etwDm7GKDROZ7Sem+GARoEuPGFa3nduadMuHb33J/e18E/+fbnNLRvQ1sHUXWYlfh79G+f+JjNN+uSz2rdf/v13X58WAosXQy32/Va1d/OV3xliaTDp1O5lMfwsJLDVebLn30/gDgEdARgv/Z2qsw5xi9jTh5XJTWY+W9frQRCc7TeKCBfbpDk6lGhY+uj557UN5EKdvucBL2DSkjkV4xTQaLr29dMd0PG0owZvev2P7b+BGqhX7b9b5kx7+7vTYuHUrf0a6f2AkjxwAOhfv3yOc4HgzjssN7tf75ANXL/9sXnIp87FLmiaCMJoG4LldoeHZtYIt8D+NE27csm5gwd3cwT+a4uAxIAWNGKtHzKrr3nTlxdB9T/3J9vHOd6PcD2B8XYvx+vatd89fMvp+rIP0uukiMgxfCwwKcPl//5gI2br3pc9b9lb76TLya3AhOLgX9iM968Bt7xF44jdaMH/wQK3HssO+us4SZXbZfyDAAXf2AXU8oePJ8H4Cf4zrulT9ESLLj6DxV/03+/XUhOkkLJI/WhadRjAj+6usg9o+S44im412LVoPfib75c+vtOpGI+UNGUEufUSd8KYAS76wBOlG4AetH87Ig/o8vWvt9G5xo13b8955+0UX8XwO3EuMse+/wvrHj72x97sp9N+8U9xfyPr3oXRqr/DKUh7Zz8XT3tPX8wV1zxTu3d+iqQ9NLU9ivzz3/Bjw++Fv4PcvOBPLPjZPG1kzWXW4RKW8oDA5arw7fRAQeduepDZ96HDE89lijPHvrCjCDsP0VGht6lXNgfYYFZEkHflq2SDy9Yc8VXvo+sK/azDouWXBPWHr7xFWrk9VQpnSDlymzkygmqwyEN9j1o2gpvX/nFy/741AiHSt0f+/r+GNhwCkn8Jgmj/SiMGK6e6mDfNuqccdbqSy/68d7uRLPP9yScNXDHDHh6C5fLL1NrgcHBuf6epXeD6LEnm6zcb65/rtaqH9LJk2YxUUrD9Qr+838OF09n0PTZZSQ11eowDXj/hztmPebM6urFOsyvdpPaIlOqeNQbAYZHRlBuuz5//hkP40NnZjvmacABz9lWjP9z+blSNO9ER1uFwoKHE6/DQ6R583N7aNeNGTk/OzEyPZjJDycXoJBfLMVCSLm846QRan14hErF/+XLP3s/vnjZU3Kved/8yVRZfuel1FY6EZ2Tcwhy0ESEB4agBjf4lxxzFz6791/DfZ6gg013TvZJMp9LbUrFQg39Ax1+S/+83SVB0NDQNGXTSW3tdVev5Wzg2nho4AAfBGUplsVEVjEyMhnIgaZNjrAtN5MqZbaFcmJqjRD9/TXY3DUy/4Brd9fQNcOfj0aXNWwxH2GuoGw91UZIqlWQwW/ohS/86so3v2lLNkvPTlApF2kh7EClzGw5Rn+/6nAt1Xz++3LE4d9etYf9/Z4MUt/UQQHN1XxgYcmTaxgdHiGIuxnds69Y+/KXb3gm5oD39UUKpqTbDNJHUK2m1NtXRJKuo1Lhrt2lqfl8uJ5E12KgP8LggMD5+9Tam6leXYuhfvZbtxkM15bxnb/d5mjQwTqheNiabVs8bdmyEom70s5a8Kk173vbqmyrPI0YALwTxUjd0OBwit7+x4zTb7hDj76g541vvB+Z7PysBW9YLajVhOo1iy1bLTZvegheP0Pzn/PpNe9688qn8l66aWsBPrFo1BLdttXrpo1bKa7/gKbN+lTPv/7rvXu9ye5fiwS9/L3nrp/z5rdfbhIMSFqfQ1HxJ7UZB/xqd79be9In/9B17fmfQu/Qu4IotyzJT/lao3dgVUnreaPJy5DogAaFr6y7/PL67HedWCOacr+4OpGLH4WUfsQHv+nWFR8+ajDbJk8zbr4O7HUZHNqgwSNSnvFT23XQ79a/75RBvO9t2fw8i6G/++MQSf13UiqvQhD+ybv0+nUnXfEnnEJPebfbkHTQidyPWrwZET9mTPgLN2/RTasvPKMfn/rYM6dF/LUs1qIzlpRGRgZsz3e+WN2tJ3UU16iZv/SzpWTq/GTduf9cBxSLliwJh+O4WIpmp8suPnt4VBJfcPbZlYa11lcqjY0XX1JDJrrtpV2otOjMi4qNct7w8a9vrHjVgTFUsnnJ0Nz3J59cwvHHY9mZZ9b2NERtj3DyyWZ+R0fJ5/OEI45o9LzjzwhLzZAhQ4YMGTJkyJAhQ4YMGTJkyJAhQ4YMGTJkyJAhQ4YMGTJkyPA3iv8PgLTJQxbSbQMAAAAASUVORK5CYII=';
  function put(){
    var go=document.getElementById('gateOrg'); if(go && window.BASMA_CONFIG && BASMA_CONFIG.org && go.textContent!==BASMA_CONFIG.org) go.textContent=BASMA_CONFIG.org;
    var s=document.getElementById('gateSeal'); if(s && !s.dataset.sama){ s.dataset.sama=1; s.style.cssText='background:none!important;box-shadow:none!important;border:0!important;width:150px;height:auto!important;padding:0;margin:0 auto 4px'; s.innerHTML='<img alt="" src="'+SAMA+'" style="width:100%;height:auto;display:block">'; }
    document.querySelectorAll('.gs-mk,.cb-mk').forEach(function(e){ if(e.dataset.sama) return; e.dataset.sama=1; var w=e.getBoundingClientRect().width||32; var i=document.createElement('img'); i.src=SAMA; i.alt=''; i.style.cssText='height:'+Math.max(w,30)+'px;width:auto;display:block;background:radial-gradient(closest-side,rgba(255,255,255,.96) 60%,rgba(255,255,255,0) 100%);padding:6px'; if(e.parentNode){ e.parentNode.replaceChild(i,e);} });
  }
  put(); setInterval(put,1200);
})();

;setInterval(function(){var go=document.getElementById('gateOrg');var n=(window.BASMA_CONFIG&&BASMA_CONFIG.org)||'مركز سما القدرات للتدريب';if(go&&go.textContent!==n)go.textContent=n;},700);

;(function(){
  var ROLES=['مدرب','مدربة','متدرب','متدربة','إداري','منسق','منظم','مسيّر','مشرف'];
  function mk(){
    if(document.getElementById('bulkAddBox')) return;
    var fn=document.getElementById('formNew'); if(!fn) return;
    var host=fn.closest('.card')||fn.parentNode.parentNode;
    var d=document.createElement('div'); d.id='bulkAddBox'; d.className='card'; d.style.cssText='margin-top:14px;padding:14px';
    d.innerHTML='<h3 style="margin:0 0 8px">إضافة أسماء دفعة واحدة</h3><p class="muted" style="margin:0 0 8px">اكتب أو الصق الأسماء، اسم في كل سطر (يمكن إضافة القسم بعد فاصلة: الاسم، القسم)</p><label class="f">الصفة<select class="in" id="baCat" data-other="baCatOther">'+ROLES.map(function(r){return '<option>'+r+'</option>'}).join('')+'<option value="__other">أخرى…</option></select><input class="in" id="baCatOther" placeholder="اكتب الصفة بنفسك…" maxlength="30" hidden style="margin-top:6px"></label><label class="f">ربط بفعالية (اختياري)<select class="in" id="baEv"><option value="">بدون ربط</option></select></label><textarea class="in" id="baText" rows="6" style="width:100%;margin-top:8px" placeholder="محمد أحمد&#10;سارة علي"></textarea><button type="button" class="btn pri" id="baGo" style="margin-top:8px">إضافة الأسماء</button>';
    host.parentNode.insertBefore(d,host.nextSibling);
    document.getElementById('baGo').onclick=async function(){
      var _bs=document.getElementById('baCat'),cat=_bs.value==='__other'?document.getElementById('baCatOther').value.trim():_bs.value, evId=document.getElementById('baEv').value;
      if(!cat) return toast('اكتب الصفة في خانة «أخرى»',true);
      var list=document.getElementById('baText').value.split(/\n+/).map(function(l){var p=l.split(/[،,\t]/);return {name:(p[0]||'').replace(/\s+/g,' ').trim(),dept:(p[1]||'').trim(),cat:cat,ev:evId}}).filter(function(x,i,a){return x.name&&a.findIndex(function(y){return y.name===x.name})===i});
      if(!list.length) return window.__bs.toast('اكتب اسمًا واحدًا على الأقل',true);
      var b=this; b.disabled=true;
      try{ var a=0,u=0; for(var i=0;i<list.length;i+=300){ var r=await window.__bs.api('personsImport',{list:list.slice(i,i+300)}); a+=r.added; u+=r.updated; }
        document.getElementById('baText').value=''; window.__bs.toast('أُضيف '+a+(u?('، حُدّث '+u):'')); await window.__bs.boot(); window.__bs.renderPeople();
      }catch(e){ window.__bs.toast(e.message,true); } finally{ b.disabled=false; }
    };
  }
  setInterval(function(){ mk(); var s=document.getElementById('baEv'); var SS=(window.__bs&&window.__bs.S)?window.__bs.S():null; if(s&&SS&&SS.events){ var sig=SS.events.map(function(e){return e.id}).join(); if(s.dataset.sig!==sig){ s.dataset.sig=sig; s.innerHTML='<option value="">بدون ربط</option>'+SS.events.map(function(e){return '<option value="'+e.id+'">'+String(e.name).replace(/</g,'')+'</option>'}).join(''); } } },1000);
})();

;function catPick(s,i){var e=document.getElementById(s);if(!e)return '';return e.value==='__other'?((document.getElementById(i)||{}).value||'').trim():e.value}
document.addEventListener('change',function(e){var s=e.target;if(!s||!s.dataset||!s.dataset.other)return;var t=document.getElementById(s.dataset.other);if(!t)return;t.hidden=s.value!=='__other';if(!t.hidden)t.focus()});

;document.addEventListener('input', function(e){ if (e.target && e.target.id === 'evColor') e.target.dataset.set = '1'; });

/* a11y quick wins: labels, alt, live toasts, input hints */
(function(){
  function fix(r){
    r=r||document;
    r.querySelectorAll('button:not([aria-label])').forEach(function(b){if(!b.textContent.trim()&&b.title)b.setAttribute('aria-label',b.title)});
    r.querySelectorAll('img:not([alt])').forEach(function(i){i.setAttribute('alt','')});
    r.querySelectorAll('input:not([autocomplete])').forEach(function(i){
      var t=(i.type||'text');
      if(t==='password'){i.setAttribute('autocomplete','current-password')}
      else if(t!=='checkbox'&&t!=='radio'&&t!=='file'&&t!=='hidden'){i.setAttribute('autocomplete','off')}
      if(t==='text'&&/id|code|user|nid/i.test((i.id||'')+(i.name||'')))i.setAttribute('spellcheck','false');
    });
    r.querySelectorAll('.toast,#toast,[class*=toast]').forEach(function(t){t.setAttribute('role','status');t.setAttribute('aria-live','polite')});
  }
  var q;new MutationObserver(function(){clearTimeout(q);q=setTimeout(fix,150)}).observe(document.documentElement,{childList:true,subtree:true});
  fix();
})();

/* scanner kiosk mode + shareable scanner link */
(function(){
  var ex=document.createElement('button');ex.id='kioskExit';ex.type='button';ex.textContent='خروج من وضع الماسح';
  var wl=null;
  function lock(){try{if(navigator.wakeLock&&document.visibilityState==='visible')navigator.wakeLock.request('screen').then(function(l){wl=l}).catch(function(){})}catch(e){}}
  function ensureW(){
    var host=document.querySelector('.stage-side');if(!host||document.getElementById('kWelcome'))return;
    var w=document.createElement('div');w.id='kWelcome';w.className='k-welcome';
    w.innerHTML='<div class="kw-orb"></div><div class="kw-hi" id="kwHi">مرحبًا بكم</div><div class="kw-name" id="kwName" hidden></div><div class="kw-rule"><span>✦</span></div><div class="kw-org" id="kwOrg"></div><div class="kw-sub" id="kwSub">قرّبوا بطاقتكم من الكاميرا</div>';
    host.insertBefore(w,host.firstChild);
  }
  function orgName(){var o=(window.__bs&&window.__bs.S&&window.__bs.S().set&&window.__bs.S().set.org)||(window.BASMA_CONFIG&&BASMA_CONFIG.org)||'';return o}
  var hT=0,lastScan=0,idleIx=0;
  var GREET=['أهلًا وسهلًا','حيّاك الله','نورتنا','تشرّفنا بقدومك','سعدنا بحضورك'];
  var FARE=['في أمان الله','إلى اللقاء','مع السلامة','سعدنا بلقائك'];
  var IDLE=['مرحبًا بكم','أهلًا وسهلًا بكم','حيّاكم الله','نورتونا'];
  function pick(a){return a[Math.floor(Math.random()*a.length)]}
  function idleLine(){var w=document.getElementById('kWelcome'),hi=document.getElementById('kwHi'),sub=document.getElementById('kwSub'),nmEl=document.getElementById('kwName');if(!hi)return;if(w)w.classList.remove('grand');if(nmEl)nmEl.hidden=true;hi.textContent=IDLE[idleIx%IDLE.length];idleIx++;sub.textContent='قرّبوا بطاقتكم من الكاميرا';hi.classList.remove('kwSwap');void hi.offsetWidth;hi.classList.add('kwSwap')}
  function kwBurst(w){var r=w.querySelector('.kw-burst');if(!r){r=document.createElement('div');r.className='kw-burst';w.appendChild(r)}r.innerHTML='';for(var i=0;i<18;i++){var sp=document.createElement('i');var a=Math.random()*Math.PI*2,d=70+Math.random()*100;sp.style.setProperty('--dx',(Math.cos(a)*d).toFixed(0)+'px');sp.style.setProperty('--dy',(Math.sin(a)*d).toFixed(0)+'px');sp.style.setProperty('--dl',(Math.random()*0.25).toFixed(2)+'s');r.appendChild(sp)}}
  function kwgShow(nm,out,sub,hiHTML){
    var g=document.getElementById('kwGate');
    if(!g){g=document.createElement('div');g.id='kwGate';document.body.appendChild(g)}
    g.innerHTML='<div class="kwg-halo"></div><div class="kwg-card"><div class="kw-burst"></div><div class="kwg-hi">'+hiHTML+'</div><div class="kwg-name"></div><div class="kwg-rule"><span>\u2726</span></div><div class="kwg-sub"></div><div class="kwg-org"></div></div><div class="kwg-confetti"></div><div class="kwg-emoburst"></div>';
    g.querySelector('.kwg-name').textContent=nm;
    g.querySelector('.kwg-sub').textContent=sub;
    g.querySelector('.kwg-org').textContent=orgName();
    var r=g.querySelector('.kw-burst');
    for(var i=0;i<18;i++){var sp=document.createElement('i');var a=Math.random()*Math.PI*2,d=90+Math.random()*130;sp.style.setProperty('--dx',(Math.cos(a)*d).toFixed(0)+'px');sp.style.setProperty('--dy',(Math.sin(a)*d).toFixed(0)+'px');sp.style.setProperty('--dl',(Math.random()*0.25).toFixed(2)+'s');r.appendChild(sp)}
    var cf=g.querySelector('.kwg-confetti'),cols=['c1','c2','c3'];
    for(var ci=0;ci<46;ci++){var cp=document.createElement('i');cp.className='kwg-conf '+cols[ci%3];cp.style.left=(Math.random()*100).toFixed(1)+'%';cp.style.setProperty('--dl',(Math.random()*1.1).toFixed(2)+'s');cp.style.setProperty('--dr',(2.1+Math.random()*1.4).toFixed(2)+'s');cp.style.setProperty('--sz',(7+Math.random()*8).toFixed(0)+'px');cp.style.setProperty('--sw',(Math.random()*160-80).toFixed(0)+'px');cp.style.setProperty('--rot',(360+Math.random()*540).toFixed(0)+'deg');if(Math.random()<.4)cp.style.setProperty('--br','50%');cf.appendChild(cp)}
    var eb=g.querySelector('.kwg-emoburst'),EM=['🎉','✨','🎊','⭐','💛'];
    for(var ei=0;ei<10;ei++){var em=document.createElement('i');em.className='kwg-emo';em.textContent=EM[ei%5];var a2=Math.random()*Math.PI*2,d2=170+Math.random()*240;em.style.setProperty('--dx',(Math.cos(a2)*d2).toFixed(0)+'px');em.style.setProperty('--dy',(Math.sin(a2)*d2).toFixed(0)+'px');em.style.setProperty('--dl',(Math.random()*0.3).toFixed(2)+'s');em.style.setProperty('--rot',(Math.random()*320-160).toFixed(0)+'deg');em.style.setProperty('--fs',(18+Math.random()*14).toFixed(0)+'px');eb.appendChild(em)}
    g.classList.remove('on');void g.offsetWidth;g.classList.add('on');
    clearTimeout(g._t);g._t=setTimeout(function(){g.classList.remove('on')},4200);
  }
  setInterval(function(){if(document.body.classList.contains('kiosk')&&Date.now()-lastScan>4200)idleLine()},5200);
  window.__kHello=function(p,c,res){
    if(!document.body.classList.contains('kiosk'))return;ensureW();
    var w=document.getElementById('kWelcome'),hi=document.getElementById('kwHi'),sub=document.getElementById('kwSub');if(!w)return;
    var nm=String((p&&p.name)||'').trim().split(/\s+/).slice(0,2).join(' ');
    if(c==='a'||!nm)return;
    lastScan=Date.now();
    var nmEl=document.getElementById('kwName');
    if(res==='out'){w.classList.remove('grand');hi.textContent=pick(FARE);if(nmEl){nmEl.textContent=nm;nmEl.hidden=false}sub.textContent='دامت أيامكم عامرة، ونراكم قريبًا';kwgShow(nm,true,sub.textContent,'<span class="w">'+hi.textContent+'</span>')}
    else{hi.innerHTML='<span class="w">مرحبا</span> <span class="w w2">مليون</span>';if(nmEl){nmEl.textContent=nm;nmEl.hidden=false}sub.textContent=(new Date().getHours()<12?'صباح الخير':'مساء الخير')+'، يومًا موفقًا بإذن الله';kwBurst(w);w.classList.add('grand');kwgShow(nm,false,sub.textContent,hi.innerHTML)}
    w.classList.remove('pop');void w.offsetWidth;w.classList.add('pop');
    clearTimeout(hT);hT=setTimeout(function(){w.classList.remove('pop');idleLine()},4200);
  };
  setInterval(function(){var o=document.getElementById('kwOrg');if(o&&!o.textContent)o.textContent=orgName();},1500);
  function setK(on){document.body.classList.toggle('kiosk',on);
    try{if(on&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(function(){});else if(!on&&document.fullscreenElement)document.exitFullscreen()}catch(e){}
    if(on){ensureW();var o=document.getElementById('kwOrg');if(o)o.textContent=orgName();lock();var cs=document.getElementById('camStart');if(cs&&!document.getElementById('video').srcObject)setTimeout(function(){cs.click()},400);}
    else{try{wl&&wl.release()}catch(e){}}}
  document.addEventListener('visibilitychange',function(){if(document.body.classList.contains('kiosk')&&document.visibilityState==='visible'){lock();var cs=document.getElementById('camStart');var v=document.getElementById('video');if(cs&&v&&!v.srcObject)cs.click()}});
  ex.onclick=function(){setK(false)};document.body.appendChild(ex);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')setK(false)});
  function add(){
    var d=document.getElementById('scanDate');if(!d||document.getElementById('kioskTools'))return;
    var w=document.createElement('div');w.className='kiosk-tools';w.id='kioskTools';
    var a=document.createElement('button');a.type='button';a.textContent='وضع الماسح بملء الشاشة';a.onclick=function(){setK(true)};
    var b=document.createElement('button');b.type='button';b.textContent='نسخ رابط الماسح';
    b.onclick=function(){var u=location.origin+location.pathname+'#scan';
      (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){b.textContent='تم النسخ ✓'},function(){prompt('انسخ الرابط',u)});
      setTimeout(function(){b.textContent='نسخ رابط الماسح'},2000)};
    w.appendChild(a);w.appendChild(b);d.parentNode.insertBefore(w,d.nextSibling);
    if(/[?&]kiosk=1/.test(location.search))setK(true);
  }
  new MutationObserver(add).observe(document.documentElement,{childList:true,subtree:true});add();
})();

/* premium polish: count-up numbers */
(function(){
  function run(el){
    if(el.dataset.cu)return;var t=parseInt(String(el.textContent).replace(/[^\d]/g,''),10);
    if(isNaN(t)||t<=0||t>100000||!/^\s*\d+\s*$/.test(el.textContent))return;
    el.dataset.cu='1';var s=performance.now(),d=Math.min(900,300+t*8);
    (function f(n){var p=Math.min(1,(n-s)/d),e=1-Math.pow(1-p,3);el.textContent=Math.round(t*e);
      if(p<1)requestAnimationFrame(f);else setTimeout(function(){delete el.dataset.cu},400)})(s);
  }
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var q;new MutationObserver(function(m){clearTimeout(q);q=setTimeout(function(){
    document.querySelectorAll('.stat b').forEach(run)},40)}).observe(document.body,{childList:true,subtree:true,characterData:true});
})();


/* ===== font library + per-area font settings ===== */
(function(){
  var LIB={"Readex Pro": "400;500;600;700", "El Messiri": "400;500;600;700", "Cairo": "400;500;600;700", "Tajawal": "400;500;700", "Almarai": "400;700", "IBM Plex Sans Arabic": "400;500;600;700", "Changa": "400;500;600;700", "Noto Kufi Arabic": "400;500;600;700", "Rubik": "400;500;600;700", "Alexandria": "400;500;600;700", "Vazirmatn": "400;500;600;700", "Noto Sans Arabic": "400;500;600;700", "Reem Kufi": "400;500;600;700", "Amiri": "400;700", "Aref Ruqaa": "400;700", "Lalezar": "400", "Lemonada": "400;500;600;700", "Mada": "400;500;600;700", "Baloo Bhaijaan 2": "400;500;600;700", "Harmattan": "400;500;600;700", "Markazi Text": "400;500;600;700", "Noto Naskh Arabic": "400;500;600;700"};
  var AREAS=[['fontHead','عناوين الصفحات والواجهة','--display'],['fontBody','النصوص والمحتوى','--body'],['fontNum','الأرقام والساعة','--num'],['fontCard','البطاقات والشهادات والمطبوعات','']];
  var loaded={};
  function load(n){ if(!n||loaded[n]||!LIB[n])return; loaded[n]=1; var l=document.createElement('link'); l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(n).replace(/%20/g,'+')+':wght@'+LIB[n]+'&display=swap'; document.head.appendChild(l); }
  function apply(set){
    set=set||{}; var r=document.documentElement.style;
    AREAS.forEach(function(a){ var n=set[a[0]]; if(n&&LIB[n]){ load(n); if(a[2]) r.setProperty(a[2],'"'+n+'",Tahoma,sans-serif'); } else if(a[2]) r.removeProperty(a[2]); });
    window.BASMA_CARD_FONT = set.fontCard && LIB[set.fontCard] ? set.fontCard : '';
    try{ localStorage.setItem('basma_fonts',JSON.stringify({fontHead:set.fontHead||'',fontBody:set.fontBody||'',fontNum:set.fontNum||'',fontCard:set.fontCard||''})); }catch(e){}
  }
  window.basmaApplyFonts=apply; window.BASMA_FONT_LIB=LIB;
  try{ apply(JSON.parse(localStorage.getItem('basma_fonts')||'{}')); }catch(e){}
  function build(){
    var host=document.getElementById('fontPick'); if(!host||host.dataset.b)return; host.dataset.b='1';
    var cur={}; try{cur=JSON.parse(localStorage.getItem('basma_fonts')||'{}')}catch(e){}
    host.innerHTML=AREAS.map(function(a){ return '<label class="f fontrow">'+a[1]+'<select class="in" id="'+a[0]+'Sel" data-k="'+a[0]+'"><option value="">الافتراضي</option>'+Object.keys(LIB).map(function(n){return '<option value="'+n+'">'+n+'</option>'}).join('')+'</select><span class="fontprev" id="'+a[0]+'Prev">مركز سما القدرات للتدريب ١٢٣٤ 1234</span></label>'; }).join('');
    host.querySelectorAll('select').forEach(function(s){ s.onchange=function(){ var p=document.getElementById(s.dataset.k+'Prev'); if(s.value){load(s.value);p.style.fontFamily='"'+s.value+'"';}else p.style.fontFamily=''; }; });
    host.fill=function(set){ AREAS.forEach(function(a){ var s=document.getElementById(a[0]+'Sel'); s.value=(set&&set[a[0]])||''; s.onchange(); }); };
  }
  new MutationObserver(build).observe(document.documentElement,{childList:true,subtree:true}); build();
  window.basmaFontsFill=function(set){ build(); var h=document.getElementById('fontPick'); if(h&&h.fill)h.fill(set); };
  window.basmaFontsRead=function(){ var o={}; AREAS.forEach(function(a){ var s=document.getElementById(a[0]+'Sel'); o[a[0]]=s?s.value:''; }); return o; };
})();

/* ===== تقرير الدورة + شهادة حضور مولَّدة (المرحلة 4-6) ===== */
(function(){
  var B = function(){ return window.__bs; };
  var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var hrs = function(m){ var h = Math.round((m || 0) / 6) / 10; return String(h).replace(/\.0$/, ''); };
  function ensureCss(){
    if (document.getElementById('evrepCss')) return;
    var s = document.createElement('style'); s.id = 'evrepCss';
    s.textContent = '#evrep{position:fixed;inset:0;z-index:9000;background:rgba(6,20,22,.55);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:18px}' +
      '#evrep .box{background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:22px;box-shadow:0 30px 70px -30px rgba(0,0,0,.6);width:min(980px,100%);max-height:88vh;display:flex;flex-direction:column;overflow:hidden}' +
      '#evrep header{padding:18px 22px;border-bottom:1px solid var(--line);display:flex;gap:12px;align-items:flex-start;justify-content:space-between}' +
      '#evrep header h3{margin:0;font-family:var(--display);font-size:20px}#evrep header small{display:block;color:var(--ink2);margin-top:4px}' +
      '#evrep .kp{display:flex;gap:10px;flex-wrap:wrap;padding:14px 22px 0}#evrep .kp div{flex:1;min-width:120px;background:var(--soft);border-radius:14px;padding:10px 14px}' +
      '#evrep .kp b{display:block;font-family:var(--num,var(--display));font-size:24px}#evrep .kp small{color:var(--ink2)}' +
      '#evrep .tw{overflow:auto;padding:14px 22px 20px}#evrep table{width:100%;border-collapse:collapse;font-size:14px}' +
      '#evrep th,#evrep td{padding:9px 8px;text-align:start;border-bottom:1px solid var(--line);white-space:nowrap}#evrep th{color:var(--ink2);font-weight:600;font-size:12.5px}' +
      '#evrep .bar{height:7px;border-radius:99px;background:var(--soft);overflow:hidden;min-width:70px}#evrep .bar i{display:block;height:100%;background:linear-gradient(90deg,#2f7a76,#c9a227)}' +
      '#evrep .late{color:#c0662b;font-weight:600}#evrep .note2{padding:0 22px 12px;color:var(--ink2);font-size:12.5px}';
    document.head.appendChild(s);
  }
  window.basmaEvReport = async function(e){
    var bs = B(); if (!bs) return; ensureCss();
    var old = document.getElementById('evrep'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'evrep';
    w.innerHTML = '<div class="box" role="dialog" aria-modal="true"><header><div><h3>' + esc(e.name) + '</h3><small>جارٍ التحميل...</small></div><button type="button" class="btn sm" id="evrepX">إغلاق</button></header></div>';
    document.body.appendChild(w);
    var close = function(){ w.remove(); };
    w.addEventListener('click', function(ev){ if (ev.target === w || ev.target.id === 'evrepX') close(); });
    var r; try { r = await bs.api('evReport', {id: e.id}); } catch (x) { bs.toast(x.message, true); close(); return; }
    var ev = r.event, hd = ev.start && ev.end ? (hrs(r.perDay) + ' ساعة/يوم') : 'لم تُحدَّد ساعات البداية والنهاية';
    var rows = r.list.map(function(p, i){
      var pct = r.days ? Math.min(100, Math.round(p.days * 100 / r.days)) : 0;
      return '<tr><td>' + esc(p.name) + '</td><td class="num">' + p.days + ' / ' + r.days + '<div class="bar"><i style="width:' + pct + '%"></i></div></td><td class="num">' + hrs(p.mins) + ' / ' + hrs(r.total) + (p.outMins >= 6 ? '<div class="small muted">خارج النافذة: <span class="num">' + hrs(p.outMins) + '</span> ساعة (لا تُحسب)</div>' : '') + '</td><td class="num ' + (p.late ? 'late' : '') + '">' + (p.late ? p.late + ' (' + p.lateMins + ' د)' : '0') + '</td><td class="num">' + (p.noOut || 0) + '</td><td><button type="button" class="btn sm" data-i="' + i + '">شهادة حضور</button></td></tr>';
    }).join('');
    w.querySelector('.box').innerHTML = '<header><div><h3>' + esc(ev.name) + '</h3><small>' + esc(ev.date) + (ev.endDate > ev.date ? ' إلى ' + esc(ev.endDate) : '') + ' · ' + esc(hd) + (ev.ex ? ' · ما عدا: ' + esc(ev.ex) : '') + '</small></div><button type="button" class="btn sm" id="evrepX">إغلاق</button></header>' +
      '<div class="kp"><div><b>' + r.days + '</b><small>أيام الدورة الفعلية</small></div><div><b>' + hrs(r.total) + '</b><small>ساعات الدورة</small></div><div><b>' + r.list.length + '</b><small>مسجّلون</small></div></div>' +
      '<div class="tw">' + (r.list.length ? '<table><thead><tr><th>الاسم</th><th>الأيام</th><th>ساعات الحضور / ساعات البرنامج</th><th>التأخر</th><th>بلا انصراف</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' : '<div class="empty" style="padding:28px;text-align:center">لا يوجد حضور مسجَّل بعد لهذه الدورة</div>') + '</div>' +
      '<div class="note2">الشهادة لا تُصدر تلقائيًا: القرار لك، اضغط «شهادة حضور» لمن تراه مستحقًا.</div>';
    w.querySelectorAll('button[data-i]').forEach(function(b){ b.onclick = function(){ certFor(r, r.list[+b.dataset.i]); }; });
  };
  function wrap(ctx, text, maxW){ var words = String(text).split(' '), lines = [], cur = ''; words.forEach(function(t){ var n = cur ? cur + ' ' + t : t; if (ctx.measureText(n).width > maxW && cur) { lines.push(cur); cur = t; } else cur = n; }); if (cur) lines.push(cur); return lines; }
  async function certFor(r, p){
    var bs = B(), set = (bs.S() || {}).set || {}, ev = r.event, W = 2100, H = 1485;
    var fam = '"Noto Naskh Arabic", "Amiri", Tahoma, serif';
    try { await document.fonts.load('700 60px ' + fam); await document.fonts.load('400 30px ' + fam); } catch (x) {}
    var c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d'); g.direction = 'rtl'; g.textAlign = 'center';
    var gold = '#C79436', teal = '#1F4A56', ink = '#1E3340';
    g.fillStyle = '#FBFCFB'; g.fillRect(0, 0, W, H);
    g.strokeStyle = teal; g.lineWidth = 14; g.strokeRect(50, 50, W - 100, H - 100);
    g.strokeStyle = gold; g.lineWidth = 4; g.strokeRect(78, 78, W - 156, H - 156);
    var rg = g.createRadialGradient(W / 2, H / 2 + 40, 40, W / 2, H / 2 + 40, 430); rg.addColorStop(0, 'rgba(31,74,86,.055)'); rg.addColorStop(.6, 'rgba(31,74,86,.025)'); rg.addColorStop(1, 'rgba(31,74,86,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    var logo = window.BASMA_ORGLOGO || window.BASMA_LOGO;
    if (logo) { try { var im = new Image(); im.src = logo; await im.decode(); var s = Math.min(190 / im.height, 380 / im.width); g.drawImage(im, W / 2 - im.width * s / 2, 120, im.width * s, im.height * s); } catch (x) {} }
    g.fillStyle = teal; g.font = '700 44px ' + fam; g.fillText(set.org || '', W / 2, 370);
    g.fillStyle = gold; g.font = '700 124px ' + fam; g.fillText(set.certTitle || 'شهادة حضور', W / 2, 520);
    g.fillStyle = ink; g.font = '400 42px ' + fam; g.fillText('تشهد ' + (set.org || 'الإدارة') + ' بأن', W / 2, 620);
    g.fillStyle = teal; g.font = '700 108px ' + fam; g.fillText(p.name, W / 2, 770);
    g.strokeStyle = gold; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - 420, 805); g.lineTo(W / 2 + 420, 805); g.stroke();
    g.fillStyle = ink; g.font = '400 46px ' + fam; g.fillText('قد حضر الدورة التدريبية', W / 2, 900);
    g.fillStyle = teal; g.font = '700 70px ' + fam; var y = 990; wrap(g, ev.name, W - 460).slice(0, 2).forEach(function(l){ g.fillText(l, W / 2, y); y += 84; });
    g.fillStyle = ink; g.font = '400 44px ' + fam;
    var line = 'بحضور ' + p.days + ' ' + (p.days === 1 ? 'يوم' : p.days === 2 ? 'يومين' : p.days <= 10 ? 'أيام' : 'يومًا') + ' من أصل ' + r.days + (r.total ? '، بإجمالي ' + hrs(p.mins) + ' ساعة تدريبية من ' + hrs(r.total) + ' ساعة' : '');
    g.fillText(line, W / 2, y + 30);
    g.fillStyle = '#5a6b70'; g.font = '400 34px ' + fam;
    g.fillText('الفترة: ' + ev.date + (ev.endDate > ev.date ? ' إلى ' + ev.endDate : '') + (ev.place ? ' · ' + ev.place : ''), W / 2, y + 100);
    g.fillStyle = ink; g.font = '400 36px ' + fam; g.textAlign = 'center';
    g.fillText('مدير المركز', W - 420, H - 190); g.fillText('التاريخ: ' + (bs.S().today || ''), 420, H - 190);
    g.strokeStyle = '#9aa7aa'; g.lineWidth = 2; [[W - 420], [420]].forEach(function(a){ g.beginPath(); g.moveTo(a[0] - 200, H - 230); g.lineTo(a[0] + 200, H - 230); g.stroke(); });
    g.fillStyle = '#9aa7aa'; g.font = '400 26px ' + fam; g.fillText('Creative Design · بصمة', W / 2, H - 100);
    c.toBlob(function(b){ var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'شهادة-' + p.name.replace(/\s+/g, '-') + '.png'; document.body.appendChild(a); a.click(); setTimeout(function(){ a.remove(); URL.revokeObjectURL(a.href); }, 4000); bs.toast('تم إنشاء الشهادة'); }, 'image/png');
    window.__lastCert = c;
  }
})();

/* ===== زر الوضع الليلي/النهاري خارج المنصة (بوابة الدخول والصفحات العامة) ===== */
(function(){
  function build(){
    if (document.getElementById('gateTheme')) return;
    var src = document.getElementById('themeBtn'); if (!src) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'gateTheme'; b.className = 'ibtn'; b.setAttribute('aria-label', 'تبديل الوضع الليلي والنهاري'); b.title = 'الوضع الليلي / النهاري';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
    b.onclick = function(){ var t = document.getElementById('themeBtn'); if (t && t.onclick) t.onclick(); };
    document.body.appendChild(b);
  }
  var st = document.createElement('style'); st.textContent = '#gateTheme{position:fixed;top:max(10px,env(safe-area-inset-top));inset-inline-start:auto;left:148px;z-index:60;width:40px;height:40px;border-radius:50%;display:none;align-items:center;justify-content:center;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.28);color:#fff;cursor:pointer;backdrop-filter:blur(8px);transition:transform .2s,background-color .2s}#gateTheme:hover{transform:translateY(-1px) scale(1.06);background:rgba(255,255,255,.24)}#gateTheme.on{display:inline-flex}';
  document.head.appendChild(st);
  function sync(){ build(); var g = document.getElementById('gateTheme'), t = document.getElementById('themeBtn'); if (!g || !t) return; var inside = t.offsetParent !== null && getComputedStyle(t).visibility !== 'hidden'; g.classList.toggle('on', !inside); }
  new MutationObserver(sync).observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style']});
  setInterval(sync, 800); sync();
})();

/* ===== لوحة تحكم المالك: تخصيص المنصة دون كود (الهوية، الألوان، الخطوط، حجم العرض، أقسام الرئيسية) ===== */
(function(){
  var cmsTok = '', editing = false, ov = null, gateOv = null, origSet = null;
  var FONT_AREAS = [['fontHead','خط العناوين'],['fontBody','خط النصوص'],['fontNum','خط الأرقام والساعة'],['fontCard','خط البطاقات والشهادات']];
  var KEEP = ['start','grace','end','workdays','idle','mask','msg','catTimes','maxAbs','certFrom','certTitle','allowPortal','allowReg','logo','certTpl','license','hiddenIds'];
  function B(){ return window.__bs; }
  function byId(id){ return document.getElementById(id); }
  function uid(){ if (crypto.randomUUID) return crypto.randomUUID(); var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.prototype.map.call(a, function(b){ return ('0'+b.toString(16)).slice(-2); }).join(''); }
  function say(m, e){ if (B() && B().toast) B().toast(m, !!e); }
  function curS(){ return (B() && B().S && B().S()) || {}; }
  function isOwnerSession(){ var S = curS(); return !!(S.tok && S.user && S.user.r === 'owner'); }
  async function cmsApi(a, d, noTok){
    var S = curS(); if (!S.srv) throw new Error('المنصة غير مرتبطة بخادم بعد');
    var body = JSON.stringify({a: a, t: (noTok ? undefined : (cmsTok || S.tok || undefined)), d: d || {}, n: uid(), ts: Date.now() + (S.skew || 0)});
    var r;
    try { r = await fetch(S.srv, {method:'POST', body: body, headers:{'Content-Type':'text/plain;charset=utf-8'}, cache:'no-store', credentials:'omit', redirect:'follow'}); }
    catch(e){ throw new Error('تعذّر الاتصال بالخادم، تحقق من الإنترنت'); }
    var j; try { j = await r.json(); } catch(e){ throw new Error('استجابة غير صالحة من الخادم'); }
    if (!j.ok) throw new Error(j.e || 'خطأ');
    return j;
  }
  /* ---- الانعكاس الفوري للهوية المرئية ---- */
  function mix(h1, h2, p){ h1 = h1.replace('#',''); h2 = h2.replace('#',''); function v(h,i){ return parseInt(h.substr(i,2),16); } var o = []; for (var i = 0; i < 6; i += 2) o.push(('0'+Math.round(v(h1,i)*(1-p)+v(h2,i)*p).toString(16)).slice(-2)); return '#'+o.join(''); }
  function applyLook(set){
    set = set || {};
    var f = Math.max(80, Math.min(140, Number(set.fscale) || 100));
    try { document.body.style.zoom = f === 100 ? '' : String(f/100); } catch(e){}
    var rt = document.documentElement.style;
    var c = /^#[0-9a-fA-F]{6}$/.test(set.color || '') ? String(set.color) : '';
    if (c && c.toUpperCase() !== '#0F3B3A'){ rt.setProperty('--deep', c); rt.setProperty('--deep2', mix(c, '#FFFFFF', 0.16)); }
    else { rt.removeProperty('--deep'); rt.removeProperty('--deep2'); }
    var css = '';
    if (String(set.layHero) === '0') css += '#v-home .hero{display:none!important}';
    if (String(set.layStats) === '0') css += '#v-home #stats{display:none!important}';
    if (String(set.layToday) === '0') css += '#v-home .head,#v-home #board{display:none!important}';
    var st = byId('cmsLay'); if (!st){ st = document.createElement('style'); st.id = 'cmsLay'; document.head.appendChild(st); }
    st.textContent = css;
  }
  function brandNow(set){
    set = set || {};
    var bn = byId('brandName'); if (bn) bn.textContent = set.hdrName || set.org || 'بصمة';
    var bs2 = byId('brandSub'); if (bs2) bs2.textContent = set.sub || 'منصة الحضور الذكي';
    var ho = byId('homeOrg'); if (ho) ho.textContent = set.org || '';
    var so = byId('scanOrg'); if (so) so.textContent = set.org || '';
    document.title = (set.org ? set.org + ' | ' : '') + 'بصمة';
  }
  var cachedLook = {}; try { cachedLook = JSON.parse(localStorage.getItem('basma_cmslook') || '{}'); } catch(e){}
  applyLook(cachedLook);
  setInterval(function(){ if (editing) return; var S = curS(); var set = (S.set && Object.keys(S.set).length) ? S.set : cachedLook; applyLook(set); }, 1500);
  /* ---- قراءة النموذج ---- */
  function readForm(){
    var o = {
      org: byId('cmsOrg').value.trim(), hdrName: byId('cmsHdr').value.trim(), sub: byId('cmsSub').value.trim(),
      color: byId('cmsColor').value, fscale: Number(byId('cmsScale').value) || 100,
      layHero: byId('cmsLayHero').checked ? 1 : 0, layStats: byId('cmsLayStats').checked ? 1 : 0, layToday: byId('cmsLayToday').checked ? 1 : 0
    };
    FONT_AREAS.forEach(function(a){ o[a[0]] = byId('cmsF_'+a[0]).value; });
    return o;
  }
  function preview(){ var f = readForm(); byId('cmsScaleV').textContent = f.fscale + '٪'; applyLook(f); if (window.basmaApplyFonts) window.basmaApplyFonts(f); brandNow(f); }
  /* ---- نافذة كلمة المرور ---- */
  function openGate(){
    if (gateOv){ gateOv.hidden = false; var p = byId('cmsGatePass'); if (p){ p.value=''; p.focus(); } return; }
    gateOv = document.createElement('div'); gateOv.className = 'cms-ov'; gateOv.id = 'cmsGateOv';
    gateOv.innerHTML = '<div class="cms-card cms-gate"><div class="cms-head"><b>لوحة تحكم المالك</b><button type="button" class="cms-x" id="cmsGateX" aria-label="إغلاق">✕</button></div>'
      + '<div class="cms-body"><p class="cms-tip">هذه اللوحة مخصصة لمالك المنصة — أدخل كلمة مرور الإدارة للمتابعة.</p>'
      + '<label class="f">كلمة مرور الإدارة<input class="in" type="password" id="cmsGatePass" inputmode="text" autocomplete="off" placeholder="••••••••"></label>'
      + '<div class="cms-err" id="cmsGateErr"></div></div>'
      + '<div class="cms-foot"><button type="button" class="btn gold" id="cmsGateGo">دخول</button></div></div>';
    document.body.appendChild(gateOv);
    byId('cmsGateX').onclick = function(){ gateOv.hidden = true; };
    async function go(){
      var err = byId('cmsGateErr'), p = byId('cmsGatePass').value; err.textContent = '';
      if (!p){ err.textContent = 'اكتب كلمة المرور'; return; }
      var b = byId('cmsGateGo'); b.disabled = true; b.textContent = 'جارٍ التحقق…';
      try { var r = await cmsApi('login', {u: 'admin', p: p}, true); cmsTok = r.t; gateOv.hidden = true; openEditor(); }
      catch(e){ err.textContent = e.message; }
      finally { b.disabled = false; b.textContent = 'دخول'; }
    }
    byId('cmsGateGo').onclick = go;
    byId('cmsGatePass').addEventListener('keydown', function(e){ if (e.key === 'Enter'){ e.preventDefault(); go(); } });
    setTimeout(function(){ byId('cmsGatePass').focus(); }, 60);
  }
  /* ---- نافذة المحرر ---- */
  async function openEditor(){
    var set;
    if (isOwnerSession()) set = curS().set || {};
    else { try { var r = await cmsApi('bootstrap', {}); set = r.settings || {}; } catch(e){ cmsTok = ''; say(e.message, true); return; } }
    origSet = JSON.parse(JSON.stringify(set));
    buildEditor(origSet);
  }
  function buildEditor(set){
    editing = true;
    if (!ov){
      ov = document.createElement('div'); ov.className = 'cms-ov'; ov.id = 'cmsOv';
      var fonts = Object.keys(window.BASMA_FONT_LIB || {});
      var fontRows = FONT_AREAS.map(function(a){
        return '<label class="f">' + a[1] + '<select class="in" id="cmsF_' + a[0] + '"><option value="">الافتراضي</option>' + fonts.map(function(n){ return '<option value="' + n + '">' + n + '</option>'; }).join('') + '</select></label>';
      }).join('');
      ov.innerHTML = '<div class="cms-card"><div class="cms-head"><b>لوحة تحكم المالك</b><button type="button" class="cms-x" id="cmsX" aria-label="إغلاق">✕</button></div>'
        + '<div class="cms-body">'
        + '<div class="cms-sec">الهوية</div>'
        + '<label class="f">اسم المؤسسة<input class="in" id="cmsOrg" maxlength="70"></label>'
        + '<label class="f">الاسم الظاهر في الترويسة (اختياري)<input class="in" id="cmsHdr" maxlength="40" placeholder="يُستخدم اسم المؤسسة عند تركه فارغًا"></label>'
        + '<label class="f">الوصف المختصر<input class="in" id="cmsSub" maxlength="70"></label>'
        + '<label class="f">اللون الرئيسي للمنصة<span class="cms-colorrow"><input type="color" class="cms-color" id="cmsColor"><span class="cms-colorval" id="cmsColorV"></span></span></label>'
        + '<div class="cms-sec">الخطوط</div>' + fontRows
        + '<div class="cms-sec">العرض</div>'
        + '<label class="f">حجم العرض العام<span class="cms-scalerow"><input type="range" id="cmsScale" min="85" max="130" step="5"><b class="cms-scaleval" id="cmsScaleV"></b></span></label>'
        + '<div class="cms-sec">أقسام الصفحة الرئيسية</div>'
        + '<label class="cms-chk"><input type="checkbox" id="cmsLayHero"><span>الساعة والترحيب</span></label>'
        + '<label class="cms-chk"><input type="checkbox" id="cmsLayStats"><span>شريط الإحصائيات</span></label>'
        + '<label class="cms-chk"><input type="checkbox" id="cmsLayToday"><span>لوحة اليوم</span></label>'
        + '<p class="cms-tip">كل تعديل يظهر معاينة فورية خلف هذه النافذة، ولا يُعتمد نهائيًا إلا بعد الحفظ.</p>'
        + '</div>'
        + '<div class="cms-foot"><button type="button" class="btn gold" id="cmsSave">حفظ التعديلات</button><button type="button" class="btn glass" id="cmsCancel">تراجع</button></div></div>';
      document.body.appendChild(ov);
      byId('cmsX').onclick = cancelEditor; byId('cmsCancel').onclick = cancelEditor;
      ov.querySelectorAll('input,select').forEach(function(el){ el.addEventListener('input', preview); el.addEventListener('change', preview); });
      byId('cmsSave').onclick = saveEditor;
    }
    ov.hidden = false;
    byId('cmsOrg').value = set.org || ''; byId('cmsHdr').value = set.hdrName || ''; byId('cmsSub').value = set.sub || '';
    byId('cmsColor').value = /^#[0-9a-fA-F]{6}$/.test(set.color || '') ? set.color : '#0B2A2C';
    byId('cmsScale').value = Math.max(85, Math.min(130, Number(set.fscale) || 100));
    byId('cmsLayHero').checked = String(set.layHero) !== '0';
    byId('cmsLayStats').checked = String(set.layStats) !== '0';
    byId('cmsLayToday').checked = String(set.layToday) !== '0';
    FONT_AREAS.forEach(function(a){ byId('cmsF_'+a[0]).value = set[a[0]] || ''; });
    preview();
  }
  function cancelEditor(){
    editing = false; if (ov) ov.hidden = true;
    var set = origSet || curS().set || cachedLook;
    applyLook(set); if (window.basmaApplyFonts) window.basmaApplyFonts(set); brandNow(set);
  }
  async function saveEditor(){
    var f = readForm();
    if (!f.org){ say('اسم المؤسسة مطلوب', true); return; }
    var d = {}; KEEP.forEach(function(k){ if (origSet && origSet[k] !== undefined) d[k] = origSet[k]; });
    Object.keys(f).forEach(function(k){ d[k] = f[k]; });
    var b = byId('cmsSave'); b.disabled = true; b.textContent = 'جارٍ الحفظ…';
    try {
      var r = await cmsApi('settingsSave', d);
      var res = r.settings || {};
      var S = curS(); if (S.set) S.set = res;
      origSet = JSON.parse(JSON.stringify(res));
      try { localStorage.setItem('basma_cmslook', JSON.stringify({fscale: res.fscale, color: res.color, layHero: res.layHero, layStats: res.layStats, layToday: res.layToday})); cachedLook = JSON.parse(localStorage.getItem('basma_cmslook') || '{}'); } catch(e){}
      applyLook(res); if (window.basmaApplyFonts) window.basmaApplyFonts(res); brandNow(res);
      editing = false; ov.hidden = true;
      say('حُفظت التعديلات وانعكست على المنصة فورًا');
    } catch(e){ say(e.message, true); }
    finally { b.disabled = false; b.textContent = 'حفظ التعديلات'; }
  }
  function openCms(){ if (isOwnerSession()) openEditor(); else openGate(); }
  /* ---- نقاط الدخول: أيقونة الإعدادات + رابط البوابة ---- */
  function inject(){
    var t = byId('themeBtn');
    if (t && !byId('cmsBtn')){
      var b = document.createElement('button'); b.type = 'button'; b.id = 'cmsBtn'; b.className = 'ibtn'; b.title = 'لوحة تحكم المالك'; b.setAttribute('aria-label', 'لوحة تحكم المالك');
      b.innerHTML = '<svg><use href="#i-gear"/></svg>';
      b.onclick = openCms;
      t.parentNode.insertBefore(b, t);
    }
    var g = byId('lgChangeSrv');
    if (g && !byId('cmsGateLink')){
      var l = document.createElement('button'); l.type = 'button'; l.id = 'cmsGateLink'; l.className = 'linkish'; l.textContent = 'لوحة تحكم المالك';
      l.onclick = openCms;
      g.parentNode.insertBefore(l, g.nextSibling);
    }
  }
  new MutationObserver(inject).observe(document.documentElement, {childList: true, subtree: true});
  inject();
})();
