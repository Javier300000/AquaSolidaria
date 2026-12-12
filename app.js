/** AQUASOLIDARIA 6.0 · lógica de la página
 * 01 Utilidades, roles e iconos   02 Navegación        03 ESP32
 * 04 Tinacos                      05 Bombas            06 Alertas
 * 07 Notificaciones               08 Historial         09 Eventos
 * 10 Ajustes y calibración        11 Mi tinaco         12 Firebase
 * 13 Demostración                 14 Eventos de la interfaz
 * La página solo PIDE (bombas en /controlBombas, calibración en
 * /calibracion/orden); el ESP32 decide con sus protecciones y confirma.
 * Las reglas de Firebase son la seguridad real.
 */

// 01. Utilidades ------------------------------------------------------
const $ = id => document.getElementById(id);
const $$ = s => document.querySelectorAll(s);
const text = (id, v) => { const el = $(id); if (el) el.textContent = v; };
const show = (id, v) => { $(id)?.toggleAttribute('hidden', !v); };
const number = v => typeof v === 'number' && Number.isFinite(v);
const display = v => v == null || v === '' ? '—' : String(v);
const pct = v => number(v) ? `${Math.round(v)}%` : '—';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = v => Math.max(0, Math.min(100, v));
// Solo cambia el HTML si de verdad cambió (así las animaciones no se reinician cada segundo).
const setHTML = (el, html) => { if (el && el._html !== html) { el._html = html; el.innerHTML = html; } };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const ZONA = 'America/Mexico_City';   // Igual que el ESP32 (CST6)
const fmtHora = new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false });
const fmtDia = new Intl.DateTimeFormat('es-MX', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long' });
const fmtClave = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' });
const dayKey = date => fmtClave.format(date);   // "2026-12-10"

const roles = {
  '3EzO6T9OXhP1vRfdhvpr7EgKCtC3': { name: 'Administrador', admin: true, pages: ['overview', 'sensors', 'history', 'consumo', 'events', 'settings'] },
  'E5MLK89eI8XmitvAkcHzAj4mOg42': { name: 'Operador', pages: ['overview', 'sensors', 'history', 'consumo', 'events', 'settings'] },
  'vD4sEWQ9ASOAltrggXYku0bAhBz1': { name: 'Vivienda 1', house: 'casa1', pages: ['housing', 'settings'] },
  'avzzZFclg8h7XGHzvvahg6Fb5WZ2': { name: 'Vivienda 2', house: 'casa2', pages: ['housing', 'settings'] }
};
// La cuenta del ESP32 no entra al portal: solo la usa el firmware.

const icons = {
  drop: '<path d="M12 3c-3 4.5-6 8-6 11.5a6 6 0 0 0 12 0C18 11 15 7.5 12 3Z"/>',
  home: '<path d="M4 11 12 4l8 7v9H4Z"/><path d="M10 20v-5h4v5"/>',
  sensor: '<path d="M5 9a10 10 0 0 1 14 0M8 12a5.5 5.5 0 0 1 8 0"/><rect x="7" y="15" width="10" height="5" rx="1.5"/>',
  chart: '<path d="M4 4v16h16"/><path d="m7 15 4-5 3 3 5-6"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  theme: '<path d="M12 3a9 9 0 1 0 9 9A7 7 0 0 1 12 3Z"/>',
  logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M9 12h10"/>',
  download: '<path d="M12 4v11m-4-4 4 4 4-4M5 20h14"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  usage: '<path d="M12 3c-2.5 3.6-5 6.4-5 9.2a5 5 0 0 0 10 0C17 9.4 14.5 6.6 12 3Z"/><path d="M4 21h16M7 21v-3m5 3v-5m5 5v-2"/>',
  alert: '<path d="M12 3 2 20h20Z"/><path d="M12 10v4m0 3v.5"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  pump: '<circle cx="12" cy="12" r="8"/><path d="M12 12c0-4 2-6 4-6s1.5 3.5-4 6Zm0 0c3.5 2 4.5 4.5 3.5 6.5s-4-.6-3.5-6.5Zm0 0c-3.5 2-6.2 1.6-7.2-.3s2.2-4.2 7.2.3Z"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.7 16a5 5 0 0 1 6.6 0"/><circle cx="12" cy="19" r="1"/>',
  power: '<path d="M12 3v8"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7-7-1Z"/><path d="m11 13 9-9"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4Z"/><path d="M10 20a2 2 0 0 0 4 0"/>'
};
const iconSVG = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[n] || icons.drop}</svg>`;
$$('[data-icon]').forEach(el => { el.insertAdjacentHTML('afterbegin', iconSVG(el.dataset.icon)); });

const PAGES = {
  overview: ['home', 'Inicio'], sensors: ['sensor', 'Sensores'], history: ['chart', 'Historial'],
  consumo: ['usage', 'Consumo'], events: ['bell', 'Avisos'], settings: ['settings', 'Ajustes'], housing: ['drop', 'Mi tinaco']
};
const TANKS = [
  { key: 'principal', h: 'p', name: 'Principal', pins: 'TRIG 5 · ECHO 18', color: 'var(--t0)' },
  { key: 'casa1', h: 'c1', name: 'Vivienda 1', pins: 'TRIG 4 · ECHO 16', color: 'var(--t1)' },
  { key: 'casa2', h: 'c2', name: 'Vivienda 2', pins: 'TRIG 2 · ECHO 17', color: 'var(--t2)' }
];
const SENSOR_STATES = {
  valido: ['ok', 'Lectura válida'], sin_eco: ['bad', 'Sin eco'], inestable: ['warn', 'Inestable'],
  zona_ciega: ['warn', 'Demasiado cerca'], fuera_rango: ['warn', 'Fuera de rango'], pendiente: ['', 'Esperando lectura']
};
const RESET_TEXT = {
  encendido: 'Se conectó la energía', software: 'Reinicio por programa', error: 'Error del programa',
  vigilante: 'El programa se trabó', baja_energia: 'Falta de energía', boton: 'Botón EN o carga del programa',
  despertar: 'Despertó de suspensión', desconocido: 'Desconocido'
};
const FRESH_MS = 20000;   // El ESP32 envía cada 5 s; margen de 20 s.

let firebase = null, role = null, demo = false, connected = false, offset = 0;
let device = null, sensorData = null, pumpData = null, houseData = null;
let unsubscribers = [], generation = 0, demoTimer = null, currentPage = null;
const now = () => Date.now() + offset;

// 02. Navegación --------------------------------------------------------
function go(page) {
  if (!role?.pages.includes(page)) return;
  currentPage = page;
  $$('.page').forEach(el => { el.hidden = el.id !== page; });
  $$('.nav-link').forEach(el => {
    const active = el.dataset.page === page;
    el.classList.toggle('active', active);
    if (active) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
  const shown = $(page);
  shown.classList.remove('enter'); void shown.offsetWidth; shown.classList.add('enter');
  if (page === 'history') loadDay(selectedDay);
  if (page === 'events') { $('eventList')._html = null; renderEvents(); renderInbox(); }
  if (page === 'consumo') loadUsage();
  window.scrollTo(0, 0);
  moveNavInk();
  renderAll();
}
// Gota líquida bajo la sección activa (en computadora).
function moveNavInk() {
  const ink = document.querySelector('.nav-ink'), a = document.querySelector('.nav-link.active');
  if (!ink || !a) return;
  ink.style.width = a.offsetWidth - 20 + 'px';
  ink.style.transform = `translateX(${a.offsetLeft + 10}px)`;
}
function openShell(selectedRole) {
  role = selectedRole;
  text('roleLabel', role.name);
  const nav = $('navigation'); nav.replaceChildren();
  if (role.pages.length > 1) {
    for (const id of role.pages) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'nav-link'; b.dataset.page = id;
      b.innerHTML = iconSVG(PAGES[id][0]) + `<span>${PAGES[id][1]}</span>`;
      b.addEventListener('click', () => go(id));
      nav.append(b);
    }
    const ink = document.createElement('span'); ink.className = 'nav-ink'; nav.append(ink);
  }
  show('welcome', false); show('shell', true); show('demoBanner', demo);
  show('calibrationBlock', Boolean(role.admin || demo));
  show('pumpSwapBlock', Boolean(role.admin || demo));
  show('priorityBlock', Boolean(role.admin || demo));
  show('pumpRulesBlock', !role.house);
  show('aboutFirmwareRow', !role.house);
  if (role.house) text('houseTitle', role.name);
  selectedDay = dayKey(new Date()); $('dayInput').value = selectedDay;
  go(role.pages[0]);
}
function loginMessage(m, fail = false) { text('loginMessage', m); $('loginMessage').classList.toggle('fail', fail); }
function errorBanner(m) { text('errorBanner', m); show('errorBanner', Boolean(m)); }

// 03. ESP32 ------------------------------------------------------------
function isRecent(stamp) { return number(stamp) && Math.abs(now() - stamp) <= FRESH_MS; }
function freshness() {
  if (demo) return 'online';
  if (!device || !number(device.ultimaActualizacion)) return 'unknown';
  if (!connected) return 'offline';
  return isRecent(device.ultimaActualizacion) ? 'online' : 'offline';
}
function ago(stamp) {
  const s = Math.max(0, Math.round((now() - stamp) / 1000));
  return s < 60 ? `hace ${s} s` : s < 3600 ? `hace ${Math.floor(s / 60)} min` : `desde las ${fmtHora.format(stamp)}`;
}
function duration(seconds) {
  if (!number(seconds) || seconds < 0) return '—';
  const s = Math.floor(seconds), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : m ? `${m} min` : `${s} s`;
}
function renderDevice() {
  const st = freshness();
  const conn = $('connection');
  conn.dataset.state = demo ? 'unknown' : role?.house ? (connected ? 'online' : 'offline') : st;
  text('connectionText', demo ? 'Demo' : role?.house ? (connected ? 'Conectado' : 'Sin conexión') : st === 'online' ? 'En línea' : st === 'offline' ? 'Sin conexión' : 'Esperando');
  text('statusLine', demo ? 'Demostración con datos ficticios.'
    : st === 'online' ? `ESP32 en línea · actualizado ${ago(device.ultimaActualizacion)}`
    : st === 'offline' ? `Sin datos del ESP32 ${number(device?.ultimaActualizacion) ? ago(device.ultimaActualizacion) : ''}`.trim()
    : 'Esperando datos del ESP32…');
  const facts = [
    ['Señal WiFi', number(device?.senal) ? `${device.senal} dBm · ${signalWord(device.senal)}` : '—'],
    ['Red', display(device?.wifi)],
    ['IP', display(device?.ip)],
    ['Tiempo encendido', duration(device?.tiempoActivo)],
    ['Último reinicio', device?.reinicio ? (RESET_TEXT[device.reinicio] || device.reinicio) : '—'],
    ['Firmware', display(device?.version)]
  ];
  setHTML($('deviceFacts'), facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join(''));
  text('aboutFirmware', display(device?.version));
}
const signalWord = s => s >= -55 ? 'excelente' : s >= -67 ? 'buena' : s >= -75 ? 'regular' : 'débil';

// 04. Tinacos ------------------------------------------------------------
function sensorsFresh() { return Boolean(sensorData) && (demo || (connected && isRecent(sensorData.ultimaActualizacion))); }
function tankData(key) { return sensorsFresh() ? (sensorData?.[key] || {}) : {}; }
function stateInfo(e) { return SENSOR_STATES[e] || ['', e ? String(e) : 'Sin datos']; }
// Agua animada: tinacos y casitas que se llenan con olas.
// El SVG se arma UNA vez; después solo se mueve el agua (así las olas no se reinician).
function roundRect(x, y, w, h, r) {
  return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
}
const housePath = (cx, top, bottom, half, eave) => `M${cx} ${top}L${cx + half + eave} ${top + (half + eave) * 0.68}H${cx + half}V${bottom}H${cx - half}V${top + (half + eave) * 0.68}H${cx - half - eave}Z`;
function wavePath(x0, w, y, amp = 3.2, period = 40) {
  let d = `M${x0 - period} ${y}`;
  const n = Math.ceil((w + 2 * period) / (period / 2)) + 1;
  for (let i = 0; i < n; i++) d += `q${period / 4} ${i % 2 ? amp : -amp} ${period / 2} 0`;
  return d + `V${y + 400}H${x0 - period}Z`;
}
// Recipiente con agua: shape = contorno; top/h = de dónde a dónde sube el agua.
// color = número de tinaco (0 principal, 1 vivienda 1, 2 vivienda 2): agua clara arriba, profunda abajo.
function vessel(id, shape, top, h, x0, w, color, extras = '', inside = '') {
  const c = typeof color === 'number' ? color : 0;
  const caustic = (y, cls) => `<path class="caustic-line ${cls}" d="M${x0 + w * 0.15} ${y}q${w * 0.12} -3 ${w * 0.24} 0t${w * 0.24} 0t${w * 0.24} 0"/>`;
  return `<defs>
      <linearGradient id="grad-${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${top + h}">
        <stop offset="0" style="stop-color:var(--t${c})"/><stop offset="1" style="stop-color:var(--t${c}b)"/>
      </linearGradient>
      <clipPath id="clip-${id}"><path d="${shape}"/></clipPath>
    </defs>
    <path class="vessel-glass" d="${shape}"/>
    <g id="${id}Clip" clip-path="url(#clip-${id})">
      <g id="${id}Water" class="water-level" data-h="${h}" style="transform:translateY(${h + 8}px);opacity:0">
        <path class="wave back" style="fill:var(--t${c})" d="${wavePath(x0, w, top)}"/>
        <path class="wave" style="fill:url(#grad-${id})" d="${wavePath(x0, w, top + 2)}"/>
        ${caustic(top + h * 0.3, 'c1')}${caustic(top + h * 0.55, 'c2')}
        ${extras}
      </g>
      ${inside}
    </g>
    <path class="vessel-line" d="${shape}"/>`;
}
function setWater(id, level) {
  const g = $(id + 'Water'); if (!g) return;
  const h = Number(g.dataset.h);
  const lv = number(level) ? clamp(level) : null;
  g.style.transform = `translateY(${lv === null ? h + 8 : (1 - lv / 100) * h + (lv < 1 ? 6 : 0)}px)`;
  g.style.opacity = lv === null ? '0' : '1';
  // Las burbujas nacen cerca del fondo y suben hasta la superficie.
  const bubbles = g.querySelector('.bubbles');
  if (bubbles && lv !== null) {
    const depth = Math.max(0, lv / 100 * h - 5);
    bubbles.style.transform = `translateY(${depth.toFixed(1)}px)`;
    bubbles.style.setProperty('--rise', `${Math.max(0, depth - 3).toFixed(1)}px`);
    bubbles.style.opacity = depth < 8 ? '0' : '1';
  }
}
function buildNetwork() {
  const svg = $('network'); if (!svg || svg.dataset.built) return;
  const bub = (cx, y, cls = '') => `<g class="bubbles">${[[-14, 0], [-2, 0.9], [10, 1.8], [18, 0.45], [-22, 2.4]].map(([dx, delay]) => `<circle class="bubble ${cls}" cx="${cx + dx}" cy="${y}" r="${1.4 + (Math.abs(dx) % 3) * 0.4}" style="animation-delay:${delay}s"/>`).join('')}</g>`;
  const drips = cx => [0, 0.33, 0.66].map(d => `<ellipse class="drip" cx="${cx}" cy="158" rx="2" ry="2.6" style="animation-delay:${d}s"/>`).join('');
  const house = (n, cx) => vessel('net' + n, housePath(cx, 152, 226, 30, 8), 152, 74, cx - 38, 76, n, bub(cx, 152), drips(cx));
  svg.innerHTML = `
    <rect x="165" y="11" width="30" height="5" rx="2" class="vessel-cap"/>
    <path class="pipe" d="M180 110V138M70 152V138H290V152"/>
    <path id="flow1" class="flow" d="M180 110V138H70V152"/>
    <path id="flow2" class="flow" d="M180 110V138H290V152"/>
    ${[1, 2].map(n => `<g id="dots${n}" class="flow-dots">${[0, 1, 2, 3, 4].map(k => `<circle r="${k % 2 ? 2 : 2.8}"><animateMotion dur="1.5s" repeatCount="indefinite" begin="-${(k * 0.3).toFixed(1)}s" path="${n === 1 ? 'M180 110V138H70V152' : 'M180 110V138H290V152'}"/></circle>`).join('')}</g>`).join('')}
    ${vessel('netMain', roundRect(135, 18, 90, 92, 12), 18, 92, 135, 90, 0, bub(180, 18, 'calm'))}
    <path class="shine" d="M145 34v52"/>
    ${house(1, 70)}
    ${house(2, 290)}
    <path class="shine" d="M38 186v28"/><path class="shine" d="M258 186v28"/>
    ${[1, 2].map(n => { const x = n === 1 ? 125 : 235; return `<g id="pump${n}" class="pump-mark"><circle cx="${x}" cy="138" r="10"/><path class="rotor" style="transform-origin:${x}px 138px" d="M${x} 138v-6M${x} 138l5.2 3M${x} 138l-5.2 3"/><text class="net-small" x="${x}" y="162" text-anchor="middle">B${n}</text></g>`; }).join('')}
    <text id="netMainNum" class="net-num" x="180" y="71" text-anchor="middle" font-size="24">—</text>
    <text class="net-label" x="234" y="34">Principal</text>
    <text id="netMainSub" class="net-small" x="234" y="50">—</text>
    <text id="net1Num" class="net-num" x="70" y="212" text-anchor="middle" font-size="17">—</text>
    <text id="net2Num" class="net-num" x="290" y="212" text-anchor="middle" font-size="17">—</text>
    <text id="net1Label" class="net-label" x="70" y="244" text-anchor="middle">Vivienda 1</text>
    <text id="net2Label" class="net-label" x="290" y="244" text-anchor="middle">Vivienda 2</text>`;
  svg.dataset.built = '1';
}
function renderNetwork() {
  buildNetwork();
  const fresh = sensorsFresh();
  const ids = ['netMain', 'net1', 'net2'];
  const underWater = [58, 36, 36];   // Nivel a partir del cual el número queda dentro del agua
  TANKS.forEach((t, i) => {
    const x = tankData(t.key);
    setWater(ids[i], x.nivel);
    countTo($(ids[i] + 'Num'), number(x.nivel) ? Math.round(clamp(x.nivel)) : null);
    $(ids[i] + 'Num')?.classList.toggle('in-water', number(x.nivel) && x.nivel >= underWater[i]);
    const sub = number(x.distanciaCm) ? `${x.distanciaCm.toFixed(1)} cm` : fresh ? stateInfo(x.estadoUltrasonico)[1] : 'Sin lectura';
    if (i === 0) text('netMainSub', sub); else text(`net${i}Label`, `${t.name}${pumpsFresh() && pumpData?.prioridad === i ? ' · PRO' : ''} · ${sub}`);
  });
  const pf = pumpsFresh();
  for (const n of [1, 2]) {
    const on = pf && pumpData?.['bomba' + n]?.encendida === true;
    $('pump' + n)?.classList.toggle('on', on);
    $('flow' + n)?.classList.toggle('on', on);
    $('dots' + n)?.classList.toggle('on', on);
    $(`net${n}Clip`)?.classList.toggle('filling', on);
  }
  document.querySelector('.network')?.classList.toggle('waiting', !fresh);
}
function buildLoginArt() {
  const svg = $('loginArt'); if (!svg || svg.dataset.built) return;
  svg.innerHTML = `<g class="rain">${[[44, 0], [58, 0.5], [72, 0.25], [86, 0.75], [51, 1], [79, 1.2]].map(([x, d]) => `<line x1="${x}" y1="4" x2="${x - 3}" y2="14" style="animation-delay:${d}s"/>`).join('')}</g>
    <rect x="50" y="20" width="20" height="4" rx="1.5" class="vessel-cap"/>
    ${vessel('login', roundRect(30, 26, 60, 64, 10), 26, 64, 30, 60, 0, `<g class="bubbles">${[[44, 0], [58, 1.1], [72, 0.5], [64, 1.8]].map(([x, d]) => `<circle class="bubble" cx="${x}" cy="26" r="1.6" style="animation-delay:${d}s"/>`).join('')}</g>`)}
    <path class="shine" d="M38 38v34"/>`;
  svg.dataset.built = '1';
  requestAnimationFrame(() => setWater('login', 62));
}
function renderSensors() {
  const fresh = sensorsFresh();
  setHTML($('sensorCards'), TANKS.map(t => {
    const x = tankData(t.key);
    const [tone, label] = fresh ? stateInfo(x.estadoUltrasonico) : ['', 'Sin lectura reciente'];
    const ecos = number(x.ecosBuenos) ? x.ecosBuenos : null;
    const calib = number(x.vacioCm) && number(x.llenoCm) ? `${x.vacioCm} cm = 0% · ${x.llenoCm} cm = 100%` : '—';
    return `<div class="sensor">
      <div class="sensor-head"><span class="dot" style="background:${t.color}"></span><b>${t.name}</b><span class="sensor-state"><span class="dot ${tone}"></span>${esc(label)}</span></div>
      <div class="sensor-value">${number(x.distanciaCm) ? x.distanciaCm.toFixed(1) + ' cm' : '—'}</div>
      <div class="sensor-facts">
        <span>Nivel <b>${pct(x.nivel)}</b></span>
        <span>Eco crudo <b>${number(x.ecoCm) ? x.ecoCm.toFixed(1) + ' cm' : '—'}</b></span>
        <span>Ecos <b>${ecos === null ? '—' : ecos + '/7'}</b>${ecos === null ? '' : `<span class="echoes">${Array.from({ length: 7 }, (_, i) => `<i class="${i < ecos ? 'on' : ''}"></i>`).join('')}</span>`}</span>
        <span>Calibración <b>${calib}</b></span>
        <span>${t.pins}</span>
      </div>
    </div>`;
  }).join(''));
}

// 05. Bombas: orden = (hora del servidor en ms) * 10 + acción
// (1 encender, 2 apagar, 3 modo automático, 4 modo manual).
// En el ESP32: modo "automatico" = automático; "apagada"/"manual" = modo manual (apagada / llenando).
let pumpSending = false, pumpMessage = '', pumpPending = null;
const canPump = () => (demo || (firebase && ['Administrador', 'Operador'].includes(role?.name)));
function pumpsFresh() { return Boolean(pumpData) && (demo || (connected && freshness() === 'online' && isRecent(pumpData.ultimaActualizacion))); }
const isAuto = p => p.modo !== 'apagada' && p.modo !== 'manual';
function pumpLabel(p, fresh) {
  if (!fresh) return 'Sin confirmación del ESP32';
  if (p.bloqueoTiempo || p.bloqueoAvance || p.bloqueoCruce) return 'Bloqueada';
  if (p.encendida === true) return isAuto(p) ? 'Mandando agua · automático' : 'Mandando agua · manual';
  return isAuto(p) ? 'Automático · en espera' : 'Manual · apagada';
}
function renderPumps() {
  const d = pumpData, fresh = pumpsFresh();
  const enabled = fresh && !pumpSending && canPump();
  if (pumpPending) {
    const done = pumpPending.targets.every(n => d?.['bomba' + n]?.ultimaOrden === pumpPending.id);
    if (done) {
      const avisos = pumpPending.targets.map(n => d['bomba' + n]?.aviso).filter(Boolean);
      pumpMessage = avisos.length ? avisos.join(' · ') : 'El ESP32 recibió la orden.';
      pumpPending = null;
    } else if (Date.now() - pumpPending.start > 15000) { pumpMessage = 'El ESP32 no confirmó la orden.'; pumpPending = null; }
  }
  const limite = number(d?.limiteVivienda) ? d.limiteVivienda : 90;
  const rearme = number(d?.rearmeVivienda) ? d.rearmeVivienda : 85, lleno = number(d?.llenoVivienda) ? d.llenoVivienda : 90;
  for (const n of [1, 2]) {
    const p = fresh ? (d?.['bomba' + n] || {}) : {};
    const on = p.encendida === true, auto = isAuto(p);
    const blocked = p.bloqueoTiempo || p.bloqueoAvance || p.bloqueoCruce;
    const nivelCasa = tankData(TANKS[n].key).nivel;
    const enLimite = number(nivelCasa) && nivelCasa >= limite;
    const card = document.querySelector(`[data-card="${n}"]`);
    card?.classList.toggle('on', on);
    card?.classList.toggle('blocked', Boolean(blocked));
    card?.classList.toggle('pro', fresh && d?.prioridad === n);
    $$(`[data-pro="${n}"]`).forEach(el => { el.hidden = !(fresh && d?.prioridad === n); });
    const sw = document.querySelector(`[data-mode-switch="${n}"]`);
    if (sw) {
      sw.dataset.active = fresh ? (auto ? 'auto' : 'manual') : sw.dataset.active;
      sw.querySelectorAll('button').forEach(b => {
        b.disabled = !enabled;
        b.setAttribute('aria-checked', String(b.dataset.mode.endsWith(auto ? 'auto' : 'manual')));
      });
    }
    $$(`[data-pump-state="${n}"]`).forEach(el => { el.textContent = pumpLabel(p, fresh); });
    $$(`[data-pump-reason="${n}"]`).forEach(el => { el.textContent = fresh ? display(p.motivo) + (p.aviso ? ' · ' + p.aviso : '') : ''; });
    $$(`[data-pump-dot="${n}"]`).forEach(el => { el.dataset.state = !fresh ? '' : on ? 'on' : blocked ? 'bad' : auto ? 'auto' : 'off'; });
    $$(`[data-pump-level="${n}"]`).forEach(el => { el.style.width = (number(nivelCasa) ? clamp(nivelCasa) : 0) + '%'; });
    $$(`[data-pump-level-text="${n}"]`).forEach(el => { el.textContent = number(nivelCasa) ? `Vivienda ${n}: ${Math.round(clamp(nivelCasa))}%` : `Vivienda ${n}: sin lectura`; });
    $$(`[data-manual-actions="${n}"]`).forEach(el => { el.hidden = fresh && auto; });
    $$(`[data-auto-note="${n}"]`).forEach(el => {
      el.hidden = !(fresh && auto);
      el.textContent = `Manda agua sola cuando la vivienda baja de ${rearme}% y se apaga en ${lleno}%, si hay agua en el tinaco principal.`;
    });
    $$(`[data-pump-on="${n}"]`).forEach(b => {
      b.disabled = !enabled || enLimite || on;
      b.title = enLimite ? `La vivienda está en ${Math.round(nivelCasa)}%: no se enciende en ${limite}% o más.` : `Llenar ahora hasta ${limite}%`;
    });
    $$(`[data-pump-off="${n}"]`).forEach(b => { b.disabled = !enabled || !on; });
  }
  $$('[data-pumps-off], [data-pumps-auto]').forEach(b => { b.disabled = !enabled; });
  $$('[data-pump-message]').forEach(el => { el.textContent = demo ? (pumpMessage || 'Demostración: los botones cambian la simulación, no el ESP32.') : pumpMessage; });
}
async function sendPump(targets, code) {
  if (!canPump() || pumpSending) return;
  if (demo) { demoPumpOrder(targets, code); return; }
  if (freshness() !== 'online') { pumpMessage = 'El ESP32 no está en línea; no se envió la orden.'; renderPumps(); return; }
  const token = generation;
  const id = Math.floor(now()) * 10 + code;
  const updates = {}; for (const n of targets) updates['bomba' + n] = id;
  pumpSending = true; pumpMessage = 'Esperando al ESP32…'; pumpPending = { id, targets, start: Date.now() }; renderPumps();
  try { await firebase.update(firebase.ref(firebase.db, 'controlBombas'), updates); }
  catch (e) { if (token === generation) { pumpPending = null; pumpMessage = 'No se pudo enviar: ' + (e.code === 'PERMISSION_DENIED' ? 'sin permiso (reglas de Firebase)' : e.code || 'error'); } }
  finally { if (token === generation) { pumpSending = false; renderPumps(); } }
}
// Indicadores de arriba (Inicio).
function renderKpis() {
  const fresh = sensorsFresh(), pf = pumpsFresh();
  countTo($('kpiMain'), fresh && number(tankData('principal').nivel) ? Math.round(clamp(tankData('principal').nivel)) : null);
  text('kpiPumps', pf ? `${[1, 2].filter(n => pumpData['bomba' + n]?.encendida === true).length} de 2` : '—');
  const full = number(pumpData?.llenoVivienda) ? pumpData.llenoVivienda : 90;
  text('kpiHouses', fresh ? `${[1, 2].filter(n => number(tankData(TANKS[n].key).nivel) && tankData(TANKS[n].key).nivel >= full - 5).length} de 2` : '—');
  text('kpiSignal', number(device?.senal) ? signalWord(device.senal) : '—');
}

// 06. Alertas: calculadas con los datos más recientes ---------------------
function computeAlerts() {
  const list = [];
  const add = (tone, title, detail, key) => list.push({ tone, title, detail, key });
  const st = freshness();
  if (st === 'offline') add('bad', 'El ESP32 no está mandando datos', 'Revisa su alimentación, que el hotspot esté en 2.4 GHz y que el teléfono tenga datos.', 'esp');
  if (!demo && device?.reinicio === 'baja_energia' && st === 'online') add('warn', 'El ESP32 se reinició por falta de energía', 'Pasa cuando una bomba arranca en la misma fuente. Usa una fuente aparte para las bombas.');
  const unread = role && !role.house ? unreadCount() : 0;
  if (unread) add('fill', unread === 1 ? 'Tienes 1 mensaje nuevo de una vivienda' : `Tienes ${unread} mensajes nuevos de las viviendas`, 'Ábrelos en Avisos para responder.', 'mensajes');
  if (pumpsFresh() && pumpData.desborde) add('warn', `Vivienda ${pumpData.casaDesborde || ''} está al 100%`, 'Su bomba no enciende hasta que baje. La otra vivienda se sigue llenando con su propia bomba.', 'desborde');
  if (sensorsFresh()) {
    TANKS.forEach(t => {
      const x = tankData(t.key);
      if (x.estadoUltrasonico && x.estadoUltrasonico !== 'valido') {
        const [tone, label] = stateInfo(x.estadoUltrasonico);
        add(tone === 'bad' ? 'bad' : 'warn', `Sensor ${t.name}: ${label.toLowerCase()}`, x.estadoUltrasonico === 'sin_eco' ? `No regresa eco. Revisa ${t.pins}, el divisor del ECHO, 5 V y GND.` : 'Revisa que el sensor apunte derecho al agua.');
      }
    });
    const p = tankData('principal');
    const arranque = number(pumpData?.arranque) ? pumpData.arranque : 20;
    if (number(p.nivel) && p.nivel < arranque) add('warn', 'Poca agua en el tinaco principal', `Está en ${pct(p.nivel)}; las bombas necesitan ${arranque}% o más.`, 'principal');
  }
  if (pumpsFresh()) {
    for (const n of [1, 2]) {
      const b = pumpData?.['bomba' + n] || {};
      if (b.bloqueoTiempo || b.bloqueoAvance || b.bloqueoCruce) add('bad', `Bomba ${n} bloqueada`, display(b.motivo) + '. Revisa y presiona Encender para reintentar.', 'bloqueo' + n);
      if (b.encendida === true) add('fill', `Vivienda ${n} se está llenando`, `Bomba ${n} encendida · el tinaco va en ${pct(tankData(TANKS[n].key).nivel)}.`, 'llenando' + n);
    }
  }
  return list;
}
function renderAlerts() {
  setHTML($('alertsQuick'), computeAlerts().map(a => `<li class="alert ${a.tone}"><span class="dot ${a.tone}"></span><div><b>${esc(a.title)}</b><small>${esc(a.detail)}</small></div></li>`).join(''));
}

// 07. Avisos: en pantalla (siempre) y notificaciones del navegador (si se activan).
// Solo se avisa cuando algo EMPIEZA a pasar. Cada vivienda recibe los de su tinaco.
const NOTIF_OPTIONS = {
  admin: [
    ['mensajes', 'Una vivienda me manda un mensaje'],
    ['llenando', 'Una vivienda empieza a llenarse'],
    ['lleno', 'Una vivienda ya se llenó'],
    ['desborde', 'Una vivienda llega al 100%'],
    ['principal', 'El tinaco principal baja del mínimo para bombear'],
    ['bloqueo', 'Una bomba se bloquea por una protección'],
    ['esp', 'El ESP32 deja de mandar datos']
  ],
  house: [
    ['respuesta', 'El administrador responde mis mensajes'],
    ['llenando', 'Mi tinaco empieza a llenarse'],
    ['lleno', 'Mi tinaco ya se llenó'],
    ['bajo', 'Mi tinaco baja de 25%'],
    ['desborde', 'Mi tinaco llega al 100%']
  ]
};
let notifPrefs = { mensajes: true, respuesta: true, llenando: true, lleno: true, desborde: true, principal: true, bloqueo: true, esp: true, bajo: true, ...store.get('aqua-avisos', {}) };
let notifEnabled = store.get('aqua-avisos-on', false);
let swReg = null, lastConditions = null;
const lastNotified = {};
const notifSupported = () => 'Notification' in window;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(r => { swReg = r; }).catch(() => {});
async function notify(title, body, tag) {
  if (!notifEnabled || !notifSupported() || Notification.permission !== 'granted') return;
  const options = { body, tag, icon: 'icon-192.png', badge: 'icon-192.png', renotify: true, vibrate: [120, 60, 120] };
  try {
    const reg = swReg || (navigator.serviceWorker ? await navigator.serviceWorker.getRegistration() : null);
    if (reg) { await reg.showNotification(title, options); return; }
    new Notification(title, options);
  } catch (e) { console.warn('Notificación no mostrada', e); }
}
// Aviso en pantalla: tarjeta que entra deslizándose y se va sola.
function toast(title, body, tone = 'fill') {
  const box = $('toasts'); if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast ' + tone;
  el.innerHTML = `<span class="toast-icon">${iconSVG(tone === 'bad' ? 'alert' : 'drop')}</span><div><b>${esc(title)}</b><small>${esc(body)}</small></div>`;
  el.addEventListener('click', () => el.classList.add('out'));
  box.prepend(el);
  while (box.children.length > 3) box.lastChild.remove();
  setTimeout(() => el.classList.add('out'), 7000);
  el.addEventListener('animationend', e => { if (e.animationName === 'toastOut') el.remove(); });
}
function renderNotifSettings() {
  const perm = notifSupported() ? Notification.permission : 'unsupported';
  const active = notifEnabled && perm === 'granted';
  text('notifState', perm === 'unsupported' ? 'Este navegador no permite notificaciones; los avisos salen solo en la página.'
    : perm === 'denied' ? 'Bloqueadas en el navegador. Permítelas en la configuración del sitio.'
    : active ? 'Activadas en este dispositivo.' : 'Desactivadas (los avisos salen solo dentro de la página).');
  $('notifEnable').textContent = active ? 'Desactivar' : 'Activar';
  $('notifEnable').disabled = perm === 'unsupported' || perm === 'denied';
  $('notifTest').disabled = !active;
  const opts = NOTIF_OPTIONS[role?.house ? 'house' : 'admin'];
  setHTML($('notifOptions'), opts.map(([k, label]) => `<label class="check"><input type="checkbox" data-notif="${k}"><span>${label}</span></label>`).join(''));
  $$('[data-notif]').forEach(c => {
    c.checked = Boolean(notifPrefs[c.dataset.notif]); c.disabled = !active;
    if (!c.dataset.bound) { c.dataset.bound = '1'; c.addEventListener('change', () => { notifPrefs[c.dataset.notif] = c.checked; store.set('aqua-avisos', notifPrefs); }); }
  });
}
async function toggleNotifications() {
  if (!notifSupported()) return;
  if (notifEnabled && Notification.permission === 'granted') { notifEnabled = false; }
  else {
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    notifEnabled = perm === 'granted';
  }
  store.set('aqua-avisos-on', notifEnabled);
  renderNotifSettings();
}
// Condiciones que se vigilan; se avisa cuando pasan de "no" a "sí".
function currentConditions() {
  if (role?.house) {
    const recent = houseData && connected && isRecent(houseData.ultimaActualizacion);
    if (!recent) return null;
    const lv = houseData.nivel, full = number(houseData.llenoVivienda) ? houseData.llenoVivienda : 80;
    return {
      llenando: houseData.llenando === true,
      lleno: number(lv) && lv >= full,
      bajo: number(lv) && lv < 25,
      desborde: houseData.desborde === true
    };
  }
  const alerts = computeAlerts();
  const has = k => alerts.some(a => a.key === k);
  const pf = pumpsFresh(), full = number(pumpData?.llenoVivienda) ? pumpData.llenoVivienda : 80;
  const c = { esp: has('esp'), principal: has('principal'), desborde: pf && pumpData.desborde === true };
  for (const n of [1, 2]) {
    const lv = tankData(TANKS[n].key).nivel;
    c['bloqueo' + n] = has('bloqueo' + n);
    c['llenando' + n] = pf && pumpData['bomba' + n]?.encendida === true;
    c['lleno' + n] = number(lv) && lv >= full;
  }
  return c;
}
function checkNotifications() {
  if (!role) return;
  const cond = currentConditions();
  if (!cond) return;
  if (lastConditions) {
    const fire = (key, pref, title, body, tone, wait) => {
      if (!cond[key] || lastConditions[key]) return;
      if (Date.now() - (lastNotified[key] || 0) < wait * 60000) return;
      lastNotified[key] = Date.now();
      toast(title, body, tone);
      if (notifPrefs[pref] && !demo) notify(title, body, 'aqua-' + key);
    };
    if (role.house) {
      const lv = pct(houseData.nivel);
      fire('llenando', 'llenando', 'Tu tinaco se está llenando', `Va en ${lv}. Se detiene solo al llenarse.`, 'fill', 2);
      fire('lleno', 'lleno', 'Tu tinaco ya está lleno', `Llegó a ${lv}.`, 'ok', 10);
      fire('bajo', 'bajo', 'Tu tinaco está bajo', `Va en ${lv}. Se llenará si hay agua en el tinaco principal.`, 'warn', 30);
      fire('desborde', 'desborde', 'Tu tinaco llegó al 100%', 'Está completamente lleno.', 'ok', 5);
    } else {
      const p = tankData('principal');
      fire('desborde', 'desborde', `Vivienda ${pumpData?.casaDesborde || ''} al 100%`, 'Su tinaco está completamente lleno; su bomba no enciende.', 'warn', 5);
      fire('esp', 'esp', 'El ESP32 dejó de mandar datos', 'Revisa su alimentación y el hotspot.', 'bad', 15);
      fire('principal', 'principal', 'Poca agua en el tinaco principal', `Está en ${pct(p.nivel)}. Las bombas no pueden repartir.`, 'warn', 15);
      for (const n of [1, 2]) {
        const lv = pct(tankData(TANKS[n].key).nivel);
        fire('llenando' + n, 'llenando', `Vivienda ${n} se está llenando`, `Bomba ${n} encendida · va en ${lv}.`, 'fill', 2);
        fire('lleno' + n, 'lleno', `Vivienda ${n} ya está llena`, `Llegó a ${lv}; su bomba se apagó.`, 'ok', 10);
        fire('bloqueo' + n, 'bloqueo', `Bomba ${n} bloqueada`, display(pumpData?.['bomba' + n]?.motivo), 'bad', 15);
      }
    }
  }
  lastConditions = cond;
}

// 08. Historial permanente: /historial/AAAA-MM-DD/HHMM (cada 10 min) --------
let selectedDay = dayKey(new Date()), dayData = null, dayStatus = '', dayUnsub = null, dayLoadedFor = null;
function shiftDay(key, delta) {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta, 12));
  return dt.toISOString().slice(0, 10);
}
function daySamples() {
  if (!dayData) return [];
  return Object.entries(dayData)
    .filter(([k]) => /^\d{4}$/.test(k))
    .map(([k, v]) => ({ min: Number(k.slice(0, 2)) * 60 + Number(k.slice(2)), key: k, ...v }))
    .sort((a, b) => a.min - b.min);
}
function loadDay(key) {
  if (!role || role.house) return;
  selectedDay = key; $('dayInput').value = key;
  if (dayLoadedFor === key) { renderHistory(); return; }
  dayLoadedFor = key;
  if (dayUnsub) { dayUnsub(); dayUnsub = null; }
  dayData = null; dayStatus = 'Cargando…';
  if (demo) { dayData = demoDay(key); dayStatus = ''; renderHistory(); return; }
  if (!firebase) return;
  const token = generation;
  dayUnsub = firebase.onValue(firebase.ref(firebase.db, 'historial/' + key), snap => {
    if (token !== generation) return;
    dayData = snap.val(); dayStatus = ''; renderHistory();
  }, error => {
    if (token !== generation) return;
    dayStatus = error.code === 'PERMISSION_DENIED' ? 'Sin permiso para leer el historial: publica las reglas nuevas de Firebase.' : 'No se pudo leer el historial.';
    renderHistory();
  });
  renderHistory();
}
// La gráfica se dibuja al tamaño real de la pantalla (textos legibles en el celular).
function chartGeometry() {
  const W = Math.max(300, Math.round(($('dayChart').parentElement.clientWidth || 720) - 20));
  const H = W < 520 ? 230 : 260;
  return { W, H, L: 38, R: W - 6, T: 12, B: H - 62 };
}
function renderHistory() {
  const samples = daySamples();
  const today = dayKey(new Date());
  $('dayNext').disabled = selectedDay >= today;
  const g = chartGeometry();
  const xOf = min => g.L + (g.R - g.L) * min / 1440;
  const yOf = v => g.B - (g.B - g.T) * clamp(v) / 100;
  let svg = '<g class="grid">' + [0, 50, 100].map(v => `<line x1="${g.L}" x2="${g.R}" y1="${yOf(v)}" y2="${yOf(v)}"/>`).join('') + '</g>';
  svg += '<g class="axis">' + [0, 50, 100].map(v => `<text x="${g.L - 6}" y="${yOf(v) + 4}" text-anchor="end">${v}%</text>`).join('');
  svg += [0, 6, 12, 18, 24].map(h => `<text x="${xOf(h * 60)}" y="${g.H - 6}" text-anchor="${h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}">${h === 24 ? '24 h' : String(h).padStart(2, '0')}</text>`).join('') + '</g>';
  // Franjas de bombas (cada muestra = 10 min).
  const slot = (g.R - g.L) * 10 / 1440;
  [1, 2].forEach(n => {
    const y = g.B + 10 + (n - 1) * 12;
    svg += `<text class="strip-label" x="${g.L - 6}" y="${y + 7}" text-anchor="end">B${n}</text><line class="strip-base" x1="${g.L}" x2="${g.R}" y1="${y + 3}" y2="${y + 3}"/>`;
    svg += samples.filter(s => s['b' + n] === 1).map(s => `<rect class="strip" x="${xOf(s.min).toFixed(1)}" y="${y}" width="${Math.max(1.5, slot).toFixed(1)}" height="6" rx="1"/>`).join('');
  });
  // Líneas: se cortan cuando faltan más de 20 min de datos.
  svg += TANKS.map(t => {
    const segs = []; let cur = [], prev = null;
    for (const s of samples) {
      const v = s[t.h];
      if (!number(v)) { if (cur.length) segs.push(cur); cur = []; prev = null; continue; }
      if (prev !== null && s.min - prev > 20) { segs.push(cur); cur = []; }
      cur.push(`${xOf(s.min).toFixed(1)},${yOf(v).toFixed(1)}`); prev = s.min;
    }
    if (cur.length) segs.push(cur);
    return segs.map(seg => {
      if (seg.length === 1) { const [x, y] = seg[0].split(','); seg.push(`${(+x + 3).toFixed(1)},${y}`); }
      return `<polyline pathLength="1" style="stroke:${t.color}" points="${seg.join(' ')}"/>`;
    }).join('');
  }).join('');
  // Agua bajo la línea del tinaco principal.
  const main = samples.filter(s => number(s.p));
  const area = main.length > 1 ? `<defs><linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--t0);stop-opacity:.35"/><stop offset="1" style="stop-color:var(--t0);stop-opacity:0"/></linearGradient></defs>
    <path class="area" fill="url(#areaGrad)" d="M${xOf(main[0].min).toFixed(1)} ${g.B} ${main.map(s => `L${xOf(s.min).toFixed(1)} ${yOf(s.p).toFixed(1)}`).join(' ')} L${xOf(main[main.length - 1].min).toFixed(1)} ${g.B}Z"/>` : '';
  const chart = $('dayChart');
  chart.setAttribute('viewBox', `0 0 ${g.W} ${g.H}`);
  chart.innerHTML = area + svg;
  show('dayEmpty', samples.length === 0);
  text('dayEmpty', dayStatus || 'Sin registros este día.');
  $('daySummary').innerHTML = TANKS.map(t => {
    const vals = samples.map(s => s[t.h]).filter(number);
    const f = v => number(v) ? `${Math.round(v)}%` : '—';
    return `<tr><td><span class="swatch" style="background:${t.color}"></span>${t.name}</td><td>${f(vals.length ? Math.min(...vals) : null)}</td><td>${f(vals.length ? Math.max(...vals) : null)}</td><td>${f(vals[vals.length - 1])}</td></tr>`;
  }).join('');
  const [y, m, d] = selectedDay.split('-').map(Number);
  const label = fmtDia.format(new Date(Date.UTC(y, m - 1, d, 18)));
  const minutes = [1, 2].map(n => samples.filter(s => s['b' + n] === 1).length * 10);
  text('dayNote', samples.length ? `${label[0].toUpperCase() + label.slice(1)} · ${samples.length} lecturas · bomba 1 encendida ~${minutes[0]} min, bomba 2 ~${minutes[1]} min.` : '');
}
function exportHistory() {
  const samples = daySamples();
  const n = v => number(v) ? v.toFixed(1) : '';
  const rows = ['fecha,hora,principal_pct,vivienda1_pct,vivienda2_pct,bomba1,bomba2,senal_dbm',
    ...samples.map(s => [selectedDay, `${s.key.slice(0, 2)}:${s.key.slice(2)}`, n(s.p), n(s.c1), n(s.c2), s.b1 === 1 ? 'encendida' : 'apagada', s.b2 === 1 ? 'encendida' : 'apagada', number(s.s) ? s.s : ''].join(','))];
  const url = URL.createObjectURL(new Blob(['﻿' + rows.join('\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = `aquasolidaria-${selectedDay}${demo ? '-demo' : ''}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// 08B. Consumo por vivienda: se calcula con /historial (una lectura cada 10 min).
// Cada bajada del nivel entre dos lecturas cuenta como agua usada; las subidas
// son llenado. Bajadas menores a 1% se ignoran (ruido del sensor).
let usageDays = {}, usageLoadedAt = 0, usageStatus = '';
const USE_KEYS = ['c1', 'c2'];
function samplesOf(data) {
  return Object.entries(data || {}).filter(([k]) => /^\d{4}$/.test(k))
    .map(([k, v]) => ({ min: Number(k.slice(0, 2)) * 60 + Number(k.slice(2)), ...v })).sort((a, b) => a.min - b.min);
}
function usageOf(samples, key) {
  let used = 0, filled = 0, prev = null;
  const hours = Array(24).fill(0);
  for (const s of samples) {
    const v = s[key];
    if (!number(v)) { prev = null; continue; }
    if (prev && s.min - prev.min <= 20) {
      const d = v - prev.v;
      if (d < -1) { used += -d; hours[Math.floor(s.min / 60)] += -d; }
      else if (d > 1) filled += d;
    }
    prev = { v, min: s.min };
  }
  return { used, filled, hours };
}
// Convierte % del tinaco a litros (si hay capacidad) o a cm de agua.
function amount(pctValue, n) {
  const x = sensorData?.[TANKS[n].key] || {};
  if (number(x.capacidadLitros) && x.capacidadLitros > 0) return { value: pctValue / 100 * x.capacidadLitros, unit: 'L', digits: 1 };
  if (number(x.vacioCm) && number(x.llenoCm)) return { value: pctValue / 100 * (x.vacioCm - x.llenoCm), unit: 'cm de agua', digits: 1 };
  return { value: pctValue, unit: '% del tinaco', digits: 0 };
}
const fmtAmount = a => `${a.value.toFixed(a.digits)} ${a.unit}`;
async function loadUsage(force = false) {
  if (!role || role.house) return;
  const today = dayKey(new Date());
  const keys = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6));
  if (!force && Date.now() - usageLoadedAt < 5 * 60000 && usageDays[today]) { renderUsage(); return; }
  usageStatus = 'Cargando…'; renderUsage();
  try {
    if (demo) keys.forEach(k => { usageDays[k] = demoDay(k); });
    else {
      const snaps = await Promise.all(keys.map(k => firebase.get(firebase.ref(firebase.db, 'historial/' + k))));
      keys.forEach((k, i) => { usageDays[k] = snaps[i].val(); });
    }
    usageLoadedAt = Date.now(); usageStatus = '';
  } catch (e) {
    usageStatus = e.code === 'PERMISSION_DENIED' ? 'Sin permiso para leer el historial.' : 'No se pudo leer el historial.';
  }
  renderUsage();
}
function barsSVG(svg, groups, labels, max, unitLabel) {
  const W = Math.max(300, Math.round((svg.parentElement.clientWidth || 720) - 20)), H = W < 520 ? 200 : 220;
  const L = 34, R = W - 6, T = 14, B = H - 30;
  const gw = (R - L) / groups.length, bw = Math.max(2, Math.min(18, gw * 0.34));
  const top = max > 0 ? max : 1;
  let out = '<g class="grid">' + [0, 0.5, 1].map(f => `<line x1="${L}" x2="${R}" y1="${B - (B - T) * f}" y2="${B - (B - T) * f}"/>`).join('') + '</g>';
  out += `<g class="axis"><text x="${L - 6}" y="${T + 4}" text-anchor="end">${top.toFixed(top < 10 ? 1 : 0)}</text><text x="${L - 6}" y="${B + 4}" text-anchor="end">0</text>`;
  out += labels.map((lb, i) => lb ? `<text x="${(L + gw * i + gw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${lb}</text>` : '').join('') + '</g>';
  groups.forEach((vals, i) => vals.forEach((v, j) => {
    const h = Math.max(v > 0 ? 2 : 0, (B - T) * v / top);
    const x = L + gw * i + gw / 2 + (j === 0 ? -bw - 1 : 1);
    out += `<rect class="bar" style="fill:var(--t${j + 1});animation-delay:${(i * 0.03).toFixed(2)}s" x="${x.toFixed(1)}" y="${(B - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(4, bw / 2).toFixed(1)}"><title>${unitLabel(j, v)}</title></rect>`;
  }));
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = out;
}
function renderUsage() {
  if (currentPage !== 'consumo') return;
  const today = dayKey(new Date());
  const todaySamples = samplesOf(usageDays[today]);
  const u = USE_KEYS.map(k => usageOf(todaySamples, k));
  setHTML($('usageToday'), [1, 2].map(n => {
    const x = u[n - 1], used = amount(x.used, n), got = amount(x.filled, n);
    return `<article class="usage-card" style="--c:var(--t${n})">
      <div class="usage-top"><span class="usage-drop">${iconSVG('drop')}</span><b>Vivienda ${n}</b><span class="muted small">hoy</span></div>
      <div class="usage-big">${used.value.toFixed(used.digits)}<small>${used.unit}</small></div>
      <p class="muted small">usados hoy · recibió ${fmtAmount(got)}</p>
      <div class="usage-meter"><i style="width:${Math.min(100, x.used).toFixed(0)}%"></i></div>
    </article>`;
  }).join('') + (usageStatus ? `<p class="muted small">${esc(usageStatus)}</p>` : ''));
  // Por hora (hoy)
  const hg = Array.from({ length: 24 }, (_, h) => [amount(u[0].hours[h], 1).value, amount(u[1].hours[h], 2).value]);
  const hmax = Math.max(0, ...hg.flat());
  barsSVG($('usageHours'), hg, Array.from({ length: 24 }, (_, h) => h % 6 === 0 ? String(h).padStart(2, '0') : ''), hmax,
    (j, v) => `Vivienda ${j + 1}: ${v.toFixed(1)} ${amount(1, j + 1).unit}`);
  // Últimos 7 días
  const keys = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6));
  const wg = keys.map(k => { const sm = samplesOf(usageDays[k]); return [amount(usageOf(sm, 'c1').used, 1).value, amount(usageOf(sm, 'c2').used, 2).value]; });
  const wmax = Math.max(0, ...wg.flat());
  const dayName = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', weekday: 'short' });
  barsSVG($('usageWeek'), wg, keys.map(k => { const [y, m, d] = k.split('-').map(Number); return k === today ? 'hoy' : dayName.format(new Date(Date.UTC(y, m - 1, d, 12))).replace('.', ''); }), wmax,
    (j, v) => `Vivienda ${j + 1}: ${v.toFixed(1)} ${amount(1, j + 1).unit}`);
}

// 08C. Mensajes de las viviendas al administrador: /mensajes/casaN/{id}
// La vivienda crea; el administrador u operador marca visto, responde o borra.
const MSG_TYPES = {
  agua: ['drop', 'Necesito agua'], bomba: ['pump', 'Mi bomba no funciona'], fuga: ['alert', 'Hay una fuga'],
  sensor: ['sensor', 'El nivel marca mal'], otro: ['list', 'Otro']
};
let messages = null, myMessages = null, msgStatusText = '', msgType = null, lastSent = 0;
let seenMsgIds = null, seenReplies = null;
const msgWhen = t => {
  if (!number(t)) return '';
  const k = dayKey(new Date(t)), today = dayKey(new Date());
  return (k === today ? 'hoy ' : k === shiftDay(today, -1) ? 'ayer ' : fmtDia.format(t) + ' · ') + fmtHora.format(t);
};
function allMessages() {
  const out = [];
  for (const casa of ['casa1', 'casa2']) for (const [id, m] of Object.entries(messages?.[casa] || {})) if (m && m.texto) out.push({ ...m, id, casa });
  return out.sort((a, b) => (b.t || 0) - (a.t || 0));
}
const unreadCount = () => allMessages().filter(m => !m.leido).length;
function onMessages() {
  const list = allMessages();
  // Mensajes nuevos -> aviso (no al cargar la primera vez).
  if (seenMsgIds) {
    for (const m of list) if (!seenMsgIds.has(m.casa + m.id) && !m.leido) {
      const title = `${m.casa === 'casa1' ? 'Vivienda 1' : 'Vivienda 2'}: ${MSG_TYPES[m.tipo]?.[1] || 'Mensaje'}`;
      toast(title, m.texto, m.tipo === 'fuga' || m.tipo === 'bomba' ? 'bad' : 'fill');
      if (notifPrefs.mensajes && !demo) notify(title, m.texto, 'aqua-msg-' + m.id);
    }
  }
  seenMsgIds = new Set(list.map(m => m.casa + m.id));
  const n = unreadCount();
  document.querySelectorAll('.nav-link[data-page="events"]').forEach(a => {
    let b = a.querySelector('.nav-badge');
    if (!b) { b = document.createElement('span'); b.className = 'nav-badge'; a.append(b); }
    b.textContent = n; b.hidden = n === 0;
  });
  if (currentPage === 'events') renderInbox();
}
function renderInbox() {
  const box = $('inbox'); if (!box) return;
  const kept = {};
  box.querySelectorAll('[data-reply-input]').forEach(i => { if (i.value) kept[i.dataset.replyInput] = i.value; });
  const list = allMessages();
  const html = list.map(m => {
    const key = `${m.casa}/${m.id}`, n = m.casa === 'casa1' ? 1 : 2, [ic, label] = MSG_TYPES[m.tipo] || MSG_TYPES.otro;
    return `<article class="msg ${m.leido ? '' : 'unread'}" style="--c:var(--t${n})">
      <div class="msg-head"><span class="msg-house">Vivienda ${n}</span><span class="msg-type">${iconSVG(ic)}${esc(label)}</span><time>${msgWhen(m.t)}</time></div>
      <p class="msg-text">${esc(m.texto)}</p>
      ${m.respuesta ? `<p class="msg-reply"><b>Tu respuesta${number(m.respondido) ? ' · ' + msgWhen(m.respondido) : ''}:</b> ${esc(m.respuesta)}</p>` : ''}
      <div class="msg-actions">
        <input type="text" maxlength="300" placeholder="Responder a la vivienda ${n}…" data-reply-input="${key}">
        <button class="btn small" type="button" data-reply="${key}">${iconSVG('send')}Responder</button>
        ${m.leido ? '' : `<button class="btn ghost small" type="button" data-read="${key}">Visto</button>`}
        <button class="icon-btn" type="button" data-del="${key}" title="Borrar mensaje" aria-label="Borrar mensaje">${iconSVG('trash')}</button>
      </div>
    </article>`;
  }).join('');
  setHTML(box, html);
  box.querySelectorAll('[data-reply-input]').forEach(i => { if (kept[i.dataset.replyInput]) i.value = kept[i.dataset.replyInput]; });
  show('inboxEmpty', !list.length);
  text('inboxEmpty', messages === null && !demo ? 'Cargando mensajes…' : 'No hay mensajes de las viviendas.');
  const n = unreadCount();
  text('msgCount', n); show('msgCount', n > 0);
}
async function msgUpdate(key, data, okText) {
  if (demo) {
    const [casa, id] = key.split('/');
    if (data === null) delete messages[casa][id]; else Object.assign(messages[casa][id], data, data.respondido ? { respondido: Date.now() } : {});
    toast('Demostración', okText, 'ok'); onMessages(); return;
  }
  try {
    const ref = firebase.ref(firebase.db, 'mensajes/' + key);
    if (data === null) await firebase.remove(ref); else await firebase.update(ref, data);
    toast('Listo', okText, 'ok');
  } catch (e) { toast('No se pudo', e.code === 'PERMISSION_DENIED' ? 'Sin permiso: revisa las reglas de Firebase.' : (e.code || 'error'), 'bad'); }
}
function inboxClick(e) {
  const r = e.target.closest('[data-reply]'), v = e.target.closest('[data-read]'), d = e.target.closest('[data-del]');
  if (r) {
    const key = r.dataset.reply, input = document.querySelector(`[data-reply-input="${key}"]`), txt = input?.value.trim();
    if (!txt) { input?.focus(); return; }
    msgUpdate(key, { respuesta: txt.slice(0, 300), respondido: demo ? 1 : firebase.serverTimestamp(), leido: true }, 'Respuesta enviada a la vivienda.');
    input.value = '';
  } else if (v) msgUpdate(v.dataset.read, { leido: true }, 'Mensaje marcado como visto.');
  else if (d) {
    if (!d.classList.contains('confirm')) { d.classList.add('confirm'); d.title = 'Toca otra vez para borrar'; setTimeout(() => d.classList.remove('confirm'), 3000); return; }
    msgUpdate(d.dataset.del, null, 'Mensaje borrado.');
  }
}
// Vivienda: escribir y ver sus mensajes.
function renderCompose() {
  $$('[data-msg-type]').forEach(b => b.classList.toggle('active', b.dataset.msgType === msgType));
  const wait = Math.ceil((20000 - (Date.now() - lastSent)) / 1000);
  $('msgSend').disabled = !msgType || !connected || wait > 0;
  text('msgStatus', msgStatusText || (!connected ? 'Sin conexión.' : wait > 0 ? `Puedes mandar otro en ${wait} s.` : msgType ? `Motivo: ${MSG_TYPES[msgType][1]}` : 'Elige un motivo.'));
}
async function sendMessage() {
  if (!role?.house || !msgType || !firebase) return;
  const texto = ($('msgText').value.trim() || MSG_TYPES[msgType][1]).slice(0, 300);
  $('msgSend').disabled = true; msgStatusText = 'Enviando…'; renderCompose();
  try {
    await firebase.push(firebase.ref(firebase.db, 'mensajes/' + role.house), { tipo: msgType, texto, t: firebase.serverTimestamp(), leido: false });
    lastSent = Date.now(); msgType = null; $('msgText').value = ''; msgStatusText = '';
    const c = document.querySelector('.compose'); c.classList.remove('sent'); void c.offsetWidth; c.classList.add('sent');
    toast('Mensaje enviado', 'El administrador lo verá en su página.', 'ok');
  } catch (e) { msgStatusText = e.code === 'PERMISSION_DENIED' ? 'Sin permiso para enviar (reglas de Firebase).' : 'No se pudo enviar.'; }
  renderCompose();
}
function renderMyMessages() {
  const list = Object.entries(myMessages || {}).filter(([, m]) => m && m.texto).map(([id, m]) => ({ ...m, id })).sort((a, b) => (b.t || 0) - (a.t || 0));
  if (seenReplies) for (const m of list) if (m.respuesta && !seenReplies.has(m.id)) {
    toast('El administrador respondió', m.respuesta, 'ok');
    if (notifPrefs.respuesta) notify('El administrador respondió', m.respuesta, 'aqua-resp-' + m.id);
  }
  seenReplies = new Set(list.filter(m => m.respuesta).map(m => m.id));
  setHTML($('myMessages'), list.map(m => {
    const [ic, label] = MSG_TYPES[m.tipo] || MSG_TYPES.otro;
    const st = m.respuesta ? ['ok', 'Respondido'] : m.leido ? ['fill', 'Visto'] : ['', 'Enviado'];
    return `<article class="msg mine">
      <div class="msg-head"><span class="msg-type">${iconSVG(ic)}${esc(label)}</span><span class="msg-state ${st[0]}">${st[1]}</span><time>${msgWhen(m.t)}</time></div>
      <p class="msg-text">${esc(m.texto)}</p>
      ${m.respuesta ? `<p class="msg-reply"><b>Administrador:</b> ${esc(m.respuesta)}</p>` : ''}
    </article>`;
  }).join(''));
  show('myMessagesEmpty', !list.length);
}
// Prioridad de llenado (orden 7).
function renderPriority(online) {
  const pr = pumpsFresh() ? (pumpData.prioridad || 0) : null;
  $$('[data-priority]').forEach(b => {
    b.classList.toggle('active', pr !== null && Number(b.dataset.priority) === pr);
    b.disabled = !(demo || (online && role?.admin && !calPending)) || pr === null;
  });
  const m = calMessage.prio;
  if (m) { text('priorityMsg', m.text); $('priorityMsg').className = 'note small cal-msg ' + (m.tone || ''); }
}

// 09. Eventos: los últimos 200 de /eventos -----------------------------------
let eventsData = null, eventsStatus = 'Cargando…', eventFilter = 'todo';
const FILTERS = { todo: null, bombas: ['bomba', 'orden'], proteccion: ['proteccion'], sistema: ['sistema', 'calibracion'] };
function renderEvents() {
  const all = eventsData ? Object.values(eventsData).filter(e => e && e.texto) : [];
  const allowed = FILTERS[eventFilter];
  const list = all.filter(e => !allowed || allowed.includes(e.tipo))
    .map(e => ({ ...e, when: number(e.fecha) && e.fecha > 1.7e12 ? e.fecha : e.recibido }))
    .sort((a, b) => (b.when || 0) - (a.when || 0));
  const today = dayKey(new Date()), yesterday = shiftDay(today, -1);
  let html = '', lastDay = null, shownEvents = 0;
  for (const e of list) {
    const k = number(e.when) ? dayKey(new Date(e.when)) : '';
    if (k !== lastDay) {
      lastDay = k;
      const label = k === today ? 'Hoy' : k === yesterday ? 'Ayer' : number(e.when) ? fmtDia.format(e.when) : 'Sin fecha';
      html += `<div class="event-day">${esc(label)}</div>`;
    }
    const delay = Math.min(shownEvents++, 18) * 0.035;
    html += `<div class="event" style="animation-delay:${delay}s"><time>${number(e.when) ? fmtHora.format(e.when) : '—'}</time><span class="dot t-${esc(e.tipo || 'sistema')}"></span><span>${esc(e.texto)}</span></div>`;
  }
  setHTML($('eventList'), html);
  show('eventEmpty', !list.length);
  text('eventEmpty', eventsStatus || (all.length ? 'No hay eventos de este tipo.' : 'Todavía no hay eventos. Aparecen cuando el ESP32 con firmware 6.0 se conecta.'));
}

// 10. Ajustes y calibración ------------------------------------------------
let calPending = null, calResult = null;
const calMessage = {}, calDirty = {};
function renderCalibration() {
  if (!(role?.admin || demo)) return;
  const box = $('calibrationRows');
  const fresh = sensorsFresh();
  const online = freshness() === 'online';
  if (!box.dataset.built) {
    box.innerHTML = TANKS.map((t, i) => `<div class="cal" data-cal="${i}">
      <div class="cal-head"><b>${t.name}</b><span class="muted small" id="calNow${i}">—</span></div>
      <div class="cal-fields">
        <label>Vacío (cm)<input id="calV${i}" type="number" inputmode="decimal" step="0.5" min="3" max="400"></label>
        <label>Lleno (cm)<input id="calL${i}" type="number" inputmode="decimal" step="0.5" min="3" max="400"></label>
        <button class="btn primary small" type="button" data-cal-save="${i}">Guardar</button>
      </div>
      <div class="cal-fields">
        <label>Capacidad (litros)<input id="calC${i}" type="number" inputmode="decimal" step="0.1" min="0" max="100000" placeholder="Ej. 2.5"></label>
        <button class="btn ghost small" type="button" data-cal-cap="${i}">Guardar capacidad</button>
      </div>
      <div class="cal-actions">
        <button class="btn ghost small" type="button" data-cal-act="${i}:1">Lectura actual = vacío</button>
        <button class="btn ghost small" type="button" data-cal-act="${i}:2">Lectura actual = lleno</button>
        <button class="btn ghost small" type="button" data-cal-act="${i}:4">Valores de fábrica</button>
      </div>
      <p class="cal-msg" id="calMsg${i}"></p>
    </div>`).join('');
    box.dataset.built = '1';
    box.querySelectorAll('input').forEach(inp => inp.addEventListener('input', () => { calDirty[(inp.id.startsWith('calC') ? 'c' : '') + inp.id.slice(-1)] = true; renderCalibration(); }));
    box.querySelectorAll('[data-cal-save]').forEach(b => b.addEventListener('click', () => sendCalibration(Number(b.dataset.calSave), 3)));
    box.querySelectorAll('[data-cal-cap]').forEach(b => b.addEventListener('click', () => sendCalibration(Number(b.dataset.calCap), 5)));
    box.querySelectorAll('[data-cal-act]').forEach(b => b.addEventListener('click', () => { const [i, a] = b.dataset.calAct.split(':').map(Number); sendCalibration(i, a); }));
  }
  if (calPending && Date.now() - calPending.start > 15000) {
    calMessage[calPending.tank] = { tone: 'bad', text: 'El ESP32 no respondió. Revisa que tenga el firmware 6.1 y esté en línea.' };
    calPending = null;
  }
  renderSwap(online);
  renderPriority(online);
  TANKS.forEach((t, i) => {
    const x = fresh ? (sensorData?.[t.key] || {}) : {};
    const v = $('calV' + i), l = $('calL' + i);
    if (!calDirty[i] && document.activeElement !== v && document.activeElement !== l) {
      v.value = number(x.vacioCm) ? x.vacioCm : '';
      l.value = number(x.llenoCm) ? x.llenoCm : '';
    }
    const c = $('calC' + i);
    if (!calDirty['c' + i] && document.activeElement !== c) c.value = number(x.capacidadLitros) ? x.capacidadLitros : '';
    const ok = !demo && online && !calPending;
    text('calNow' + i, number(x.ecoCm) ? `Lectura actual ${x.ecoCm.toFixed(1)} cm` : 'Sin lectura');
    $$(`[data-cal-save="${i}"], [data-cal-act^="${i}:"], [data-cal-cap="${i}"]`).forEach(b => { b.disabled = !ok; });
    const vv = parseFloat(v.value), ll = parseFloat(l.value);
    const m = calMessage[i] || (demo ? { text: 'En la demostración no se envía nada.' }
      : !online ? { text: 'Disponible cuando el ESP32 está en línea.' }
      : number(vv) && number(ll) && vv > ll ? { text: `Al 100% quedan ${ll.toFixed(1)} cm de aire bajo el sensor · ${(vv - ll).toFixed(1)} cm útiles.` }
      : { text: '' });
    const el = $('calMsg' + i); el.textContent = m.text; el.className = 'cal-msg ' + (m.tone || '');
  });
}
function validCalibration(v, l) {
  if (!number(v) || !number(l)) return 'Escribe vacío y lleno.';
  if (l < 3) return 'Lleno debe ser de 3 cm o más (más cerca el sensor no mide bien y se puede mojar).';
  if (v > 400) return 'Vacío es demasiado lejos para el sensor.';
  if (v - l < 3) return 'Vacío debe ser al menos 3 cm mayor que lleno.';
  return '';
}
async function sendCalibration(i, accion, extra) {
  if (accion === 7 && demo) { demoPriority = extra; demoData(); renderAll(); toast('Demostración', extra ? `La vivienda ${extra} se llena primero.` : 'Las dos viviendas a la vez.', 'ok'); return; }
  if (demo || !role?.admin || !firebase || calPending) return;
  if (accion === 6) i = 'swap';
  if (accion === 7) { if (demo) { demoPriority = extra; demoData(); renderAll(); return; } i = 'prio'; }
  const payload = { t: firebase.serverTimestamp(), tanque: accion >= 6 ? 0 : i, accion };
  if (accion === 7) payload.prioridad = extra;
  if (accion === 3) {
    const v = parseFloat($('calV' + i).value), l = parseFloat($('calL' + i).value);
    const err = validCalibration(v, l);
    if (err) { calMessage[i] = { tone: 'bad', text: err }; renderCalibration(); return; }
    payload.vacio = Math.round(v * 10) / 10; payload.lleno = Math.round(l * 10) / 10;
  }
  if (accion === 5) {
    const c = parseFloat($('calC' + i).value || '0');
    if (!number(c) || c < 0 || c > 100000) { calMessage[i] = { tone: 'bad', text: 'Escribe la capacidad en litros (0 para borrarla).' }; renderCalibration(); return; }
    payload.capacidad = Math.round(c * 10) / 10;
  }
  if (accion === 6) payload.cruzadas = pumpData?.cruzadas ? 0 : 1;
  calMessage[i] = { text: 'Enviando…' }; renderCalibration();
  try {
    await firebase.set(firebase.ref(firebase.db, 'calibracion/orden'), payload);
    const snap = await firebase.get(firebase.ref(firebase.db, 'calibracion/orden/t'));
    calPending = { t: snap.val(), tank: i, start: Date.now() };
    calMessage[i] = { text: 'Esperando la respuesta del ESP32…' };
    checkCalibration();
  } catch (e) {
    calMessage[i] = { tone: 'bad', text: e.code === 'PERMISSION_DENIED' ? 'Sin permiso: publica las reglas nuevas de Firebase.' : 'No se pudo enviar: ' + (e.code || 'error') };
  }
  renderCalibration();
}
function checkCalibration() {
  if (!calPending || !calResult || calResult.t !== calPending.t) return;
  calMessage[calPending.tank] = { tone: calResult.ok ? 'ok' : 'bad', text: calResult.mensaje || (calResult.ok ? 'Guardado.' : 'No se guardó.') };
  if (calResult.ok) { calDirty[calPending.tank] = false; calDirty['c' + calPending.tank] = false; }
  calPending = null;
  renderCalibration();
}
// Intercambiar bombas (orden 6). Se guarda el mensaje con la clave 'swap'.
function renderSwap(online) {
  const cruz = pumpsFresh() && pumpData.cruzadas === true;
  text('swapState', !pumpsFresh() ? 'Esperando al ESP32…'
    : cruz ? 'Intercambiadas: bomba 1 = GPIO 32 · bomba 2 = GPIO 26' : 'Normal: bomba 1 = GPIO 26 · bomba 2 = GPIO 32');
  $('swapButton').textContent = cruz ? 'Regresar a normal' : 'Intercambiar';
  $('swapButton').disabled = demo || !online || Boolean(calPending) || !pumpsFresh();
  const m = calMessage.swap;
  if (m) { text('swapMsg', m.text); $('swapMsg').className = 'note small cal-msg ' + (m.tone || ''); }
}
function renderPumpConfig() {
  const d = pumpsFresh() ? pumpData : null;
  setHTML($('pumpConfig'), (d ? [
    ['Automático', `Arranca abajo de ${d.rearmeVivienda}% · se apaga en ${d.llenoVivienda}%`],
    ['Botón Encender', `Llena hasta ${d.limiteVivienda}%; nunca pasa de ahí`],
    ['Tinaco principal', `Bombea con ${d.arranque}% o más · se detiene abajo de ${d.paro}%`],
    ['Tiempo máximo', number(d.tiempoMax) && d.tiempoMax > 0 ? `${d.tiempoMax} s seguidos` : 'Sin límite'],
    ['Sin avance', 'Se bloquea si en 30 s la vivienda no sube 2%'],
    ['Pines', 'Bomba 1 GPIO 26 · Bomba 2 GPIO 32']
  ] : [['Estado', 'Esperando al ESP32']]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join(''));
}
function renderTheme() {
  const t = store.get('aqua-tema', 'sistema');
  $$('[data-theme-choice]').forEach(b => b.classList.toggle('active', b.dataset.themeChoice === t));
}
function applyTheme(choice) {
  if (choice) store.set('aqua-tema', choice);
  const t = store.get('aqua-tema', 'sistema');
  const dark = t === 'oscuro' || (t === 'sistema' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#021120' : '#e6f7ff';
  renderTheme();
}

// 11. Mi tinaco (cuentas de vivienda): solo /viviendas/casaN ------------------
function renderHouse() {
  const recent = houseData && connected && isRecent(houseData.ultimaActualizacion);
  const x = recent ? houseData : {};
  const lv = number(x.nivel) ? clamp(x.nivel) : null;
  const svg = $('houseSvg');
  if (svg && !svg.dataset.built) {
    svg.innerHTML = vessel('houseBig', housePath(80, 10, 160, 62, 12), 10, 150, 6, 148, role?.house === 'casa2' ? 2 : 1,
      `<g class="bubbles">${[[50, 0], [70, 1.2], [92, 0.6], [110, 1.9], [64, 2.6]].map(([x, d]) => `<circle class="bubble" cx="${x}" cy="10" r="2.2" style="animation-delay:${d}s"/>`).join('')}</g>`,
      [0, 0.33, 0.66].map(d => `<ellipse class="drip big-drip" cx="80" cy="20" rx="3" ry="4" style="animation-delay:${d}s"/>`).join('')) +
      '<path class="shine" d="M34 84v50"/>';
    svg.dataset.built = '1';
  }
  setWater('houseBig', lv);
  const filling = recent && houseData.llenando === true;
  show('housePro', recent && houseData.prioridad === true);
  text('housePump', !recent ? '—' : houseData.bombaBloqueada ? 'Detenida por seguridad' : filling ? 'Mandando agua'
    : houseData.modoBomba === 'automatico' ? 'Automático · en espera' : houseData.modoBomba ? 'Manual · apagada' : '—');
  $('houseBigClip')?.classList.toggle('filling', filling);
  show('houseFilling', filling);
  $('houseLevel').innerHTML = lv === null ? '—' : Math.round(lv) + '<small>%</small>';
  text('houseDistance', number(x.distanciaCm) ? `${x.distanciaCm.toFixed(1)} cm` : '—');
  text('houseSensor', recent ? stateInfo(x.estadoUltrasonico)[1] : 'Sin lectura reciente');
  text('houseUpdated', number(houseData?.ultimaActualizacion) ? `Actualizado ${ago(houseData.ultimaActualizacion)}` : '—');
  text('houseNotice', !recent ? 'Sin información reciente. El sistema puede estar apagado o sin internet.'
    : lv === null ? 'El sensor de tu tinaco no da lectura. Avísale al administrador.'
    : houseData.desborde ? 'Tu tinaco está completamente lleno (100%).'
    : filling ? 'El agua viene en camino desde el tinaco principal. Se detiene sola al llenarse.'
    : houseData.bombaBloqueada ? 'La bomba de tu tinaco se detuvo por seguridad. Avísale al administrador.'
    : lv < 50 ? 'Abajo de la mitad: se llenará solo si hay agua en el tinaco principal.' : 'Tu tinaco tiene agua suficiente.');
}

function renderAll() {
  if (!role) return;
  renderDevice();
  if (role.house) {
    renderHouse();
    renderCompose();
    if (currentPage === 'settings') { renderNotifSettings(); renderTheme(); }
    checkNotifications();
    return;
  }
  renderPumps();   // Primero: resuelve confirmaciones pendientes
  if (currentPage === 'overview') { renderNetwork(); renderAlerts(); renderKpis(); }
  if (currentPage === 'sensors') renderSensors();
  if (currentPage === 'settings') { renderNotifSettings(); renderTheme(); renderCalibration(); renderPumpConfig(); }
  checkNotifications();
}

// 12. Firebase --------------------------------------------------------------
function stopSession() {
  generation++;
  for (const u of unsubscribers) u();
  unsubscribers = [];
  if (dayUnsub) { dayUnsub(); dayUnsub = null; }
  clearInterval(demoTimer); demoTimer = null;
  role = null; demo = false; device = null; connected = false; offset = 0; currentPage = null;
  sensorData = null; pumpData = null; houseData = null;
  dayData = null; dayLoadedFor = null; eventsData = null; eventsStatus = 'Cargando…';
  usageDays = {}; usageLoadedAt = 0; usageStatus = '';
  messages = null; myMessages = null; seenMsgIds = null; seenReplies = null; msgType = null; msgStatusText = '';
  pumpSending = false; pumpMessage = ''; pumpPending = null; calPending = null; calResult = null;
  for (const k in calMessage) delete calMessage[k];
  for (const k in calDirty) delete calDirty[k];
  lastConditions = null;
  errorBanner(''); show('shell', false); show('welcome', true);
}
async function initFirebase() {
  try {
    const [config, authSDK, dbSDK] = await Promise.all([
      import('./firebase-config.js'),
      import('https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/12.11.0/firebase-database.js')
    ]);
    firebase = { ...config, ...authSDK, ...dbSDK };
    await firebase.setPersistence(firebase.auth, firebase.browserLocalPersistence);
    firebase.onAuthStateChanged(firebase.auth, user => {
      if (demo && !user) return;
      stopSession();
      if (!user) { loginMessage(''); return; }
      const r = roles[user.uid];
      if (!r) { firebase.signOut(firebase.auth).catch(() => {}); loginMessage('Esta cuenta no tiene acceso.', true); return; }
      openShell(r); startListeners();
    });
    $('loginButton').disabled = false; loginMessage('');
  } catch (e) {
    console.error('No se pudo iniciar Firebase', e);
    loginMessage('No se pudo conectar. Revisa internet o entra a la demostración.', true);
  }
}
function startListeners() {
  const token = generation;
  const listen = (q, fn, onError) => {
    const ref = typeof q === 'string' ? firebase.ref(firebase.db, q) : q;
    unsubscribers.push(firebase.onValue(ref, s => { if (token === generation) fn(s.val()); }, e => {
      if (token !== generation) return;
      console.error(q, e.code);
      if (onError) onError(e); else errorBanner('No se pudo leer ' + q + '. Revisa los permisos de Firebase.');
    }));
  };
  listen('.info/connected', v => { connected = v === true; renderAll(); });
  listen('.info/serverTimeOffset', v => { offset = number(v) ? v : 0; });
  if (role.house) {
    listen('viviendas/' + role.house, v => { houseData = v; renderHouse(); });
    listen('mensajes/' + role.house, v => { myMessages = v; renderMyMessages(); }, () => { text('myMessagesEmpty', 'No se pudieron leer tus mensajes.'); });
    return;
  }
  listen('dispositivo', v => { device = v; renderAll(); });
  listen('sensores', v => { sensorData = v; renderAll(); });
  listen('bombas', v => { pumpData = v; renderAll(); });
  listen(firebase.query(firebase.ref(firebase.db, 'eventos'), firebase.limitToLast(200)), v => { eventsData = v; eventsStatus = ''; if (currentPage === 'events') renderEvents(); },
    e => { eventsStatus = e.code === 'PERMISSION_DENIED' ? 'Sin permiso para leer los eventos: publica las reglas nuevas de Firebase.' : 'No se pudieron leer los eventos.'; if (currentPage === 'events') renderEvents(); });
  if (role.admin) listen('calibracion/resultado', v => { calResult = v; checkCalibration(); }, () => {});
  listen('mensajes', v => { messages = v || {}; onMessages(); }, () => { messages = {}; text('inboxEmpty', 'Sin permiso para leer los mensajes (reglas de Firebase).'); });
}
async function login(event) {
  event.preventDefault(); if (!firebase) return;
  $('loginButton').disabled = true; loginMessage('Entrando…');
  try { await firebase.signInWithEmailAndPassword(firebase.auth, $('email').value.trim(), $('password').value); }
  catch (e) {
    const m = { 'auth/network-request-failed': 'Sin conexión con Firebase.', 'auth/too-many-requests': 'Demasiados intentos. Espera un momento.', 'auth/user-disabled': 'La cuenta está deshabilitada.', 'auth/invalid-credential': 'Correo o contraseña incorrectos.' };
    loginMessage(m[e.code] || 'No se pudo entrar (' + (e.code || 'error') + ').', true);
  } finally { $('password').value = ''; $('loginButton').disabled = false; }
}

// 13. Demostración: valores ficticios; nunca escribe en Firebase -----------------
let demoLevel = 73, demoSeconds = 0;
// La demostración simula bombas, modos y prioridad (no toca Firebase).
let demoHouses = [42, 86], demoModes = { 1: 'automatico', 2: 'automatico' }, demoManualOn = { 1: false, 2: false }, demoPriority = 0;
function demoData() {
  const t = Date.now();
  const mk = (nivel, vacio, lleno) => {
    const d = +(vacio - (vacio - lleno) * nivel / 100).toFixed(1);
    return { nivel, distanciaCm: d, ecoCm: d, ecosBuenos: 7, estadoUltrasonico: 'valido', vacioCm: vacio, llenoCm: lleno, ultimaActualizacion: t };
  };
  sensorData = { principal: mk(demoLevel, 16, 5), casa1: mk(Math.round(demoHouses[0]), 13, 5), casa2: mk(Math.round(demoHouses[1]), 13, 5), ultimaActualizacion: t };
  const agua = demoLevel >= 20;
  const state = {};
  const order = demoPriority === 2 ? [2, 1] : [1, 2];
  for (const n of order) {
    const lv = demoHouses[n - 1], auto = demoModes[n] === 'automatico';
    const prevOn = pumpData?.['bomba' + n]?.encendida === true;
    let quiere = auto ? (lv < 85 || (prevOn && lv < 90)) : demoManualOn[n];
    if (!auto && demoManualOn[n] && lv >= 90) { demoManualOn[n] = false; quiere = false; }
    let on = agua && quiere && lv < 90;
    let motivo = !agua ? 'Poca agua en el tinaco principal' : on ? (auto ? 'Llenando (automático)' : 'Llenando (manual)')
      : auto ? 'La vivienda tiene agua suficiente' : 'Modo manual: apagada (presiona Encender)';
    const prio = demoPriority && demoPriority !== n ? demoPriority : 0;
    if (on && auto && prio && state['need' + prio]) { on = false; motivo = `Esperando: la vivienda ${prio} tiene prioridad`; }
    state['need' + n] = agua && quiere && lv < 90;
    state[n] = { encendida: on, modo: auto ? 'automatico' : (on ? 'manual' : 'apagada'), motivo };
  }
  pumpData = { bomba1: state[1], bomba2: state[2], arranque: 20, paro: 15, tiempoMax: 60, llenoVivienda: 90, rearmeVivienda: 85, limiteVivienda: 90,
    aguaSuficiente: agua, cruzadas: false, desborde: false, casaDesborde: 0, prioridad: demoPriority, ultimaActualizacion: t };
  device = { wifi: 'Red de ejemplo', ip: '192.168.0.50', version: '6.3', reinicio: 'encendido', senal: -58 + Math.round(Math.sin(demoSeconds / 12) * 5), tiempoActivo: 3600 + demoSeconds, ultimaActualizacion: t };
}
function demoPumpOrder(targets, code) {
  for (const n of targets) {
    if (code === 1) { demoModes[n] = 'manual'; demoManualOn[n] = true; }
    if (code === 2) { demoModes[n] = 'manual'; demoManualOn[n] = false; }
    if (code === 3) { demoModes[n] = 'automatico'; demoManualOn[n] = false; }
    if (code === 4) { demoModes[n] = 'manual'; demoManualOn[n] = false; }
  }
  pumpMessage = ['', 'Demostración: bomba encendida.', 'Demostración: bomba apagada.', 'Demostración: modo automático.', 'Demostración: modo manual.'][code];
  demoData(); renderAll();
}
// Cada 5 s: las viviendas con bomba encendida suben y todas gastan un poco.
function demoStep() {
  for (const n of [1, 2]) {
    const on = pumpData?.['bomba' + n]?.encendida;
    demoHouses[n - 1] = Math.max(3, Math.min(92, demoHouses[n - 1] + (on ? 7 : -1.2)));
    if (on) demoLevel = Math.max(10, demoLevel - 1.5);
  }
  $('demoLevel').value = Math.round(demoLevel); text('demoLevelValue', Math.round(demoLevel) + '%');
}
function demoMessages() {
  const t = Date.now(), m = 60000;
  return {
    casa1: { a1: { tipo: 'agua', texto: 'Hola, ya casi no tengo agua para lavar, ¿me pueden mandar?', t: t - 14 * m, leido: false } },
    casa2: { b1: { tipo: 'bomba', texto: 'La bomba hace ruido pero no sube el agua.', t: t - 95 * m, leido: true, respuesta: 'Gracias, ya la revisamos: tenía aire. Ya funciona.', respondido: t - 80 * m } }
  };
}
function demoDay(key) {
  const today = dayKey(new Date());
  const end = key === today ? (() => { const [h, m] = fmtHora.format(new Date()).split(':').map(Number); return h * 60 + m; })() : 1440;
  let seed = [...key].reduce((a, c) => a + c.charCodeAt(0), 0);
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const out = {}; let p = 85, c1 = 60, c2 = 75, b1 = 0, b2 = 0;
  for (let min = 0; min < end; min += 10) {
    const hour = min / 60;
    const use = hour > 6 && hour < 23 ? 1.6 : 0.3;
    c1 -= use * (0.8 + rnd()); c2 -= use * (0.6 + rnd());
    if (c1 < 50 && p >= 20) b1 = 1; if (c1 >= 80) b1 = 0;
    if (c2 < 50 && p >= 20) b2 = 1; if (c2 >= 80) b2 = 0;
    if (b1) { c1 += 9; p -= 2.5; } if (b2) { c2 += 9; p -= 2.5; }
    if ((hour > 5 && hour < 6.5) || (hour > 16 && hour < 17.5)) p += 5;   // Lluvia
    p = clamp(p); c1 = clamp(c1); c2 = clamp(c2);
    const k = String(Math.floor(min / 60)).padStart(2, '0') + String(min % 60).padStart(2, '0');
    out[k] = { p: +p.toFixed(1), c1: +c1.toFixed(1), c2: +c2.toFixed(1), b1, b2, s: -60 };
  }
  return out;
}
function demoEvents() {
  const t = Date.now(), m = 60000;
  const list = [
    [-2, 'bomba', 'Bomba 1 encendida (automático) · vivienda en 48%'],
    [-9, 'bomba', 'Bomba 2 apagada tras 52 s · La vivienda tiene agua suficiente · vivienda en 81%'],
    [-10, 'bomba', 'Bomba 2 encendida (automático) · vivienda en 49%'],
    [-38, 'calibracion', 'Vivienda 1 calibrado desde la página: vacío 13.0 cm, lleno 5.0 cm'],
    [-65, 'proteccion', 'Bomba 1 bloqueada: en 30 s la vivienda no subió 2%'],
    [-66, 'orden', 'Bomba 1: Encendida desde la página (llenado manual hasta 90%)'],
    [-120, 'sistema', 'WiFi conectado a Red de ejemplo (-58 dBm)'],
    [-121, 'sistema', 'ESP32 encendido (firmware 6.0) · motivo: se conectó la energía'],
    [-1500, 'sistema', 'ESP32 encendido (firmware 6.0) · motivo: falta de energía (bajó el voltaje)']
  ];
  return Object.fromEntries(list.map(([dm, tipo, texto], i) => ['e' + i, { fecha: t + dm * m, tipo, texto }]));
}
function demoTick(advance) { if (advance) { demoSeconds += 5; demoStep(); } demoData(); renderAll(); }
function startDemo() {
  stopSession(); demo = true; connected = true; demoLevel = 73; demoSeconds = 0;
  demoHouses = [42, 86]; demoModes = { 1: 'automatico', 2: 'automatico' }; demoManualOn = { 1: false, 2: false }; demoPriority = 0;
  messages = demoMessages(); seenMsgIds = null;
  $('demoLevel').value = 73; text('demoLevelValue', '73%');
  eventsData = demoEvents(); eventsStatus = '';
  demoData();
  openShell({ name: 'Demostración', admin: false, pages: ['overview', 'sensors', 'history', 'consumo', 'events', 'settings'] });
  demoTimer = setInterval(() => demoTick(true), 5000);
  onMessages();
}


// Números que suben o bajan contando (ej. 42% -> 58%).
function countTo(el, value) {
  if (!el) return;
  if (value === null) { el.textContent = '—'; el.dataset.v = ''; return; }
  const from = el.dataset.v === undefined || el.dataset.v === '' ? value : Number(el.dataset.v);
  el.dataset.v = value;
  if (from === value || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = value + '%'; return; }
  const start = performance.now(), dur = 900;
  const step = t => {
    if (el.dataset.v !== String(value)) return;   // Llegó otro valor: ese manda
    const k = Math.min(1, (t - start) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(from + (value - from) * e) + '%';
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// Burbujas que suben por el fondo de toda la página.
function buildBubbles() {
  const box = $('bubblesBg'); if (!box || box.childElementCount) return;
  const n = innerWidth < 760 ? 10 : 18;
  for (let i = 0; i < n; i++) {
    const b = document.createElement('span');
    const s = 6 + Math.random() * 16;
    b.style.cssText = `--x:${Math.random() * 100}%;--s:${s.toFixed(1)}px;--d:${(12 + Math.random() * 14).toFixed(1)}s;--delay:${(-Math.random() * 26).toFixed(1)}s;--drift:${(Math.random() * 60 - 30).toFixed(0)}px`;
    box.append(b);
  }
}
// Efecto gota (onda) al tocar botones.
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.btn, .chip, .nav-link, .icon-btn, .segmented button');
  if (!b || b.disabled || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
  const s = document.createElement('span'); s.className = 'ripple';
  s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  b.append(s); s.addEventListener('animationend', () => s.remove());
});

// 14. Eventos de la interfaz ---------------------------------------------------
$('themePublic').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'claro' : 'oscuro'));
$('themeButton').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'claro' : 'oscuro'));
$$('[data-theme-choice]').forEach(b => b.addEventListener('click', () => applyTheme(b.dataset.themeChoice)));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme());
let resizeTimer = null;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { moveNavInk(); if (currentPage === 'history') renderHistory(); if (currentPage === 'consumo') renderUsage(); }, 150); });
$('loginForm').addEventListener('submit', login);
$('demoButton').addEventListener('click', startDemo);
$('showPassword').addEventListener('click', () => {
  const visible = $('password').type === 'password';
  $('password').type = visible ? 'text' : 'password';
  text('showPassword', visible ? 'Ocultar' : 'Ver'); $('showPassword').setAttribute('aria-pressed', String(visible));
});
$('logout').addEventListener('click', async () => {
  if (demo) { stopSession(); return; }
  try { await firebase.signOut(firebase.auth); } catch { errorBanner('No se pudo cerrar sesión.'); }
});
$('export').addEventListener('click', exportHistory);
$('dayPrev').addEventListener('click', () => loadDay(shiftDay(selectedDay, -1)));
$('dayNext').addEventListener('click', () => loadDay(shiftDay(selectedDay, 1)));
$('dayToday').addEventListener('click', () => loadDay(dayKey(new Date())));
$('dayInput').addEventListener('change', e => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) loadDay(e.target.value); });
$$('#eventFilters [data-filter]').forEach(b => b.addEventListener('click', () => {
  eventFilter = b.dataset.filter;
  $$('#eventFilters [data-filter]').forEach(x => x.classList.toggle('active', x === b));
  renderEvents();
}));
$('notifEnable').addEventListener('click', toggleNotifications);
$('swapButton').addEventListener('click', () => sendCalibration(0, 6));
$$('[data-priority]').forEach(b => b.addEventListener('click', () => sendCalibration(0, 7, Number(b.dataset.priority))));
$$('[data-mode]').forEach(b => b.addEventListener('click', () => {
  const [n, m] = b.dataset.mode.split(':');
  const sw = b.closest('.mode-switch');
  if (sw.dataset.active === m) return;
  sw.dataset.active = m;   // Se mueve de inmediato; el ESP32 confirma después
  sendPump([Number(n)], m === 'auto' ? 3 : 4);
}));
$$('[data-pumps-auto]').forEach(b => b.addEventListener('click', () => sendPump([1, 2], 3)));
$('inbox').addEventListener('click', inboxClick);
$('inbox').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-reply-input]')) document.querySelector(`[data-reply="${e.target.dataset.replyInput}"]`)?.click(); });
$$('[data-msg-type]').forEach(b => b.addEventListener('click', () => { msgType = msgType === b.dataset.msgType ? null : b.dataset.msgType; msgStatusText = ''; renderCompose(); }));
$('msgSend').addEventListener('click', sendMessage);
$('notifTest').addEventListener('click', () => notify('AquaSolidaria', 'Así se verán los avisos del sistema.', 'aqua-prueba'));
$('demoLevel').addEventListener('input', e => { if (!demo) return; demoLevel = Number(e.target.value); text('demoLevelValue', demoLevel + '%'); demoTick(false); });
$$('[data-pump-on]').forEach(b => b.addEventListener('click', () => sendPump([Number(b.dataset.pumpOn)], 1)));
$$('[data-pump-off]').forEach(b => b.addEventListener('click', () => sendPump([Number(b.dataset.pumpOff)], 2)));
$$('[data-pumps-off]').forEach(b => b.addEventListener('click', () => sendPump([1, 2], 2)));
setInterval(() => {
  if (!role) return;
  renderAll();
  // A medianoche, el historial de "hoy" pasa al día nuevo si lo estabas viendo.
  if (currentPage === 'history' && dayLoadedFor && dayLoadedFor < dayKey(new Date()) && selectedDay === shiftDay(dayKey(new Date()), -1) && demo) loadDay(dayKey(new Date()));
}, 1000);
applyTheme();
buildBubbles();
buildLoginArt();
initFirebase();
