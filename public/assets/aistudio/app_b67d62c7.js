'use strict';
/* GAMURA Sense — zero storage, zero API keys, zero third-party requests. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mod = (a, n) => ((a % n) + n) % n;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/* ---------- i18n (in-memory only; auto-detected from device language) ---------- */
const T = {
  en: { sound:'Sound',level:'Level',compass:'Compass',motion:'Motion',device:'Device',start:'Start',stop:'Stop',reset:'Reset',share:'Share',calibrate:'Calibrate',min:'Min',avg:'Avg',max:'Max',peak:'Peak',shakes:'Shakes',
    enable:'Enable motion sensors',gateText:'This tool needs motion & orientation access.',
    soundNote:'Approximate, uncalibrated reading from your microphone. Audio never leaves your device and is never recorded.',
    levelNote:'Lay your phone flat. Tap Calibrate to set zero on any surface.',
    compassNote:'Hold flat, away from magnets and metal. Move in a figure-8 to calibrate.',
    motionNote:'Measures acceleration in g. At rest ≈ 1.00 g. Free fall ≈ 0 g.',
    quiet:'Quiet',normal:'Normal',loud:'Loud',harmful:'Harmful with long exposure',level_ok:'Level',off_level:'Off level',still:'Still',moving:'Moving',freefall:'Free fall!',shaking:'Shaking',
    ping:'Test latency',install:'Install app',iosHint:'To install: tap Share, then Add to Home Screen.',language:'Language',privacy:'Privacy',
    privacyText:'Everything runs on your device. No accounts, no analytics, no storage, no API keys. Close the app and every reading is gone.',
    online:'Online',offline:'Offline',copied:'Copied to clipboard',denied:'Permission denied',unsupported:'Not supported on this device',tapStart:'Tap Start' },
  es: { sound:'Sonido',level:'Nivel',compass:'Brújula',motion:'Movimiento',device:'Dispositivo',start:'Iniciar',stop:'Detener',reset:'Reiniciar',share:'Compartir',calibrate:'Calibrar',min:'Mín',avg:'Prom',max:'Máx',peak:'Pico',shakes:'Sacudidas',
    enable:'Activar sensores',gateText:'Esta herramienta necesita acceso a los sensores de movimiento.',
    soundNote:'Lectura aproximada y sin calibrar del micrófono. El audio nunca sale de tu dispositivo ni se graba.',
    levelNote:'Coloca el teléfono plano. Toca Calibrar para fijar el cero en cualquier superficie.',
    compassNote:'Mantén el teléfono plano y lejos de imanes y metales. Haz un 8 en el aire para calibrar.',
    motionNote:'Mide la aceleración en g. En reposo ≈ 1,00 g. Caída libre ≈ 0 g.',
    quiet:'Silencio',normal:'Normal',loud:'Ruidoso',harmful:'Dañino con exposición prolongada',level_ok:'Nivelado',off_level:'Inclinado',still:'Quieto',moving:'En movimiento',freefall:'¡Caída libre!',shaking:'Sacudiendo',
    ping:'Probar latencia',install:'Instalar app',iosHint:'Para instalar: toca Compartir y luego Añadir a pantalla de inicio.',language:'Idioma',privacy:'Privacidad',
    privacyText:'Todo se ejecuta en tu dispositivo. Sin cuentas, analíticas, almacenamiento ni claves API. Al cerrar la app, todo se borra.',
    online:'En línea',offline:'Sin conexión',copied:'Copiado',denied:'Permiso denegado',unsupported:'No compatible con este dispositivo',tapStart:'Toca Iniciar' },
  fr: { sound:'Son',level:'Niveau',compass:'Boussole',motion:'Mouvement',device:'Appareil',start:'Démarrer',stop:'Arrêter',reset:'Réinitialiser',share:'Partager',calibrate:'Calibrer',min:'Min',avg:'Moy',max:'Max',peak:'Pic',shakes:'Secousses',
    enable:'Activer les capteurs',gateText:'Cet outil a besoin d’accéder aux capteurs de mouvement.',
    soundNote:'Mesure approximative et non calibrée du micro. L’audio ne quitte jamais votre appareil et n’est jamais enregistré.',
    levelNote:'Posez le téléphone à plat. Touchez Calibrer pour définir le zéro sur n’importe quelle surface.',
    compassNote:'Tenez-le à plat, loin des aimants et du métal. Faites un 8 dans l’air pour calibrer.',
    motionNote:'Mesure l’accélération en g. Au repos ≈ 1,00 g. Chute libre ≈ 0 g.',
    quiet:'Calme',normal:'Normal',loud:'Bruyant',harmful:'Nocif en cas d’exposition prolongée',level_ok:'De niveau',off_level:'Incliné',still:'Immobile',moving:'En mouvement',freefall:'Chute libre !',shaking:'Secoué',
    ping:'Tester la latence',install:'Installer l’app',iosHint:'Pour installer : touchez Partager, puis Sur l’écran d’accueil.',language:'Langue',privacy:'Confidentialité',
    privacyText:'Tout s’exécute sur votre appareil. Aucun compte, aucune analyse, aucun stockage, aucune clé API. Fermez l’app et tout disparaît.',
    online:'En ligne',offline:'Hors ligne',copied:'Copié',denied:'Autorisation refusée',unsupported:'Non pris en charge sur cet appareil',tapStart:'Touchez Démarrer' },
  hi: { sound:'ध्वनि',level:'लेवल',compass:'कम्पास',motion:'गति',device:'डिवाइस',start:'शुरू',stop:'रोकें',reset:'रीसेट',share:'शेयर',calibrate:'कैलिब्रेट',min:'न्यूनतम',avg:'औसत',max:'अधिकतम',peak:'शिखर',shakes:'झटके',
    enable:'मोशन सेंसर चालू करें',gateText:'इस टूल को मोशन और ओरिएंटेशन एक्सेस चाहिए।',
    soundNote:'माइक्रोफ़ोन से अनुमानित, बिना कैलिब्रेशन वाली रीडिंग। ऑडियो आपके डिवाइस से बाहर नहीं जाता और रिकॉर्ड नहीं होता।',
    levelNote:'फ़ोन को सपाट रखें। किसी भी सतह पर शून्य सेट करने के लिए कैलिब्रेट दबाएँ।',
    compassNote:'फ़ोन को सपाट पकड़ें, चुंबक और धातु से दूर। कैलिब्रेट करने के लिए हवा में 8 बनाएँ।',
    motionNote:'g में त्वरण मापता है। स्थिर ≈ 1.00 g। मुक्त पतन ≈ 0 g।',
    quiet:'शांत',normal:'सामान्य',loud:'तेज़',harmful:'लंबे समय तक सुनने पर हानिकारक',level_ok:'बराबर',off_level:'झुका हुआ',still:'स्थिर',moving:'हिल रहा है',freefall:'मुक्त पतन!',shaking:'हिलाया जा रहा है',
    ping:'लेटेंसी जाँचें',install:'ऐप इंस्टॉल करें',iosHint:'इंस्टॉल करने के लिए: शेयर दबाएँ, फिर होम स्क्रीन में जोड़ें।',language:'भाषा',privacy:'गोपनीयता',
    privacyText:'सब कुछ आपके डिवाइस पर चलता है। कोई अकाउंट, एनालिटिक्स, स्टोरेज या API कुंजी नहीं। ऐप बंद करते ही सारी रीडिंग मिट जाती है।',
    online:'ऑनलाइन',offline:'ऑफ़लाइन',copied:'कॉपी हो गया',denied:'अनुमति अस्वीकृत',unsupported:'इस डिवाइस पर समर्थित नहीं',tapStart:'शुरू दबाएँ' },
  ta: { sound:'ஒலி',level:'சமநிலை',compass:'திசைகாட்டி',motion:'இயக்கம்',device:'சாதனம்',start:'தொடங்கு',stop:'நிறுத்து',reset:'மீட்டமை',share:'பகிர்',calibrate:'அளவுசீர்',min:'குறைந்தது',avg:'சராசரி',max:'அதிகம்',peak:'உச்சம்',shakes:'குலுக்கல்',
    enable:'இயக்க உணரிகளை இயக்கு',gateText:'இந்த கருவிக்கு இயக்கம் மற்றும் திசை அணுகல் தேவை.',
    soundNote:'மைக்ரோஃபோனில் இருந்து தோராய, அளவுசீர் செய்யப்படாத அளவீடு. ஒலி உங்கள் சாதனத்தை விட்டு வெளியேறாது, பதிவு செய்யப்படாது.',
    levelNote:'தொலைபேசியை தட்டையாக வைக்கவும். எந்த மேற்பரப்பிலும் பூஜ்யம் அமைக்க அளவுசீர் அழுத்தவும்.',
    compassNote:'தட்டையாகப் பிடிக்கவும், காந்தம் மற்றும் உலோகத்திலிருந்து விலகி. அளவுசீர் செய்ய காற்றில் 8 வரையவும்.',
    motionNote:'g அலகில் முடுக்கத்தை அளக்கிறது. ஓய்வில் ≈ 1.00 g. சுதந்திர வீழ்ச்சி ≈ 0 g.',
    quiet:'அமைதி',normal:'இயல்பு',loud:'சத்தம்',harmful:'நீண்ட நேரம் கேட்டால் தீங்கு',level_ok:'சமநிலை',off_level:'சாய்வு',still:'அசைவற்றது',moving:'நகர்கிறது',freefall:'சுதந்திர வீழ்ச்சி!',shaking:'குலுக்கப்படுகிறது',
    ping:'தாமதம் சோதி',install:'செயலியை நிறுவு',iosHint:'நிறுவ: பகிர் அழுத்தி, முகப்புத் திரையில் சேர் என்பதைத் தேர்ந்தெடுக்கவும்.',language:'மொழி',privacy:'தனியுரிமை',
    privacyText:'எல்லாம் உங்கள் சாதனத்திலேயே இயங்கும். கணக்கு, பகுப்பாய்வு, சேமிப்பு, API விசைகள் இல்லை. செயலியை மூடினால் அனைத்தும் அழியும்.',
    online:'இணையத்தில்',offline:'இணைப்பில்லை',copied:'நகலெடுக்கப்பட்டது',denied:'அனுமதி மறுக்கப்பட்டது',unsupported:'இந்த சாதனத்தில் ஆதரவில்லை',tapStart:'தொடங்கு அழுத்தவும்' },
  zh: { sound:'声音',level:'水平仪',compass:'指南针',motion:'运动',device:'设备',start:'开始',stop:'停止',reset:'重置',share:'分享',calibrate:'校准',min:'最小',avg:'平均',max:'最大',peak:'峰值',shakes:'摇晃',
    enable:'启用运动传感器',gateText:'此工具需要运动与方向传感器权限。',
    soundNote:'来自麦克风的近似、未校准读数。音频不会离开你的设备，也不会被录制。',
    levelNote:'将手机平放。点按“校准”可在任意表面设为零点。',
    compassNote:'请平持手机，远离磁铁和金属。在空中画 8 字进行校准。',
    motionNote:'以 g 为单位测量加速度。静止 ≈ 1.00 g，自由落体 ≈ 0 g。',
    quiet:'安静',normal:'正常',loud:'吵闹',harmful:'长时间暴露有害',level_ok:'水平',off_level:'倾斜',still:'静止',moving:'移动中',freefall:'自由落体！',shaking:'摇晃中',
    ping:'测试延迟',install:'安装应用',iosHint:'安装方法：点按“分享”，然后选择“添加到主屏幕”。',language:'语言',privacy:'隐私',
    privacyText:'一切都在你的设备上运行。没有账号、没有分析、没有存储、没有 API 密钥。关闭应用后所有读数都会消失。',
    online:'在线',offline:'离线',copied:'已复制',denied:'权限被拒绝',unsupported:'此设备不支持',tapStart:'点按开始' }
};
const LANG_NAMES = { en:'English', es:'Español', fr:'Français', hi:'हिन्दी', ta:'தமிழ்', zh:'中文' };
let lang = 'en';
const t = k => (T[lang] && T[lang][k]) || T.en[k] || k;

/* ---------- helpers ---------- */
let toastTimer;
function toast(msg) {
  const e = $('#toast');
  e.textContent = msg; e.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => e.classList.remove('show'), 2200);
}
function fit(c) {
  const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 3);
  const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  return [c.getContext('2d'), w, h, d];
}
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
let wake = null, wantAwake = false;
async function keepAwake(on) {
  wantAwake = on;
  try {
    if (on && 'wakeLock' in navigator && !wake) {
      wake = await navigator.wakeLock.request('screen');
      wake.addEventListener('release', () => { wake = null; });
    } else if (!on && wake) { await wake.release(); wake = null; }
  } catch { /* optional feature */ }
}

/* ---------- shared sensor state (in memory only) ---------- */
const S = { ori: null, abs: null, mot: null, ios: null };
let attached = false;
const needsGate = ['DeviceMotionEvent', 'DeviceOrientationEvent'].some(n => window[n] && typeof window[n].requestPermission === 'function');
function attach() {
  if (attached) return; attached = true;
  addEventListener('deviceorientation', e => { S.ori = e; if (typeof e.webkitCompassHeading === 'number') S.ios = e.webkitCompassHeading; });
  addEventListener('deviceorientationabsolute', e => { S.abs = e; });
  addEventListener('devicemotion', e => { S.mot = e; });
}
if (!needsGate) attach();

/* ---------- SOUND ---------- */
const Sound = (() => {
  const el = { db: $('#db'), label: $('#dbLabel'), fill: $('#meterFill'), min: $('#dbMin'), avg: $('#dbAvg'), max: $('#dbMax'), btn: $('#soundBtn'), cv: $('#spec') };
  let ctx, an, stream, fbuf, tbuf, running = false, db = 0, mn, mx, sum, n, started = 0;
  function resetStats() { mn = Infinity; mx = -Infinity; sum = 0; n = 0; el.min.textContent = el.avg.textContent = el.max.textContent = '--'; }
  resetStats();
  async function start() {
    if (running) return stop();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch { toast(t('denied')); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') await ctx.resume();
    an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .75;
    ctx.createMediaStreamSource(stream).connect(an);
    tbuf = new Float32Array(an.fftSize); fbuf = new Uint8Array(an.frequencyBinCount);
    running = true; db = 0; started = performance.now(); resetStats();
    el.btn.textContent = t('stop'); keepAwake(true);
  }
  function stop() {
    const was = running; running = false;
    if (stream) stream.getTracks().forEach(x => x.stop());
    if (ctx) ctx.close().catch(() => {});
    ctx = an = stream = null;
    idle(); if (was) keepAwake(false);
  }
  function idle() {
    if (running) return;
    el.btn.textContent = t('start'); el.db.textContent = '--'; el.label.textContent = t('tapStart');
    el.label.style.color = ''; el.fill.style.width = '0%';
  }
  function draw(col) {
    const [c, w, h, d] = fit(el.cv); c.clearRect(0, 0, w, h);
    const N = 36, gap = 4 * d, bw = (w - gap * (N - 1)) / N;
    for (let i = 0; i < N; i++) {
      let v = 0;
      if (col && fbuf) {
        const lo = Math.floor(Math.pow(fbuf.length, i / N)), hi = Math.max(lo + 1, Math.floor(Math.pow(fbuf.length, (i + 1) / N)));
        let m = 0; for (let k = lo; k < hi && k < fbuf.length; k++) m = Math.max(m, fbuf[k]);
        v = m / 255;
      }
      const bh = Math.max(4 * d, v * h);
      c.fillStyle = col || 'rgba(128,128,128,.28)';
      rr(c, i * (bw + gap), h - bh, bw, bh, 6 * d); c.fill();
    }
  }
  function tick() {
    if (!running) { draw(null); return; }
    an.getFloatTimeDomainData(tbuf);
    let s = 0; for (let i = 0; i < tbuf.length; i++) s += tbuf[i] * tbuf[i];
    const inst = clamp(20 * Math.log10(Math.sqrt(s / tbuf.length) || 1e-8) + 90, 0, 120);
    db += (inst - db) * .25;
    an.getByteFrequencyData(fbuf);
    const lv = db < 45 ? 'quiet' : db < 70 ? 'normal' : db < 85 ? 'loud' : 'harmful';
    const col = `hsl(${clamp(140 - db * 1.4, 0, 140)} 85% 55%)`;
    el.db.textContent = Math.round(db); el.label.textContent = t(lv); el.label.style.color = col;
    el.fill.style.width = (db / 120 * 100) + '%'; el.fill.style.background = col;
    if (performance.now() - started > 600) {
      mn = Math.min(mn, db); mx = Math.max(mx, db); sum += db; n++;
      el.min.textContent = Math.round(mn); el.avg.textContent = Math.round(sum / n); el.max.textContent = Math.round(mx);
    }
    draw(col);
  }
  el.btn.addEventListener('click', start);
  $('#soundReset').addEventListener('click', resetStats);
  idle();
  return { tick, stop, idle, get running() { return running; } };
})();

/* ---------- LEVEL ---------- */
const Level = (() => {
  const el = { ang: $('#lvAngle'), lab: $('#lvLabel'), x: $('#lvX'), y: $('#lvY'), b: $('#lvBubble') };
  let offB = 0, offG = 0, sx = 0, sy = 0, ok = false;
  function tick() {
    const o = S.ori;
    if (!o || o.beta == null || o.gamma == null) { el.lab.textContent = t('unsupported'); el.lab.style.color = ''; return; }
    sx += ((o.gamma - offG) - sx) * .2; sy += ((o.beta - offB) - sy) * .2;
    const a = Math.hypot(sx, sy);
    el.ang.textContent = a.toFixed(1); el.x.textContent = sx.toFixed(1) + '°'; el.y.textContent = sy.toFixed(1) + '°';
    const k = 78 / 25; let bx = -sx * k, by = -sy * k; const m = Math.hypot(bx, by);
    if (m > 78) { bx *= 78 / m; by *= 78 / m; }
    el.b.setAttribute('cx', bx.toFixed(1)); el.b.setAttribute('cy', by.toFixed(1));
    const now = a < .6; el.b.classList.toggle('ok', now);
    if (now && !ok && navigator.vibrate) navigator.vibrate(12);
    ok = now; el.lab.textContent = now ? t('level_ok') : t('off_level'); el.lab.style.color = now ? '#30d158' : '';
  }
  $('#lvCal').addEventListener('click', () => { const o = S.ori; if (o && o.beta != null) { offB = o.beta; offG = o.gamma; sx = sy = 0; } });
  $('#lvReset').addEventListener('click', () => { offB = offG = 0; });
  return { tick };
})();

/* ---------- COMPASS ---------- */
const Compass = (() => {
  const el = { deg: $('#cpDeg'), card: $('#cpCard'), dial: $('#dial') };
  const CARD = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  const NS = 'http://www.w3.org/2000/svg';
  let cur = null;
  for (let a = 0; a < 360; a += 5) {
    const major = a % 30 === 0, l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', 0); l.setAttribute('x2', 0);
    l.setAttribute('y1', major ? -84 : -89); l.setAttribute('y2', -96);
    l.setAttribute('transform', `rotate(${a})`); l.setAttribute('class', major ? 'tick major' : 'tick');
    el.dial.appendChild(l);
  }
  [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([s, a]) => {
    const x = document.createElementNS(NS, 'text');
    x.textContent = s; x.setAttribute('y', -62); x.setAttribute('text-anchor', 'middle');
    x.setAttribute('transform', `rotate(${a})`); x.setAttribute('class', s === 'N' ? 'cardN' : 'card');
    el.dial.appendChild(x);
  });
  function heading() {
    if (S.ios != null) return S.ios;
    if (S.abs && S.abs.alpha != null) return mod(360 - S.abs.alpha, 360);
    if (S.ori && S.ori.absolute && S.ori.alpha != null) return mod(360 - S.ori.alpha, 360);
    return null;
  }
  function tick() {
    const h = heading();
    if (h == null) { el.card.textContent = t('unsupported'); return; }
    if (cur == null) cur = h;
    cur = mod(cur + (mod(h - cur + 540, 360) - 180) * .15, 360);
    el.dial.setAttribute('transform', `rotate(${(-cur).toFixed(1)})`);
    el.deg.textContent = Math.round(cur) % 360;
    el.card.textContent = CARD[Math.round(cur / 22.5) % 16];
  }
  return { tick };
})();

/* ---------- MOTION ---------- */
const Motion = (() => {
  const el = { g: $('#mgG'), lab: $('#mgLabel'), peak: $('#mgPeak'), shk: $('#mgShakes'), cv: $('#mgCanvas') };
  let hist = [], peak = 0, shakes = 0, last = 0, gs = 1;
  function draw() {
    const [c, w, h, d] = fit(el.cv); c.clearRect(0, 0, w, h);
    const Y = g => h - clamp(g / 3, 0, 1) * h;
    c.strokeStyle = 'rgba(128,128,128,.4)'; c.lineWidth = d; c.setLineDash([6 * d, 6 * d]);
    c.beginPath(); c.moveTo(0, Y(1)); c.lineTo(w, Y(1)); c.stroke(); c.setLineDash([]);
    if (hist.length < 2) return;
    c.strokeStyle = '#bf5af2'; c.lineWidth = 2.5 * d; c.lineJoin = 'round'; c.lineCap = 'round';
    c.beginPath();
    hist.forEach((g, i) => { const x = i / 199 * w; i ? c.lineTo(x, Y(g)) : c.moveTo(x, Y(g)); });
    c.stroke();
  }
  function tick() {
    const m = S.mot, a = m && m.accelerationIncludingGravity;
    if (!a || a.x == null) { el.lab.textContent = t('unsupported'); return; }
    const g = Math.hypot(a.x, a.y, a.z) / 9.80665;
    gs += (g - gs) * .35;
    hist.push(g); if (hist.length > 200) hist.shift();
    peak = Math.max(peak, g);
    const now = performance.now();
    if (Math.abs(g - 1) > 1.2 && now - last > 500) { shakes++; last = now; }
    const dv = Math.abs(g - 1), st = g < .35 ? 'freefall' : dv > .6 ? 'shaking' : dv > .08 ? 'moving' : 'still';
    el.g.textContent = gs.toFixed(2); el.lab.textContent = t(st);
    el.peak.textContent = peak.toFixed(2); el.shk.textContent = shakes;
    draw();
  }
  $('#mgReset').addEventListener('click', () => { hist = []; peak = 0; shakes = 0; el.peak.textContent = '--'; el.shk.textContent = '0'; });
  return { tick };
})();

/* ---------- DEVICE ---------- */
const Device = (() => {
  const list = $('#devList');
  let bat = null, pingTxt = '';
  if (navigator.getBattery) {
    navigator.getBattery().then(b => {
      bat = b; ['levelchange', 'chargingchange'].forEach(ev => b.addEventListener(ev, render)); render();
    }).catch(() => {});
  }
  function rows() {
    const c = navigator.connection || {};
    let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
    return [
      ['Status', navigator.onLine ? t('online') : t('offline')],
      ['Network', c.effectiveType ? c.effectiveType.toUpperCase() : null],
      ['Downlink', c.downlink != null ? c.downlink + ' Mb/s' : null],
      ['RTT', c.rtt != null ? c.rtt + ' ms' : null],
      ['Data saver', c.saveData ? 'On' : null],
      ['Latency', pingTxt || null],
      ['Battery', bat ? Math.round(bat.level * 100) + '%' + (bat.charging ? ' ⚡' : '') : null],
      ['Screen', `${screen.width}×${screen.height} @${devicePixelRatio}x`],
      ['CPU cores', navigator.hardwareConcurrency || null],
      ['Memory', navigator.deviceMemory ? `≥ ${navigator.deviceMemory} GB` : null],
      ['Language', navigator.language],
      ['Time zone', tz || null],
      ['Display mode', isStandalone() ? 'Installed app' : 'Browser']
    ].filter(r => r[1] != null);
  }
  function render() {
    list.replaceChildren(...rows().map(([k, v]) => {
      const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b');
      a.textContent = k; b.textContent = v; li.append(a, b); return li;
    }));
  }
  async function ping() {
    const btn = $('#pingBtn'); btn.disabled = true; const out = [];
    for (let i = 0; i < 6; i++) {
      const s = performance.now();
      try { await fetch('manifest.webmanifest?p=' + Date.now() + i, { cache: 'no-store' }); out.push(performance.now() - s); } catch { break; }
      await sleep(120);
    }
    btn.disabled = false;
    if (!out.length) { pingTxt = t('offline'); render(); return; }
    const avg = out.reduce((a, b) => a + b, 0) / out.length;
    let jit = 0; for (let i = 1; i < out.length; i++) jit += Math.abs(out[i] - out[i - 1]); jit /= Math.max(1, out.length - 1);
    const q = avg < 50 ? 'Excellent' : avg < 120 ? 'Good' : avg < 250 ? 'Fair' : 'Poor';
    pingTxt = `${Math.round(avg)} ms · ±${Math.round(jit)} · ${q}`; render();
  }
  $('#pingBtn').addEventListener('click', ping);
  addEventListener('online', render); addEventListener('offline', render);
  return { enter: render, render, get pingTxt() { return pingTxt; } };
})();

/* ---------- install ---------- */
let deferredInstall = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (!isStandalone()) $('#installBtn').hidden = false; });
addEventListener('appinstalled', () => { $('#installBtn').hidden = true; deferredInstall = null; });
$('#installBtn').addEventListener('click', async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch {}
  deferredInstall = null; $('#installBtn').hidden = true;
});
if (isIOS && !isStandalone()) $('#iosHint').hidden = false;

/* ---------- navigation ---------- */
const TABS = ['sound', 'level', 'compass', 'motion', 'device'];
const SENSOR_TABS = ['level', 'compass', 'motion'];
const mods = { sound: Sound, level: Level, compass: Compass, motion: Motion, device: Device };
let cur = null;
function go(tab) {
  if (!TABS.includes(tab)) tab = 'sound';
  if (cur === 'sound' && tab !== 'sound') Sound.stop();
  cur = tab;
  document.body.dataset.tab = tab;
  $$('.view').forEach(v => v.classList.toggle('active', v.dataset.tab === tab));
  $$('.tabbar button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  $('#title').textContent = t(tab);
  $('#gate').hidden = !(needsGate && !attached && SENSOR_TABS.includes(tab));
  keepAwake(SENSOR_TABS.includes(tab));
  if (tab === 'device') Device.enter();
  try { history.replaceState(null, '', '#' + tab); } catch {}
  scrollTo(0, 0);
}
function frame() {
  requestAnimationFrame(frame);
  if (document.hidden || !cur) return;
  const m = mods[cur]; if (m && m.tick) m.tick();
}

/* ---------- sensor permission gate ---------- */
$('#gateBtn').addEventListener('click', async () => {
  try {
    const E = (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) ? DeviceMotionEvent : DeviceOrientationEvent;
    const r = await E.requestPermission();
    if (r !== 'granted') throw new Error('denied');
    attach(); $('#gate').hidden = true;
  } catch { toast(t('denied')); }
});

/* ---------- share (no storage; native share sheet or clipboard) ---------- */
function reading() {
  switch (cur) {
    case 'sound': return `GAMURA Sense · ${t('sound')}: ${$('#db').textContent} dB (${$('#dbLabel').textContent}) · ${t('min')} ${$('#dbMin').textContent} / ${t('avg')} ${$('#dbAvg').textContent} / ${t('max')} ${$('#dbMax').textContent}`;
    case 'level': return `GAMURA Sense · ${t('level')}: ${$('#lvAngle').textContent}° (X ${$('#lvX').textContent}, Y ${$('#lvY').textContent})`;
    case 'compass': return `GAMURA Sense · ${t('compass')}: ${$('#cpDeg').textContent}° ${$('#cpCard').textContent}`;
    case 'motion': return `GAMURA Sense · ${t('motion')}: ${$('#mgG').textContent} g · ${t('peak')} ${$('#mgPeak').textContent} · ${t('shakes')} ${$('#mgShakes').textContent}`;
    default: return 'GAMURA Sense';
  }
}
async function share() {
  const text = reading();
  try {
    if (navigator.share) await navigator.share({ title: 'GAMURA Sense', text });
    else { await navigator.clipboard.writeText(text); toast(t('copied')); }
  } catch { /* user cancelled */ }
}

/* ---------- language ---------- */
const sel = $('#lang');
Object.entries(LANG_NAMES).forEach(([k, v]) => { const o = document.createElement('option'); o.value = k; o.textContent = v; sel.appendChild(o); });
function applyLang(l) {
  lang = T[l] ? l : 'en'; sel.value = lang;
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  if (cur) $('#title').textContent = t(cur);
  Sound.idle(); Device.render();
}
sel.addEventListener('change', () => applyLang(sel.value));

/* ---------- visibility: never keep the mic open in the background ---------- */
document.addEventListener('visibilitychange', () => {
  if (document.hidden && Sound.running) Sound.stop();
  if (!document.hidden && wantAwake) keepAwake(true);
});

/* ---------- init ---------- */
$$('.tabbar button').forEach(b => b.addEventListener('click', () => go(b.dataset.tab)));
$$('[data-share]').forEach(b => b.addEventListener('click', share));
addEventListener('hashchange', () => go(location.hash.slice(1)));
const detected = (navigator.languages || [navigator.language || 'en']).map(l => l.slice(0, 2).toLowerCase()).find(l => T[l]);
applyLang(detected || 'en');
go(location.hash.slice(1));
requestAnimationFrame(frame);
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
