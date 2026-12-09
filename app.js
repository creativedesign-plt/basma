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
const ss = { get(k){ try { return sessionStorage.getItem(k); } catch(e){ return null; } }, set(k,v){ try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k,v); } catch(e){} } };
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
function fonts(){ return fontsReady || (fontsReady = Promise.all(['700 40px "El Messiri"','600 40px "Readex Pro"','400 30px "Readex Pro"'].map(f => document.fonts.load(f).catch(() => 0)))); }
let logoImg = null, logoSrc = '';
async function getLogo(src){ if (!src) return null; if (src === logoSrc) return logoImg; try { logoImg = await loadImg(src); logoSrc = src; } catch(e){ logoImg = null; } return logoImg; }
function shade(hex, k){ const n = parseInt(String(hex||'#0F3B3A').slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1+k) : v + (255 - v) * k))); return '#' + [f(r),f(g),f(b)].map(v => v.toString(16).padStart(2,'0')).join(''); }
async function drawCard(cv, p, code, set){
  await fonts(); set = set || S.set;
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, col = set.color || '#0F3B3A';
  g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,W,H); g.direction = 'rtl';
  g.save(); g.beginPath(); g.roundRect(0,0,W,H,34); g.clip();
  g.fillStyle = '#FBFAF6'; g.fillRect(0,0,W,H);
  const gr = g.createLinearGradient(W,0,0,170); gr.addColorStop(0, shade(col,.12)); gr.addColorStop(1, shade(col,-.35));
  g.fillStyle = gr; g.fillRect(0,0,W,170);
  // خطوط البصمة على رأس البطاقة
  g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 2;
  for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse(150, 200, 30 + i*22, 40 + i*27, 0, Math.PI*1.04, Math.PI*1.96); g.stroke(); }
  g.fillStyle = '#4A9A94'; g.fillRect(0,170,W,7);
  // الشعار والمؤسسة
  const lg = await getLogo(set.logo);
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(W-150, 30, 112, 112, 28); g.fill();
  if (lg) { const k = Math.min(92/lg.width, 92/lg.height); g.drawImage(lg, W-94 - lg.width*k/2, 86 - lg.height*k/2, lg.width*k, lg.height*k); }
  else { g.fillStyle = col; g.font = '700 54px "El Messiri"'; g.textAlign = 'center'; g.fillText('ب', W-94, 104); }
  g.textAlign = 'right'; g.fillStyle = '#fff'; g.font = '700 40px "El Messiri"'; g.fillText(fit(g, set.org || 'المؤسسة', 560), W-176, 84);
  g.fillStyle = 'rgba(255,255,255,.78)'; g.font = '400 24px "Readex Pro"'; g.fillText(fit(g, set.sub || 'بطاقة الحضور', 560), W-176, 124);
  // الصورة
  const px = W-58-196, py = 216;
  g.fillStyle = '#EEF0EC'; g.beginPath(); g.roundRect(px, py, 196, 236, 26); g.fill();
  if (p.photo) { try { const im = await loadImg(p.photo); g.save(); g.beginPath(); g.roundRect(px, py, 196, 236, 26); g.clip(); const k = Math.max(196/im.width, 236/im.height); g.drawImage(im, px + 98 - im.width*k/2, py + 118 - im.height*k/2, im.width*k, im.height*k); g.restore(); } catch(e){} }
  else { g.fillStyle = shade(col,.55); g.font = '700 74px "El Messiri"'; g.textAlign = 'center'; g.fillText(initials(p.name).replace(' ',''), px+98, py+146); g.textAlign = 'right'; }
  g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.roundRect(px, py, 196, 236, 26); g.stroke();
  // البيانات
  const tx = px - 30; g.textAlign = 'right';
  g.fillStyle = '#0B2A2C'; g.font = '600 40px "Readex Pro"';
  const nm = wrap(g, p.name || '', 380); nm.slice(0,2).forEach((l, i) => g.fillText(l, tx, 262 + i*50));
  let y = 262 + Math.min(2, nm.length) * 50 + 4;
  g.fillStyle = col; g.font = '600 26px "Readex Pro"'; g.fillText([p.cat, p.dept].filter(Boolean).join(' · '), tx, y); y += 44;
  if (p.emp) { g.fillStyle = '#56686A'; g.font = '400 24px "Readex Pro"'; g.fillText('الرقم: ' + p.emp, tx, y); }
  // QR
  g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.12)'; g.shadowBlur = 18; g.beginPath(); g.roundRect(46, 206, 290, 290, 26); g.fill(); g.shadowBlur = 0;
  drawQR(g, code, 58, 218, 266, shade(col,-.45));
  g.textAlign = 'center'; g.fillStyle = '#8B9A9B'; g.font = '400 19px "Readex Pro"'; g.fillText('امسح للتسجيل', 191, 528);
  // التذييل
  g.fillStyle = '#F1EEE6'; g.fillRect(0, H-62, W, 62);
  g.textAlign = 'right'; g.fillStyle = '#56686A'; g.font = '400 19px "Readex Pro"'; g.fillText('هذه البطاقة شخصية ومؤمّنة بتوقيع رقمي — لا يجوز إعارتها', W-40, H-24);
  g.textAlign = 'left'; g.fillStyle = '#2F7A76'; g.font = '700 22px "El Messiri"'; g.fillText('بصمة', 40, H-23);
  g.restore();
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
  try { pubInfo = await api('pubInfo', {}, {noTok:true});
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
  box.innerHTML = evs.map(e => `<button type="button" class="vcard" data-id="${esc(e.id)}" ${e.left === 0 ? 'disabled' : ''}>
    <span class="vdate"><b>${esc(e.date.slice(8))}</b><small>${esc(new Intl.DateTimeFormat('ar-SA-u-ca-gregory',{month:'short'}).format(new Date(e.date+'T12:00:00')))}</small></span>
    <span class="vt"><b>${esc(e.name)}</b><small>${esc([e.place, e.start && t12(e.start)].filter(Boolean).join(' · '))}</small>${e.desc ? `<small>${esc(e.desc)}</small>` : ''}</span>
    <span class="vleft">${e.left === 0 ? 'مكتمل' : e.left != null ? 'متبقٍ ' + e.left : 'مفتوح'}${e.cert ? '<i>شهادة</i>' : ''}</span></button>`).join('');
  qa('.vcard', box).forEach(b => b.onclick = () => pickEvent(b.dataset.id));
  const want = new URLSearchParams(location.search).get('ev') || (location.hash.match(/^#ev-([\w]+)/) || [])[1];
  if (want && evs.some(e => e.id === want) && !pickEv) pickEvent(want);
}
function pickEvent(id){
  pickEv = (pubInfo.events || []).find(e => e.id === id); if (!pickEv) return;
  $('vSel').innerHTML = `<b>${esc(pickEv.name)}</b><small>${esc(dDate(pickEv.date))}${pickEv.start ? ' · ' + t12(pickEv.start) : ''}${pickEv.place ? ' · ' + esc(pickEv.place) : ''}</small>`;
  $('vEvents').hidden = true; $('vForm').hidden = false; $('vName').focus();
}
async function register(){
  const err = $('lgErr'); err.textContent = '';
  const d = {event: pickEv && pickEv.id, name: $('vName').value.trim(), phone: $('vPhone').value.trim(), cat: $('vCat').value, email: $('vMail').value.trim(), hp: $('vHp').value};
  if (d.name.split(/\s+/).length < 2) { err.textContent = 'اكتب اسمك الثنائي على الأقل'; return; }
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
  const set = {org: pubInfo && pubInfo.org, sub: r.event.name + ' — ' + r.event.date, logo: pubInfo && pubInfo.logo, color: pubInfo && pubInfo.color};
  await drawCard($('vtCard'), {name: r.name, cat: 'تذكرة فعالية', dept: r.event.place || '', emp: r.emp}, r.code, set);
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
    g.direction = 'rtl'; g.textAlign = 'center'; g.fillStyle = '#1b1b1b'; g.font = `700 ${Math.round(im.width/17)}px "El Messiri"`; g.fillText(my.person.name, im.width/2, im.height*.53);
    g.font = `400 ${Math.round(im.width/55)}px "Readex Pro"`; g.fillStyle = '#555'; g.fillText('صدرت بتاريخ ' + fmtG.format(new Date()) + ' — ' + fmtH.format(new Date()), im.width/2, im.height*.9);
    c.toBlob(x => saveBlob(x, 'شهادة-' + my.person.name + '.png'));
  } catch(e){ toast(e.message, true); } finally { busy(b, false); }
}

/* ================= التطبيق (الفريق) ================= */
async function startApp(){
  $('gate').hidden = true; $('portal').hidden = true; $('app').hidden = false;
  $('whoName').textContent = S.user.n; $('whoRole').textContent = S.user.rl; $('whoAv').textContent = (S.user.n || '؟').trim()[0];
  buildNav(); applyNeeds();
  try { await boot(); } catch(e){ toast(e.message, true); }
  const h = location.hash.replace('#',''); go(PAGES.some(p => p.k === h) ? h : (rank() === 2 ? 'scan' : 'home'));
  flushQueue();
}
async function boot(date){
  const r = await api('bootstrap', {date: date || undefined});
  S.set = r.settings || {}; S.people = r.people || []; S.att = r.att || []; S.events = r.events || []; S.today = r.today; S.cats = r.cats || []; S.roles = r.roles || {};
  S.skew = r.serverTime - Date.now(); index(); brand(); fillCats(); fillEvents(); renderAll();
}
function index(){ S.byId = {}; S.people.forEach(p => S.byId[p.id] = p); }
function brand(){
  const st = S.set; if (CFG.org) st.org = CFG.org; $('brandName').textContent = st.org || 'بصمة'; $('brandSub').textContent = st.sub || 'منصة الحضور الذكي';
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
  $('fCat').innerHTML = S.cats.map(c => `<option>${esc(c)}</option>`).join('');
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
  if (!('BarcodeDetector' in window)) { $('camMsg').textContent = 'متصفح هذا الجهاز لا يدعم قراءة الكاميرا. استخدم Chrome على أندرويد أو الكمبيوتر، أو قارئ باركود، أو اكتب الرقم.'; return; }
  try {
    det = det || new BarcodeDetector({formats: ['qr_code','code_128','code_39','ean_13']});
    const id = $('camSel').value;
    stream = await navigator.mediaDevices.getUserMedia({video: id ? {deviceId: {exact: id}} : {facingMode: 'environment', width: {ideal: 1280}}, audio: false});
    const v = $('video'); v.srcObject = stream; await v.play();
    v.hidden = false; $('camIdle').hidden = true; $('brk').hidden = false; $('sweep').hidden = false; $('camStop').hidden = false;
    const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    if (cams.length > 1) { $('camSel').hidden = false; $('camSel').innerHTML = cams.map((c,i) => `<option value="${esc(c.deviceId)}">${esc(c.label || 'كاميرا ' + (i+1))}</option>`).join(''); }
    const loop = async () => { if (!stream) return; try { const r = await det.detect(v); if (r[0]) onCode(r[0].rawValue); } catch(e){} scanLoop = setTimeout(loop, 220); };
    loop();
  } catch(e){ $('camMsg').textContent = 'تعذّر تشغيل الكاميرا: اسمح للمتصفح باستخدامها، أو افتح المنصة من رابطها المباشر (لا من داخل موقع آخر).'; }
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
  showTk(M[0], M[1], M[2], p, rec ? (r.res === 'out' ? rec.out : rec.in) : ''); beep(M[3]);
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
  const list = filt(S.people, cat, '', q).sort((a,b) => a.name.localeCompare(b.name,'ar'));
  $('peopleCount').textContent = list.length + ' شخص';
  fillDept($('bulkDept'), $('bulkCat').value);
  $('peopleList').innerHTML = list.slice(0, peopleLimit).map(p => `<div class="item" data-id="${esc(p.id)}">${av(p)}<div class="meta"><b>${esc(p.name)}</b><small>${esc([p.cat, p.dept, p.emp].filter(Boolean).join(' · '))}${p.hasPin ? ' · 🔑' : ''}${p.hasCert ? ' · 📜' : ''}</small></div>
    <div class="acts"><button class="icon-btn" data-a="card" title="البطاقة"><svg><use href="#i-card"/></svg></button><button class="icon-btn" data-a="pin" title="رمز دخول البوابة"><svg><use href="#i-key"/></svg></button><button class="icon-btn" data-a="cert" title="الشهادة"><svg><use href="#i-file"/></svg></button><button class="icon-btn" data-a="edit" title="تعديل"><svg><use href="#i-edit"/></svg></button>${can(4) ? '<button class="icon-btn danger" data-a="del" title="حذف"><svg><use href="#i-del"/></svg></button>' : ''}</div></div>`).join('')
    + (list.length > peopleLimit ? `<button class="btn" id="moreP">عرض المزيد (${list.length - peopleLimit})</button>` : '')
    || `<div class="empty"><svg><use href="#i-users"/></svg><p>لا يوجد أشخاص بعد. ارفع الجدول أو أضف يدويًا.</p></div>`;
  if ($('moreP')) $('moreP').onclick = () => { peopleLimit += 300; renderPeople(); };
}
function personAct(id, a){
  const p = S.byId[id]; if (!p) return;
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
  $('fName').value = p ? p.name : ''; $('fCat').value = p ? p.cat : (S.cats[0] || 'طالب'); $('fDept').value = p ? p.dept || '' : '';
  $('fEmp').value = p ? p.emp || '' : ''; $('fNid').value = p ? p.nid || '' : ''; $('fPhone').value = p ? String(p.phone || '').replace(/^966/, '0') : '';
  $('fMail').value = p ? p.email || '' : ''; $('fNote').value = p ? p.note || '' : '';
  $('fNid').pattern = p && /•/.test(p.nid || '') ? '.*' : '[0-9]{10}';
  setPhotoPrev(p && p.photo); $('fSave').textContent = p ? 'حفظ التعديل' : 'حفظ وإصدار البطاقة';
  if (p) $('personForm').scrollIntoView({behavior:'smooth', block:'start'}); $('fName').focus();
}
function setPhotoPrev(src){ $('fPhotoPrev').innerHTML = src ? `<img src="${esc(src)}" alt="">` : 'صورة'; $('fPhotoClear').hidden = !src; }
async function onPhoto(f){ if (!f) return; try { fPhoto = await shrinkImg(f, 260, 44000); setPhotoPrev(fPhoto); } catch(e){ toast(e.message, true); } }
async function savePerson(e){
  e.preventDefault(); const p = editId ? S.byId[editId] : null, nid = $('fNid').value.trim();
  const d = {id: editId || undefined, name: $('fName').value.trim(), cat: $('fCat').value, dept: $('fDept').value.trim(), emp: $('fEmp').value.trim(), phone: $('fPhone').value.trim(), email: $('fMail').value.trim(), note: $('fNote').value.trim()};
  if (/•/.test(nid)) d.keepNid = 1; else d.nid = nid;
  if (fPhoto !== null) d.photo = fPhoto; else if (p) d.keepPhoto = 1;
  busy($('fSave'), true);
  try { const r = await api('personSave', d); const np = r.person; const i = S.people.findIndex(x => x.id === np.id); i >= 0 ? S.people[i] = np : S.people.push(np); index(); fillCats();
    toast(editId ? 'تم حفظ التعديل' : 'تمت الإضافة وصدرت البطاقة'); const was = editId; editPerson(null); renderPeople(); if (!was) openCard(np, r.code);
  } catch(x){ toast(x.message, true); } finally { busy($('fSave'), false); }
}
let cardP = null, cardCode = '';
async function openCard(p, code){
  cardP = p; cardCode = code || '';
  if (!cardCode) { try { cardCode = (await api('cardCodes', {ids: [p.id]})).codes[p.id]; } catch(e){ return toast(e.message, true); } }
  await drawCard($('cardCanvas'), p, cardCode); openModal('mCard');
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
      return {name: g('name').replace(/\s+/g, ' '), cat: S.cats.includes(g('cat')) ? g('cat') : '', dept, emp: g('emp').replace(/\.0$/, ''), nid: g('nid').replace(/\D/g, ''), phone, email: g('email'), note: g('note')}; }).filter(x => x.name.length > 2);
    const found = Object.keys(map).map(k => ({name:'الاسم', cat:'الصفة', grade:'الصف', cls:'الفصل/القسم', emp:'الرقم', nid:'الهوية', phone:'الجوال', email:'البريد', note:'ملاحظات'}[k])).join('، ');
    $('impSub').textContent = impList.length + ' اسم · الأعمدة المقروءة: ' + found;
    $('impBody').innerHTML = `<div class="row" style="margin-bottom:12px"><label class="f" style="flex:1">الصفة لمن ليس له صفة في الجدول<select class="in" id="impCat">${S.cats.map(c => `<option ${c === defCat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label></div>
      <div class="tbl-wrap"><table><thead><tr><th>الاسم</th><th>الصفة</th><th>الصف/القسم</th><th>الرقم</th><th>الجوال</th></tr></thead><tbody>${impList.slice(0, 8).map(x => `<tr><td>${esc(x.name)}</td><td>${esc(x.cat || '—')}</td><td>${esc(x.dept)}</td><td class="num">${esc(x.emp)}</td><td class="num">${esc(x.phone)}</td></tr>`).join('')}</tbody></table></div>
      ${impList.length > 8 ? `<p class="muted small">و${impList.length - 8} آخرين…</p>` : ''}
      <p class="muted small">من له نفس الرقم أو الهوية يُحدَّث ولا يتكرر.</p>
      <div class="row" style="margin-top:14px"><button class="btn gold" id="impGo">استيراد ${impList.length} وإصدار البطاقات</button><span class="muted small" id="impProg"></span></div>`;
    $('impGo').onclick = runImport; openModal('mImport');
  } catch(e){ toast(e.message || 'تعذّرت قراءة الملف', true); }
  finally { $('importInput').value = ''; }
}
async function runImport(){
  const cat = $('impCat').value, list = impList.map(x => Object.assign({}, x, {cat: x.cat || cat})); let a = 0, u = 0, s = 0;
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
  $('eventList').innerHTML = evs.map(e => `<div class="item" data-id="${esc(e.id)}"><span class="ev-date"><b>${esc(String(e.date).slice(8,10))}</b><small>${esc(String(e.date).slice(5,7))}/${esc(String(e.date).slice(0,4))}</small></span>
    <div class="meta"><b>${esc(e.name)}</b><small>${esc([e.place, e.start && t12(String(e.start).slice(0,5)), 'المسجلون ' + (reg[e.id] || 0) + (+e.cap ? '/' + e.cap : ''), +e.open ? 'التسجيل مفتوح' : 'التسجيل مغلق'].filter(Boolean).join(' · '))}</small></div>
    <div class="acts"><button class="icon-btn" data-a="qr" title="رابط وQR التسجيل"><svg><use href="#i-mark"/></svg></button><button class="icon-btn" data-a="scan" title="تسجيل الحضور"><svg><use href="#i-finger"/></svg></button><button class="icon-btn" data-a="log" title="السجل"><svg><use href="#i-chart"/></svg></button><button class="icon-btn" data-a="edit" title="تعديل"><svg><use href="#i-edit"/></svg></button>${can(4) ? '<button class="icon-btn danger" data-a="del" title="حذف"><svg><use href="#i-del"/></svg></button>' : ''}</div></div>`).join('')
    || `<div class="empty"><svg><use href="#i-event"/></svg><h3>لا توجد فعاليات</h3><p>أنشئ فعالية، وشارك رابطها أو الـQR مع الجمهور ليسجلوا ويستلموا تذاكرهم.</p></div>`;
  if (!evEdit && !$('evDate').value) $('evDate').value = S.today;
}
function evAct(id, a){
  const e = S.events.find(x => x.id === id); if (!e) return;
  if (a === 'scan') { go('scan'); $('scanEvent').value = id; return; }
  if (a === 'log') { go('reports'); repTab('day'); $('logEvent').value = id; $('logDate').value = String(e.date).slice(0,10); loadDay(); return; }
  if (a === 'qr') { const url = orgLink() + '#ev-' + id; return ask(e.name, 'رابط تسجيل الجمهور في هذه الفعالية', [], {info: `<div class="linkbox"><canvas id="evQr" width="240" height="240"></canvas><div style="min-width:0;flex:1"><code class="num">${esc(url)}</code><div class="row" style="margin-top:10px"><button type="button" class="btn sm" id="evCopy">نسخ</button><button type="button" class="btn sm" id="evQrSave">حفظ QR</button></div></div></div>`, okText: 'إغلاق', after(){ qrCanvas($('evQr'), url); $('evCopy').onclick = () => copy(url); $('evQrSave').onclick = () => qrPoster(url, e.name, 'سجّل حضورك واستلم تذكرتك'); }}); }
  if (a === 'edit') { evEdit = id; $('evTitle').textContent = 'تعديل الفعالية'; $('evCancel').hidden = false; $('evName').value = e.name; $('evPlace').value = e.place || ''; $('evDate').value = String(e.date).slice(0,10); $('evStart').value = String(e.start || '').slice(0,5); $('evEnd').value = String(e.end || '').slice(0,5); $('evDesc').value = e.desc || ''; $('evCap').value = +e.cap || 0; $('evOpen').checked = +e.open === 1; $('evCert').checked = +e.cert === 1; $('evName').focus(); return; }
  if (a === 'del') ask('حذف الفعالية؟', e.name, [], {danger:true}).then(ok => ok && api('eventDelete', {id}).then(() => { S.events = S.events.filter(x => x.id !== id); fillEvents(); renderEvents(); }).catch(x => toast(x.message, true)));
}
function resetEv(){ evEdit = ''; $('eventForm').reset(); $('evTitle').textContent = 'فعالية جديدة'; $('evCancel').hidden = true; $('evDate').value = S.today; $('evOpen').checked = $('evCert').checked = true; $('evCap').value = 0; }
async function saveEvent(e){
  e.preventDefault();
  const d = {id: evEdit || undefined, name: $('evName').value.trim(), place: $('evPlace').value.trim(), date: $('evDate').value, start: $('evStart').value, end: $('evEnd').value, desc: $('evDesc').value.trim(), cap: +$('evCap').value || 0, open: $('evOpen').checked ? 1 : 0, cert: $('evCert').checked ? 1 : 0};
  try { const r = await api('eventSave', d); const i = S.events.findIndex(x => x.id === r.event.id); i >= 0 ? S.events[i] = r.event : S.events.push(r.event); fillEvents(); resetEv(); renderEvents(); toast('حُفظت الفعالية'); } catch(x){ toast(x.message, true); }
}
function copy(t){ (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('نُسخ الرابط')).catch(() => { prompt('انسخ الرابط', t); }); }
async function qrPoster(url, title, sub){
  await fonts(); const c = document.createElement('canvas'); c.width = 1200; c.height = 1500; const g = c.getContext('2d'), col = S.set.color || '#0F3B3A';
  const gr = g.createLinearGradient(0,0,0,1500); gr.addColorStop(0, shade(col,.1)); gr.addColorStop(1, shade(col,-.45)); g.fillStyle = gr; g.fillRect(0,0,1200,1500);
  g.strokeStyle = 'rgba(234,199,131,.12)'; g.lineWidth = 3; for (let i = 0; i < 22; i++) { g.beginPath(); g.ellipse(600, 1580, 60 + i*34, 80 + i*44, 0, Math.PI, Math.PI*2); g.stroke(); }
  const lg = await getLogo(S.set.logo); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(530, 70, 140, 140, 36); g.fill(); if (lg) { const k = Math.min(112/lg.width, 112/lg.height); g.drawImage(lg, 600 - lg.width*k/2, 140 - lg.height*k/2, lg.width*k, lg.height*k); }
  g.direction = 'rtl'; g.textAlign = 'center'; g.fillStyle = '#EAC783'; g.font = '600 34px "Readex Pro"'; g.fillText(S.set.org || '', 600, 270);
  g.fillStyle = '#fff'; g.font = '700 76px "El Messiri"'; wrap(g, title, 1000).slice(0,2).forEach((l, i) => g.fillText(l, 600, 370 + i*88));
  g.fillStyle = '#FBFAF6'; g.beginPath(); g.roundRect(270, 520, 660, 660, 56); g.fill(); drawQR(g, url, 300, 550, 600, shade(col,-.4));
  g.fillStyle = '#fff'; g.font = '600 42px "Readex Pro"'; g.fillText(sub, 600, 1270); g.fillStyle = '#EAC783'; g.font = '700 34px "El Messiri"'; g.fillText('بصمة — منصة الحضور الذكي', 600, 1420);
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
  $('sColor').value = /^#[0-9a-f]{6}$/i.test(st.color || '') ? st.color : '#0F3B3A'; $('sIdle').value = String(st.idle || 30); $('sMask').value = String(+st.mask === 0 ? 0 : 1); $('sMsg').value = st.msg || '';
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
  if (sLogo !== undefined) d.logo = sLogo; else d.logo = S.set.logo || '';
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
  $('peopleSearch').oninput = debounce(() => { peopleLimit = 120; renderPeople(); }, 150); $('peopleCat').onchange = renderPeople;
  $('bulkCat').onchange = () => fillDept($('bulkDept'), $('bulkCat').value);
  $('peopleList').onclick = e => { const b = e.target.closest('[data-a]'); if (b) personAct(b.closest('[data-id]').dataset.id, b.dataset.a); };
  $('personForm').onsubmit = savePerson; $('formNew').onclick = () => editPerson(null); $('fCancel').onclick = () => editPerson(null);
  $('fPhoto').onchange = e => onPhoto(e.target.files[0]); $('fPhotoCam').onchange = e => onPhoto(e.target.files[0]); $('fPhotoClear').onclick = () => { fPhoto = ''; setPhotoPrev(''); };
  $('importInput').onchange = e => importFile(e.target.files[0]);
  const dz = $('dropZone'); ['dragenter','dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('over'); })); ['dragleave','drop'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.remove('over'); })); dz.addEventListener('drop', e => importFile(e.dataTransfer.files[0]));
  $('tplBtn').onclick = () => xlsx([['الاسم','الصفة','الصف أو القسم','رقم الطالب أو الموظف','رقم الهوية','الجوال','البريد','ملاحظات'], ['محمد أحمد علي','طالب','ثالث ابتدائي / أ','1001','','0500000000','',''], ['سارة خالد','معلمة','العلوم','T-21','','','',''], ['فهد ناصر','متدرب','دورة القيادة','C-305','','','','']], 'نموذج-بصمة');
  $('zipBtn').onclick = () => bulkCards('zip'); $('printBtn').onclick = () => bulkCards('print');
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
  if (t && u && S.srv) { S.tok = t; try { S.user = JSON.parse(u); } catch(e){} if (S.user) { try { if (S.user.r === 'member') await startPortal(); else { await api('me', {}); await startApp(); } } catch(e){ endSession(''); } } }
}
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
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
  if ((!LS.g('basma_welcome') || /[?&]welcome=1/.test(qs)) && !hasSession && !deep) {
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
