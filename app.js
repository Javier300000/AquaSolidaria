/** AQUASOLIDARIA · LÓGICA DE LA INTERFAZ · Edición Marea 5.0
 * 01. Utilidades, roles e iconos      02. Navegación
 * 03. Dispositivo y conexión          04. Tinacos y sensores
 * 05. Bombas                          06. Alertas
 * 07. Historial                       08. Portal de vivienda
 * 09. Configuración                   10. Firebase y sesiones
 * 11. Demostración                    12. Eventos y temporizador
 * La página solo PIDE encender o apagar bombas (/controlBombas); el ESP32
 * decide con sus protecciones y confirma el estado real en /bombas.
 * Las reglas de Firebase son la seguridad real; ocultar botones no concede permisos.
 */

// 01. Utilidades y estado.
const $ = id => document.getElementById(id);
const $$ = selector => document.querySelectorAll(selector);
const text = (id, value) => { const el = $(id); if (el) el.textContent = value; };
const setAll = (selector, value) => $$(selector).forEach(el => { el.textContent = value; });
const show = (id, visible) => { $(id)?.toggleAttribute('hidden', !visible); };
const number = v => typeof v === 'number' && Number.isFinite(v);
const display = v => v == null || v === '' ? '—' : String(v);
const pct = v => number(v) ? `${Math.round(v)}%` : '—';
const cm = v => number(v) ? `${v.toFixed(1)} cm` : 'Sin lectura válida';
const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const roles = {
  '3EzO6T9OXhP1vRfdhvpr7EgKCtC3': { name: 'Administrador', pages: ['overview','monitor','distribution','history','alerts','settings'] },
  'E5MLK89eI8XmitvAkcHzAj4mOg42': { name: 'Operador', pages: ['overview','monitor','distribution','history','alerts'] },
  'vD4sEWQ9ASOAltrggXYku0bAhBz1': { name: 'Vivienda 1', house: 'casa1', pages: ['housing'] },
  'avzzZFclg8h7XGHzvvahg6Fb5WZ2': { name: 'Vivienda 2', house: 'casa2', pages: ['housing'] }
};
// La cuenta del ESP32 no entra al portal: solo la usa el firmware.

// Iconos SVG originales (constantes locales, no datos de Firebase).
const icons = {
  drop: '<path d="M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13Z"/><path d="M8 15c1-2 3 2 5 0s3-2 4-1"/>',
  waves: '<path d="M2 6c3 0 3-3 6-3s3 3 6 3 3-3 6-3h2M2 12c3 0 3-3 6-3s3 3 6 3 3-3 6-3h2M2 18c3 0 3-3 6-3s3 3 6 3 3-3 6-3h2"/>',
  overview: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M17.5 12c-1.4 2-3.5 4-3.5 6a3.5 3.5 0 0 0 7 0c0-2-2.1-4-3.5-6Z"/>',
  radar: '<path d="M4 8a11 11 0 0 1 16 0M7 11a7 7 0 0 1 10 0M10 14a3 3 0 0 1 4 0"/><rect x="5" y="16" width="14" height="5" rx="2"/><path d="M8 19h8"/>',
  flow: '<path d="M12 3v6H5v10m7-10h7v10M2 16l3 3 3-3m8 0 3 3 3-3"/><circle cx="12" cy="3" r="1"/>',
  history: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 7h8M8 12h2m-2 5h2m3-5h3m-3 5h3"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 6-3 7-3 9h18c0-2-3-3-3-9M10 21h4"/>',
  settings: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="var(--panel)"/><circle cx="15" cy="12" r="2" fill="var(--panel)"/><circle cx="8" cy="18" r="2" fill="var(--panel)"/>',
  home: '<path d="M3 11 12 3l9 8M5 10v11h14V10"/><path d="M12 12c-2 3-3 4-3 5a3 3 0 0 0 6 0c0-1-1-2-3-5Z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  theme: '<path d="M12 3a9 9 0 1 0 9 9A7 7 0 0 1 12 3Z"/><path d="M18 3v4m-2-2h4"/>',
  logout: '<path d="M10 4H4v16h6m4-13 5 5-5 5M9 12h10"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  chip: '<rect x="5" y="5" width="14" height="14" rx="3"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
  wifi: '<path d="M2 8a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0m-11 4a5 5 0 0 1 8 0"/><circle cx="12" cy="20" r="1" fill="currentColor"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  pump: '<circle cx="12" cy="12" r="9"/><path d="M12 12c-7 0-5-8 0-5 2 1 0 5 0 5Zm0 0c4-6 10-1 5 2-2 1-5-2-5-2Zm0 0c4 6-3 10-5 5-1-2 5-5 5-5Z"/>',
  shield: '<path d="M12 3 4 6v6c0 4 4 7 8 9 4-2 8-5 8-9V6Z"/><path d="m8 12 3 3 5-6"/>',
  alert: '<path d="M12 3 2 20h20Z"/><path d="M12 10v4m0 3v.5"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-9v.5"/>'
};
function iconSVG(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[name] || icons.drop}</svg>`;
}
$$('[data-icon]').forEach(el => { el.innerHTML = iconSVG(el.dataset.icon); });

const pages = {
  overview: ['overview','Inicio'], monitor: ['radar','Tinacos y sensores'], distribution: ['flow','Distribución'],
  history: ['history','Historial'], alerts: ['bell','Alertas'], settings: ['settings','Configuración'], housing: ['home','Mi vivienda']
};
const TANKS = [
  { key: 'principal', name: 'Tinaco principal', short: 'Principal', pins: 'TRIG 5 · ECHO 18', cmd: 'T0' },
  { key: 'casa1', name: 'Vivienda 1', short: 'Vivienda 1', pins: 'TRIG 4 · ECHO 16', cmd: 'T1' },
  { key: 'casa2', name: 'Vivienda 2', short: 'Vivienda 2', pins: 'TRIG 2 · ECHO 17', cmd: 'T2' }
];
const SENSOR_STATES = {
  valido: ['ok', 'Lectura válida'],
  sin_eco: ['bad', 'Sin eco: revisa cables'],
  inestable: ['warn', 'Lectura inestable'],
  zona_ciega: ['warn', 'Demasiado cerca del agua'],
  fuera_rango: ['warn', 'Fuera de rango'],
  pendiente: ['neutral', 'Esperando lectura']
};
const FRESH_MS = 20000;   // El ESP32 envía cada 5 s; damos margen de 20 s.

let firebase = null, role = null, demo = false, connected = false, offset = 0;
let device = null, sensorData = null, pumpData = null, houseData = null;
let history = [], lastSample = null, unsubscribers = [], generation = 0, demoTimer = null;

// 02. Navegación: un solo HTML con todas las pantallas; se muestra una a la vez.
function closeMenu() {
  $('topNavigation').classList.remove('open'); show('overlay', false);
  $('menuToggle').setAttribute('aria-expanded', 'false');
}
function go(page) {
  if (!role?.pages.includes(page)) return;
  $$('.page').forEach(el => { el.hidden = el.id !== page; });
  $$('.nav-link').forEach(el => {
    const active = el.dataset.page === page;
    el.classList.toggle('active', active);
    if (active) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
  text('crumb', pages[page][1]); closeMenu(); window.scrollTo(0, 0);
}
function openShell(selectedRole) {
  role = selectedRole;
  text('roleLabel', role.name);
  $('navigation').replaceChildren();
  for (const id of role.pages) {
    const btn = document.createElement('button'); btn.className = 'nav-link'; btn.dataset.page = id;
    const symbol = document.createElement('span'); symbol.className = 'nav-icon'; symbol.innerHTML = iconSVG(pages[id][0]); symbol.setAttribute('aria-hidden', 'true');
    btn.append(symbol, document.createTextNode(pages[id][1])); btn.addEventListener('click', () => go(id));
    $('navigation').append(btn);
  }
  show('welcome', false); show('shell', true); show('demoBanner', demo);
  text('dateLabel', new Intl.DateTimeFormat('es-MX', { dateStyle: 'long' }).format(new Date()));
  if (role.house) text('houseTitle', role.name);
  go(role.pages[0]);
  renderAll();
}
function loginMessage(message, failed = false) { text('loginMessage', message); $('loginMessage').classList.toggle('fail', failed); }
function errorBanner(message) { text('errorBanner', message); show('errorBanner', Boolean(message)); }

// 03. Dispositivo: "Conectado" guardado no prueba que siga en línea;
// se combina la conexión del navegador con la fecha del último envío.
function isRecent(stamp) { return number(stamp) && Math.abs(Date.now() + offset - stamp) <= FRESH_MS; }
function freshness() {
  if (!device || !number(device.ultimaActualizacion)) return 'unknown';
  if (!connected && !demo) return 'offline';
  return isRecent(device.ultimaActualizacion) ? 'online' : 'offline';
}
function duration(seconds) {
  if (!number(seconds) || seconds < 0) return '—';
  const s = Math.floor(seconds), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  return `${d ? d + ' d ' : ''}${h ? h + ' h ' : ''}${m ? m + ' min ' : ''}${d ? '' : s % 60 + ' s'}`.trim();
}
const RESET_TEXT = {
  encendido: 'Al conectarse la energía', software: 'Reinicio por programa', error: 'Error del programa (se reinició solo)',
  vigilante: 'El programa se trabó (vigilante)', baja_energia: 'Falta de energía (el voltaje se cayó)', boton: 'Botón EN / carga del programa',
  despertar: 'Despertó de suspensión', desconocido: 'Desconocido'
};
function renderDevice() {
  const state = freshness();
  const label = state === 'online' ? 'En línea' : state === 'offline' ? 'Sin conexión reciente' : 'Sin lectura';
  text('connection', demo ? 'Demostración' : role?.house ? (connected ? 'Portal conectado' : 'Portal sin conexión') : label);
  $('connection').className = 'pill ' + (demo ? 'neutral' : role?.house ? (connected ? 'online' : 'offline') : state === 'unknown' ? 'neutral' : state);
  const strip = document.querySelector('.system-strip');
  strip.dataset.state = demo ? 'unknown' : state;
  text('systemHeadline', demo ? 'Laboratorio visual · datos ficticios' : state === 'online' ? 'Tu ESP32 está en línea' : state === 'offline' ? 'El ESP32 no tiene lecturas recientes' : 'Esperando telemetría');
  text('systemDetail', demo ? 'Explora el agua animada sin accionar equipos.' : state === 'online' ? 'Recibiendo niveles y estado de bombas desde Firebase.' : 'Revisa la alimentación del ESP32, el hotspot y los datos móviles.');
  const signal = number(device?.senal) ? device.senal : null;
  text('signalBig', signal === null ? '—' : `${signal} dBm`);
  const bars = signal === null || state !== 'online' ? 0 : signal >= -50 ? 5 : signal >= -60 ? 4 : signal >= -70 ? 3 : signal >= -80 ? 2 : 1;
  $$('#signalBars i').forEach((el, i) => el.classList.toggle('on', i < bars));
  text('deviceState', demo ? 'Simulado' : label);
  text('lastUpdate', number(device?.ultimaActualizacion) ? 'Última lectura: ' + new Date(device.ultimaActualizacion).toLocaleTimeString('es-MX') : 'Sin datos');
  text('rssi', number(device?.senal) ? `${device.senal} dBm` : '—');
  text('uptime', duration(device?.tiempoActivo));
  text('wifiName', display(device?.wifi)); text('ipAddress', display(device?.ip));
  text('firmwareVersion', display(device?.version));
  text('resetReason', device?.reinicio ? (RESET_TEXT[device.reinicio] || device.reinicio) : '—');
  text('alertText', state === 'online' ? 'Se reciben actualizaciones recientes del ESP32.' : state === 'offline' ? 'No hay datos recientes. Revisa la alimentación del ESP32, que el hotspot esté encendido en 2.4 GHz y que el teléfono tenga datos móviles.' : 'Aún no hay lecturas del dispositivo.');
}

// 04. Tinacos y sensores.
function sensorsFresh() { return Boolean(sensorData) && (demo || (connected && isRecent(sensorData.ultimaActualizacion))); }
function tankData(key) { return sensorsFresh() ? (sensorData?.[key] || {}) : {}; }
function tank(waterId, levelId, value) {
  const valid = number(value) && value >= 0 && value <= 100;
  $(waterId).classList.toggle('measured', valid && value > 0);
  $(waterId).style.height = valid ? `${value}%` : '0%';
  text(levelId, valid ? pct(value) : '—');
}
function stateInfo(estado) { return SENSOR_STATES[estado] || ['neutral', estado ? String(estado) : 'Sin datos']; }
function renderSensors() {
  if (!role || role.house) return;
  const fresh = sensorsFresh();
  const [p, a, b] = TANKS.map(t => tankData(t.key));
  tank('mainWater', 'mainLevel', p.nivel); tank('water1', 'level1', a.nivel); tank('water2', 'level2', b.nivel);
  const note = x => number(x.distanciaCm) ? cm(x.distanciaCm) : fresh ? stateInfo(x.estadoUltrasonico)[1] : 'Sin lectura reciente';
  text('mainLevelNote', note(p)); text('note1', note(a)); text('note2', note(b));
  text('networkMode', demo ? 'Simulación' : fresh ? 'Control automático' : 'Sin lectura reciente');

  text('mainMetric', number(p.nivel) ? pct(p.nivel) : '—');
  text('mainMetricNote', number(p.volumen) ? `${p.volumen.toFixed(2)} L almacenados` : number(p.distanciaCm) ? `Agua a ${p.distanciaCm.toFixed(1)} cm del sensor` : fresh ? stateInfo(p.estadoUltrasonico)[1] : 'Sin lectura reciente');

  for (const n of [1, 2]) {
    const lv = TANKS[n] && tankData(TANKS[n].key).nivel;
    setAll(`[data-house-level="${n}"]`, number(lv) ? pct(lv) : '—');
    $$(`[data-house-bar="${n}"]`).forEach(el => { el.style.width = number(lv) ? `${Math.max(0, Math.min(100, lv))}%` : '0%'; });
  }

  // Tarjetas de diagnóstico.
  const cards = $('sensorCards'); if (!cards) return;
  cards.innerHTML = TANKS.map(t => {
    const x = tankData(t.key);
    const [tone, label] = fresh ? stateInfo(x.estadoUltrasonico) : ['neutral', 'Sin lectura reciente'];
    const ecos = number(x.ecosBuenos) ? x.ecosBuenos : null;
    const level = number(x.nivel) ? Math.max(0, Math.min(100, x.nivel)) : null;
    return `<article class="panel sensor-card">
      <div class="sensor-head"><span class="item-icon">${iconSVG(t.key === 'principal' ? 'drop' : 'home')}</span><div><h2>${escapeHTML(t.name)}</h2><small>${escapeHTML(t.pins)}</small></div><span class="status-chip ${tone}">${escapeHTML(label)}</span></div>
      <div class="sensor-level"><strong>${level === null ? '—' : Math.round(level) + '%'}</strong><div class="bar"><i style="width:${level === null ? 0 : level}%"></i></div></div>
      <dl class="sensor-facts">
        <div><dt>Distancia al agua</dt><dd>${number(x.distanciaCm) ? x.distanciaCm.toFixed(1) + ' cm' : '—'}</dd></div>
        <div><dt>Eco crudo</dt><dd>${number(x.ecoCm) ? x.ecoCm.toFixed(1) + ' cm' : '—'}</dd></div>
        <div><dt>Ecos buenos</dt><dd>${ecos === null ? '—' : ecos + ' de 7'}</dd></div>
        <div><dt>Calibración</dt><dd>${number(x.vacioCm) && number(x.llenoCm) ? `${x.vacioCm} cm = 0% · ${x.llenoCm} cm = 100%` : '—'}</dd></div>
        <div><dt>Agua almacenada</dt><dd>${number(x.volumen) ? x.volumen.toFixed(2) + ' L' : 'Sin capacidad'}</dd></div>
      </dl>
      ${ecos !== null ? `<div class="echo-meter" aria-label="${ecos} de 7 ecos">${Array.from({ length: 7 }, (_, i) => `<i class="${i < ecos ? 'on' : ''}"></i>`).join('')}</div>` : ''}
    </article>`;
  }).join('');
}

// 05. Bombas: la página envía una orden numérica y espera la confirmación real.
// Orden = (hora del servidor en ms) * 10 + acción (1 = encender, 2 = apagar).
let pumpSending = false, pumpMessage = '', pumpPending = null;
const canPump = () => !demo && firebase && ['Administrador', 'Operador'].includes(role?.name);
function pumpsFresh() { return Boolean(pumpData) && (demo || (connected && freshness() === 'online' && isRecent(pumpData.ultimaActualizacion))); }
function pumpLabel(p, fresh) {
  if (!fresh) return 'Sin confirmación';
  if (p.encendida === true) return p.modo === 'manual' ? 'Encendida (manual)' : 'Encendida (automático)';
  if (p.bloqueoTiempo || p.bloqueoAvance) return 'Bloqueada';
  return p.modo === 'apagada' ? 'Apagada' : 'En automático';
}
function renderPumps() {
  if (!role || role.house) return;
  const d = pumpData, fresh = pumpsFresh();
  const enabled = fresh && !pumpSending && canPump();
  if (pumpPending) {
    const done = pumpPending.targets.every(n => d?.['bomba' + n]?.ultimaOrden === pumpPending.id);
    if (done) {
      const avisos = pumpPending.targets.map(n => d['bomba' + n]?.aviso).filter(Boolean);
      pumpMessage = avisos.length ? avisos.join(' · ') : 'Orden recibida por el ESP32.';
      pumpPending = null;
    } else if (Date.now() - pumpPending.start > 15000) { pumpMessage = 'El ESP32 no confirmó la orden. Revisa que esté en línea.'; pumpPending = null; }
  }
  const limite = number(d?.limiteVivienda) ? d.limiteVivienda : 90;
  let running = 0;
  for (const n of [1, 2]) {
    const p = fresh ? (d?.['bomba' + n] || {}) : {};
    const on = p.encendida === true; if (on) running++;
    const nivelCasa = tankData(TANKS[n].key).nivel;
    const enLimite = number(nivelCasa) && nivelCasa >= limite;
    const label = pumpLabel(p, fresh);
    $$(`[data-pump-state="${n}"]`).forEach(el => { el.textContent = label; el.classList.toggle('off', !on); });
    setAll(`[data-pump-reason="${n}"]`, fresh ? display(p.motivo) + (p.aviso ? ' · ' + p.aviso : '') : 'El estado aparece cuando el ESP32 lo confirma.');
    $$(`[data-pump-dot="${n}"]`).forEach(el => { el.dataset.state = !fresh ? 'unknown' : on ? 'on' : (p.bloqueoTiempo || p.bloqueoAvance) ? 'bad' : p.modo === 'apagada' ? 'off' : 'auto'; });
    $$(`[data-pump-on="${n}"]`).forEach(btn => {
      btn.disabled = !enabled || enLimite || (on && p.modo === 'manual');
      btn.title = enLimite ? `La vivienda está en ${Math.round(nivelCasa)}%: no se puede encender en ${limite}% o más.` : `Llenar ahora (manual) hasta ${limite}%`;
    });
    $$(`[data-pump-off="${n}"]`).forEach(btn => { btn.disabled = !enabled || (p.modo === 'apagada' && !on); });
    $('pumpMark' + n).classList.toggle('running', on);
    $('flow' + n).classList.toggle('active', on);
  }
  $$('[data-pumps-off]').forEach(btn => { btn.disabled = !enabled; });
  text('pumpsMetric', fresh ? (running ? `${running} encendida${running > 1 ? 's' : ''}` : 'Apagadas') : '—');
  text('pumpsMetricNote', fresh ? (d.aguaSuficiente ? 'Hay agua para repartir' : 'Esperando agua en el principal') : 'Sin confirmación');
  setAll('[data-pump-message]', demo ? 'En la demostración los botones no envían órdenes.' : !fresh && !pumpMessage ? 'Las bombas se controlan cuando el ESP32 está en línea.' : pumpMessage);

  if (fresh && number(d.arranque)) {
    const viv = number(d.rearmeVivienda) && number(d.llenoVivienda) ? `Automático: cada bomba llena su vivienda cuando baja de ${d.rearmeVivienda}% y se apaga al llegar a ${d.llenoVivienda}%. ` : '';
    text('pumpRules', `${viv}«Encender» llena de inmediato hasta ${limite}% y no funciona si la vivienda ya está en ${limite}% o más. «Apagar» la deja apagada hasta que presiones «Encender». Solo bombean si el tinaco principal tiene al menos ${d.arranque}%.`);
    const items = [
      `Vivienda en ${limite}% o más: la bomba nunca enciende, ni con el botón.`,
      `Tinaco principal: solo bombea con ${d.arranque}% o más y se detiene abajo de ${d.paro}% (no trabaja en seco).`,
      'Si un sensor deja de dar lectura válida por 3 s, su bomba se apaga.',
      number(d.tiempoMax) && d.tiempoMax > 0 ? `Tiempo máximo encendida: ${d.tiempoMax} s seguidos.` : 'Sin límite de tiempo encendida.',
      'Sin avance: si en 30 s el nivel de la vivienda no sube 2%, la bomba se apaga y se bloquea.',
      'Pausa de 5 s antes de volver a arrancar; al encender el ESP32, las bombas arrancan apagadas.'
    ];
    $('safetyList').innerHTML = items.map(i => `<li>${escapeHTML(i)}</li>`).join('');
  }
}
async function sendPump(targets, code) {
  if (!canPump() || pumpSending) return;
  if (freshness() !== 'online') { pumpMessage = 'El ESP32 no está en línea; la orden no se envió.'; renderPumps(); return; }
  const token = generation;
  const id = Math.floor(Date.now() + offset) * 10 + code;
  const updates = {}; for (const n of targets) updates['bomba' + n] = id;
  pumpSending = true; pumpMessage = 'Orden enviada. Esperando confirmación del ESP32…'; pumpPending = { id, targets, start: Date.now() }; renderPumps();
  try { await firebase.update(firebase.ref(firebase.db, 'controlBombas'), updates); }
  catch (error) { if (token === generation) { pumpPending = null; pumpMessage = 'No se pudo enviar la orden: ' + (error.code || 'revisa las reglas de Firebase'); } }
  finally { if (token === generation) { pumpSending = false; renderPumps(); } }
}

// 06. Alertas: calculadas con los datos más recientes; no se guardan.
function computeAlerts() {
  const list = [];
  const add = (tone, title, detail) => list.push({ tone, title, detail });
  const state = demo ? 'online' : freshness();
  if (state !== 'online') add('bad', 'El ESP32 no está enviando datos', 'Revisa la alimentación del ESP32, el hotspot en 2.4 GHz y los datos móviles del teléfono.');
  if (!demo && device?.reinicio === 'baja_energia') add('bad', 'El ESP32 se reinició por falta de energía', 'Suele pasar cuando arranca una bomba conectada a la misma fuente. Usa una fuente separada para las bombas.');
  if (!demo && ['error', 'vigilante'].includes(device?.reinicio)) add('warn', 'El ESP32 se reinició solo', RESET_TEXT[device.reinicio] + '. Si se repite, revisa el Monitor Serial.');
  if (sensorsFresh()) {
    TANKS.forEach(t => {
      const x = tankData(t.key);
      if (x.estadoUltrasonico && x.estadoUltrasonico !== 'valido') {
        const [tone, label] = stateInfo(x.estadoUltrasonico);
        add(tone === 'bad' ? 'bad' : 'warn', `Sensor de ${t.short.toLowerCase() === 'principal' ? 'tinaco principal' : t.short.toLowerCase()}: ${label.toLowerCase()}`, x.estadoUltrasonico === 'sin_eco' ? `No regresa eco. Revisa ${t.pins}, el divisor del ECHO, 5 V y GND.` : 'Revisa el montaje del sensor y vuelve a calibrar si lo moviste.');
      }
    });
    const p = tankData('principal');
    const paro = number(pumpData?.paro) ? pumpData.paro : 15;
    if (number(p.nivel) && p.nivel < paro) add('warn', 'Poca agua en el tinaco principal', `Está en ${pct(p.nivel)}. Las bombas no trabajan abajo de ${paro}%.`);
  }
  if (pumpsFresh()) {
    for (const n of [1, 2]) {
      const b = pumpData?.['bomba' + n] || {};
      if (b.bloqueoTiempo || b.bloqueoAvance) add('bad', `Bomba ${n} bloqueada`, display(b.motivo) + '. Presiona «Encender» para reintentar después de revisar.');
      else if (b.modo === 'apagada') add('info', `Bomba ${n} apagada con el botón`, 'No arranca sola hasta que presiones «Encender».');
      if (b.aviso) add('info', `Bomba ${n}`, b.aviso);
    }
  }
  if (!list.length) add('ok', 'Todo en orden', 'Sensores con lectura válida y bombas trabajando con sus protecciones.');
  return list;
}
function renderAlerts() {
  if (!role || role.house) return;
  const list = computeAlerts();
  const html = items => items.map(a => `<li class="alert-item ${a.tone}"><span class="alert-icon">${iconSVG(a.tone === 'ok' ? 'check' : a.tone === 'info' ? 'info' : 'alert')}</span><div><b>${escapeHTML(a.title)}</b><small>${escapeHTML(a.detail)}</small></div></li>`).join('');
  $('alertList').innerHTML = html(list);
  const important = list.filter(a => a.tone === 'bad' || a.tone === 'warn');
  $('alertsQuick').innerHTML = html(list.slice(0, 4));
  text('alertsMetric', important.length ? String(important.length) : '0');
  text('alertsMetricNote', important.length ? important[0].title : 'Sin problemas detectados');
}

// 07. Historial: muestras solo en memoria del navegador.
function addSample() {
  if (!number(device?.ultimaActualizacion) || device.ultimaActualizacion === lastSample) return;
  lastSample = device.ultimaActualizacion;
  const lv = TANKS.map(t => tankData(t.key).nivel);
  const pumps = [1, 2].map(n => pumpsFresh() ? pumpData?.['bomba' + n]?.encendida === true : null);
  history.push({ time: device.ultimaActualizacion, signal: device.senal, uptime: device.tiempoActivo, levels: lv, pumps });
  if (history.length > 300) history.shift();
  renderHistory();
}
function renderHistory() {
  const onOff = v => v === true ? 'Encendida' : v === false ? 'Apagada' : '—';
  const rows = $('historyRows'); rows.replaceChildren();
  for (const entry of [...history].reverse().slice(0, 150)) {
    const tr = document.createElement('tr');
    for (const value of [new Date(entry.time).toLocaleString('es-MX'), pct(entry.levels?.[0]), pct(entry.levels?.[1]), pct(entry.levels?.[2]), onOff(entry.pumps?.[0]), onOff(entry.pumps?.[1]), number(entry.signal) ? `${entry.signal} dBm` : '—']) {
      const td = document.createElement('td'); td.textContent = value; tr.append(td);
    }
    rows.append(tr);
  }
  show('historyEmpty', history.length === 0);
  // Señal WiFi (Inicio).
  const recent = history.filter(r => number(r.signal)).slice(-30);
  show('signalChart', recent.length > 0); show('chartEmpty', recent.length === 0);
  const points = recent.map((r, i) => `${10 + 320 * i / Math.max(1, recent.length - 1)},${120 - 110 * Math.max(0, Math.min(1, (r.signal + 100) / 70))}`);
  if (points.length === 1) points.push(points[0].replace(/^10,/, '12,'));
  $('signalLine').setAttribute('points', points.join(' '));
  $('signalArea').setAttribute('d', points.length ? `M${points[0].split(',')[0]},120 L${points.join(' L')} L${points[points.length - 1].split(',')[0]},120 Z` : '');
  // Niveles (Historial).
  const lv = history.slice(-60);
  const anyLevel = lv.some(r => r.levels?.some(number));
  show('levelsChart', anyLevel); show('levelsEmpty', !anyLevel);
  for (let t = 0; t < 3; t++) {
    const pts = [];
    lv.forEach((r, i) => { const v = r.levels?.[t]; if (number(v)) pts.push(`${(640 * i / Math.max(1, lv.length - 1)).toFixed(1)},${(190 - 1.8 * Math.max(0, Math.min(100, v))).toFixed(1)}`); });
    if (pts.length === 1) pts.push(pts[0].replace(/^[\d.]+,/, '6,'));
    $('levelLine' + t).setAttribute('points', pts.join(' '));
  }
}
function exportHistory() {
  const yn = v => v === true ? 'encendida' : v === false ? 'apagada' : '';
  const n = v => number(v) ? v.toFixed(1) : '';
  const rows = ['fecha_iso,principal_pct,vivienda1_pct,vivienda2_pct,bomba1,bomba2,senal_dbm,tiempo_activo_s',
    ...history.map(r => [new Date(r.time).toISOString(), n(r.levels?.[0]), n(r.levels?.[1]), n(r.levels?.[2]), yn(r.pumps?.[0]), yn(r.pumps?.[1]), number(r.signal) ? r.signal : '', number(r.uptime) ? r.uptime : ''].join(','))];
  const url = URL.createObjectURL(new Blob(['﻿' + rows.join('\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = demo ? 'aquasolidaria-demo.csv' : 'aquasolidaria-historial.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// 08. Portal de vivienda: solo /viviendas/casa1 o /viviendas/casa2 según el UID.
function renderHouse() {
  if (!role?.house) return;
  const data = houseData;
  const recent = data && connected && isRecent(data.ultimaActualizacion);
  const x = recent ? data : {};
  tank('houseWater', 'houseLevel', x.nivel);
  text('houseVolume', number(x.volumen) ? `${x.volumen.toFixed(2)} L` : number(x.nivel) ? pct(x.nivel) : '—');
  text('houseVolumeNote', number(x.volumen) ? 'Según la capacidad registrada' : 'Nivel del tinaco');
  text('houseDistance', number(x.distanciaCm) ? `${x.distanciaCm.toFixed(1)} cm` : '—');
  text('houseSensor', recent ? stateInfo(x.estadoUltrasonico)[1] : 'Sin lectura reciente');
  text('houseUpdated', number(data?.ultimaActualizacion) ? new Date(data.ultimaActualizacion).toLocaleTimeString('es-MX') : '—');
  text('houseNotice', !recent ? 'Sin información reciente. El ESP32 puede estar apagado o sin internet.'
    : number(x.nivel) ? (x.nivel < 50 ? 'Tu tinaco está abajo de la mitad: el sistema lo llenará automáticamente si hay agua en el tinaco principal.' : 'Tu tinaco tiene agua suficiente.')
    : 'El sensor de tu tinaco no da lectura válida. Avísale al administrador.');
}

// 09. Configuración (solo lectura).
function renderSettings() {
  if (role?.name !== 'Administrador' && !demo) return;
  const fresh = sensorsFresh();
  $('calibrationRows').innerHTML = TANKS.map(t => {
    const x = fresh ? (sensorData?.[t.key] || {}) : {};
    const v = number(x.vacioCm) ? x.vacioCm + ' cm' : '—', l = number(x.llenoCm) ? x.llenoCm + ' cm' : '—';
    const c = number(x.capacidadLitros) ? x.capacidadLitros + ' L' : 'Sin registrar';
    return `<tr><td>${escapeHTML(t.name)} (${t.cmd})</td><td>${escapeHTML(t.pins)}</td><td>${v}</td><td>${l}</td><td>${c}</td></tr>`;
  }).join('');
  const d = pumpsFresh() ? pumpData : null;
  $('pumpConfig').innerHTML = d ? [
    ['Bomba 1 / Bomba 2', 'GPIO 26 / GPIO 32'],
    ['Automático arranca', `Vivienda abajo de ${d.rearmeVivienda}%`],
    ['Automático se apaga', `Vivienda en ${d.llenoVivienda}%`],
    ['Límite absoluto', `${d.limiteVivienda}% (ni el botón lo pasa)`],
    ['Tinaco principal', `Bombea con ${d.arranque}% o más · se detiene abajo de ${d.paro}%`],
    ['Tiempo máximo', number(d.tiempoMax) && d.tiempoMax > 0 ? `${d.tiempoMax} s seguidos` : 'Sin límite']
  ].map(([k, v]) => `<div><dt>${escapeHTML(k)}</dt><dd>${escapeHTML(v)}</dd></div>`).join('') : '<div><dt>Estado</dt><dd>Esperando al ESP32</dd></div>';
}

function renderAll() {
  renderDevice();
  if (!role) return;
  if (role.house) { renderHouse(); return; }
  renderSensors(); renderPumps(); renderAlerts(); renderSettings();
}

// 10. Firebase: importación dinámica; la demostración sigue disponible si falla internet.
function stopSession() {
  generation++;
  for (const unsubscribe of unsubscribers) unsubscribe();
  unsubscribers = []; clearInterval(demoTimer); demoTimer = null;
  role = null; demo = false; device = null; connected = false; offset = 0;
  sensorData = null; pumpData = null; houseData = null; history = []; lastSample = null;
  pumpSending = false; pumpMessage = ''; pumpPending = null;
  errorBanner(''); renderDevice(); renderHistory();
  closeMenu(); show('demoControls', false); show('shell', false); show('welcome', true);
}
async function initFirebase() {
  try {
    const [config, authSDK, dbSDK] = await Promise.all([
      import('./firebase-config.js'),
      import('https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/12.11.0/firebase-database.js')
    ]);
    firebase = { ...config, ...authSDK, ...dbSDK };
    await firebase.setPersistence(firebase.auth, firebase.browserSessionPersistence);
    firebase.onAuthStateChanged(firebase.auth, user => {
      if (demo && !user) return;   // La demostración nunca inicia listeners.
      stopSession();
      if (!user) { loginMessage('Ingresa tus credenciales.'); return; }
      const selectedRole = roles[user.uid];
      if (!selectedRole) {
        firebase.signOut(firebase.auth).catch(() => {});
        loginMessage('Esta cuenta no tiene acceso al portal.', true); return;
      }
      openShell(selectedRole); startListeners();
    });
    $('loginButton').disabled = false; loginMessage('Ingresa tus credenciales.');
  } catch (error) {
    console.error('No se pudo inicializar Firebase', error);
    loginMessage('No se pudo iniciar Firebase. Comprueba internet y abre la página con un servidor local.', true);
  }
}
function startListeners() {
  const token = generation;
  const listen = (path, fn) => {
    const unsubscribe = firebase.onValue(firebase.ref(firebase.db, path), snapshot => {
      if (token === generation) fn(snapshot.val());
    }, error => {
      if (token === generation) {
        errorBanner('No se pudo leer ' + path + '. Revisa los permisos de Firebase.');
        console.error(error.code);
      }
    });
    unsubscribers.push(unsubscribe);
  };
  listen('.info/connected', value => { connected = value === true; renderAll(); });
  listen('.info/serverTimeOffset', value => { offset = number(value) ? value : 0; renderAll(); });
  if (role.house) { listen('viviendas/' + role.house, value => { houseData = value; renderHouse(); }); return; }
  listen('dispositivo', value => { device = value; renderAll(); addSample(); });
  listen('sensores', value => { sensorData = value; renderAll(); });
  listen('bombas', value => { pumpData = value; renderAll(); });
}
async function login(event) {
  event.preventDefault(); if (!firebase) return;
  $('loginButton').disabled = true; loginMessage('Verificando credenciales…');
  try {
    await firebase.signInWithEmailAndPassword(firebase.auth, $('email').value.trim(), $('password').value);
  } catch (error) {
    const messages = { 'auth/network-request-failed': 'No se pudo conectar a Firebase.', 'auth/too-many-requests': 'Demasiados intentos. Intenta más tarde.', 'auth/user-disabled': 'La cuenta está deshabilitada.', 'auth/invalid-credential': 'Correo o contraseña incorrectos.' };
    loginMessage(messages[error.code] || 'No se pudo iniciar sesión. Código: ' + (error.code || 'desconocido'), true);
  } finally { $('password').value = ''; $('loginButton').disabled = false; }
}

// 11. Demostración: valores ficticios, aislados del modo real. Nunca escribe en Firebase.
let demoLevel = 73, demoPumps = [true, true];
function demoData(seconds) {
  const now = Date.now();
  const houses = [42, 86];
  const mk = (nivel, vacio, lleno) => ({ nivel, distanciaCm: +(vacio - (vacio - lleno) * nivel / 100).toFixed(1), ecoCm: +(vacio - (vacio - lleno) * nivel / 100).toFixed(1), ecosBuenos: 7, estadoUltrasonico: 'valido', vacioCm: vacio, llenoCm: lleno, ultimaActualizacion: now });
  sensorData = { principal: mk(demoLevel, 15, 3), casa1: mk(houses[0], 12, 3), casa2: mk(houses[1], 12, 3), ultimaActualizacion: now };
  const agua = demoLevel >= 20;
  const pump = (i, nivel) => {
    const on = demoPumps[i] && agua && nivel < 80;
    return { encendida: on, modo: demoPumps[i] ? 'automatico' : 'apagada', motivo: !demoPumps[i] ? 'Apagada con el botón' : !agua ? 'Poca agua en el tinaco principal' : on ? 'Llenando (automático)' : 'La vivienda tiene agua suficiente' };
  };
  pumpData = { bomba1: pump(0, houses[0]), bomba2: pump(1, houses[1]), arranque: 20, paro: 15, tiempoMax: 60, llenoVivienda: 80, rearmeVivienda: 50, limiteVivienda: 90, aguaSuficiente: agua, ultimaActualizacion: now };
  device = { nombre: 'ESP32 de ejemplo', wifi: 'Red simulada', ip: '—', version: 'demo', reinicio: 'encendido', senal: -60 + Math.round(Math.sin(seconds / 12) * 6), tiempoActivo: seconds, ultimaActualizacion: now };
}
function renderDemoControls() {
  $('demoLevel').value = demoLevel; text('demoLevelValue', `${demoLevel}%`);
  for (let i = 0; i < 2; i++) {
    $('demoPump' + (i + 1)).setAttribute('aria-pressed', String(demoPumps[i]));
    text('demoPump' + (i + 1), `Bomba ${i + 1} · ${demoPumps[i] ? 'AUTO' : 'OFF'}`);
  }
}
let demoSeconds = 0;
function demoTick(advance) {
  if (advance) demoSeconds += 5;
  demoData(demoSeconds); renderDemoControls(); renderAll(); addSample();
}
function startDemo() {
  stopSession(); demo = true; connected = true; demoLevel = 73; demoPumps = [true, true]; demoSeconds = 0;
  openShell({ name: 'Demostración', pages: ['overview', 'monitor', 'distribution', 'history', 'alerts', 'settings'] });
  show('demoControls', true);
  demoTick(false); demoTimer = setInterval(() => demoTick(true), 5000);
}

// 12. Eventos de interfaz y temporizador.
function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('aqua-theme', next); } catch {}
}
try { const saved = localStorage.getItem('aqua-theme'); if (['light', 'dark'].includes(saved)) document.documentElement.dataset.theme = saved; } catch {}
$('themeButton').addEventListener('click', toggleTheme); $('themePublic').addEventListener('click', toggleTheme);
$('loginForm').addEventListener('submit', login); $('demoButton').addEventListener('click', startDemo);
$('showPassword').addEventListener('click', () => { const visible = $('password').type === 'password'; $('password').type = visible ? 'text' : 'password'; text('showPassword', visible ? 'Ocultar' : 'Ver'); $('showPassword').setAttribute('aria-pressed', String(visible)); });
$('logout').addEventListener('click', async () => { if (demo) { stopSession(); return; } try { await firebase.signOut(firebase.auth); } catch { errorBanner('No se pudo cerrar sesión. Intenta nuevamente.'); } });
$('menuToggle').addEventListener('click', () => { const open = $('topNavigation').classList.toggle('open'); show('overlay', open); $('menuToggle').setAttribute('aria-expanded', String(open)); });
window.matchMedia('(min-width: 901px)').addEventListener('change', e => { if (e.matches) closeMenu(); });
$('overlay').addEventListener('click', closeMenu); document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
$('export').addEventListener('click', exportHistory);
$('demoLevel').addEventListener('input', e => { if (demo) { demoLevel = Number(e.target.value); demoTick(false); } });
for (let i = 0; i < 2; i++) $('demoPump' + (i + 1)).addEventListener('click', () => { if (demo) { demoPumps[i] = !demoPumps[i]; demoTick(false); } });
$('demoReset').addEventListener('click', () => { if (demo) { demoLevel = 73; demoPumps = [true, true]; demoTick(false); } });
$$('[data-pump-on]').forEach(btn => btn.addEventListener('click', () => sendPump([Number(btn.dataset.pumpOn)], 1)));
$$('[data-pump-off]').forEach(btn => btn.addEventListener('click', () => sendPump([Number(btn.dataset.pumpOff)], 2)));
$$('[data-pumps-off]').forEach(btn => btn.addEventListener('click', () => sendPump([1, 2], 2)));
setInterval(() => { if (role) renderAll(); }, 1000);
initFirebase();
