/* ════════════════════════
   sesiones.js — Lógica de la página
   Depende de: lb.js (cargado antes)
════════════════════════ */

const user = LB.init('sesiones');
let currentSession = null;
let sessionTimer = null;
let sessionRunning = false;
let timeLeft = 0;
let breathTimer = null;
let filtroActual = 'Todas';

/* ── STATS ── */
function loadStats() {
  const seguimiento = LB.get(LB.KEYS.seguimiento).filter(s => s.usuario_id === user.id && s.completado);
  document.getElementById('sp-total').textContent = seguimiento.length;

  const totalMin = seguimiento.reduce((acc, s) => {
    const ses = LB.SESIONES.find(sd => sd.id === s.sesion_id);
    return acc + (ses ? ses.minutos : 5);
  }, 0);
  document.getElementById('sp-minutos').textContent = totalMin;

  // Favorita (más completada)
  const counts = {};
  seguimiento.forEach(s => { counts[s.sesion_id] = (counts[s.sesion_id] || 0) + 1; });
  const favId = Object.entries(counts).sort((a,b) => b[1]-a[1])[0]?.[0];
  const fav = LB.SESIONES.find(s => s.id == favId);
  document.getElementById('sp-favorita').textContent = fav ? fav.emoji : '—';
}

/* ── FEATURED ── */
function setFeatured(idx) {
  const s = LB.SESIONES[idx];
  document.getElementById('fb-title').textContent = s.nombre;
  document.getElementById('fb-desc').textContent  = s.desc;
  document.getElementById('fb-emoji').textContent = s.emoji;
  document.getElementById('fb-play-btn').onclick  = () => openModal(idx);
}

/* ── RENDER GRID ── */
function renderGrid(tipo) {
  const seguimiento = LB.get(LB.KEYS.seguimiento).filter(s => s.usuario_id === user.id && s.completado);
  const doneSet = new Set(seguimiento.map(s => s.sesion_id));
  const filtered = tipo === 'Todas' ? LB.SESIONES : LB.SESIONES.filter(s => s.tipo === tipo);

  document.getElementById('filtro-count').textContent = `${filtered.length} sesión${filtered.length !== 1 ? 'es' : ''}`;

  const grid = document.getElementById('sesiones-grid');
  grid.innerHTML = filtered.map((s, i) => {
    const realIdx = LB.SESIONES.indexOf(s);
    const done = doneSet.has(s.id);
    return `
    <div class="session-card ${realIdx === 0 ? 'featured' : ''} fadein" style="animation-delay:${i * .05}s">
      <div class="sc-top">
        <div class="sc-emoji">${s.emoji}</div>
        <div class="sc-badges">
          <span class="sc-badge tipo">${s.tipo}</span>
          <span class="sc-badge nivel">${s.nivel}</span>
          ${done ? '<span class="sc-badge done">✓</span>' : ''}
        </div>
      </div>
      <div class="sc-title">${s.nombre}</div>
      <div class="sc-desc">${s.desc}</div>
      <div class="sc-benefits">
        ${s.beneficios.map(b => `<div class="sc-benefit">${b}</div>`).join('')}
      </div>
      <div class="sc-footer">
        <div class="sc-dur">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          ${s.minutos} min
        </div>
        <button class="sc-play ${done ? 'completed' : ''}" onclick="openModal(${realIdx})">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          ${done ? 'Repetir' : 'Iniciar'}
        </button>
      </div>
    </div>`;
  }).join('');
}

function filtrar(tipo, btn) {
  filtroActual = tipo;
  document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderGrid(tipo);
}

/* ── MODAL ── */
function openModal(idx) {
  currentSession = LB.SESIONES[idx];
  document.getElementById('modal-emoji').textContent = currentSession.emoji;
  document.getElementById('modal-title').textContent = currentSession.nombre;
  document.getElementById('modal-meta').textContent  = `${currentSession.tipo} · ${currentSession.minutos} min`;
  timeLeft = currentSession.minutos * 60;
  updateTimer();
  document.getElementById('modal-start-btn').textContent = '▶ Iniciar';
  sessionRunning = false;
  resetBreath();
  clearInterval(sessionTimer);
  clearTimeout(breathTimer);
  document.getElementById('modal-overlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  clearInterval(sessionTimer); clearTimeout(breathTimer);
  sessionRunning = false;
}

function toggleSession() {
  sessionRunning = !sessionRunning;
  document.getElementById('modal-start-btn').textContent = sessionRunning ? '⏸ Pausar' : '▶ Reanudar';
  if (sessionRunning) {
    startBreath();
    sessionTimer = setInterval(() => {
      timeLeft--;
      updateTimer();
      if (timeLeft <= 0) { clearInterval(sessionTimer); completeSession(); }
    }, 1000);
  } else {
    clearInterval(sessionTimer); clearTimeout(breathTimer);
    resetBreath();
  }
}

function updateTimer() {
  const m = Math.floor(timeLeft / 60).toString().padStart(2, '0');
  const s = (timeLeft % 60).toString().padStart(2, '0');
  document.getElementById('modal-timer').textContent = `${m}:${s}`;
}

function startBreath() {
  const c = document.getElementById('breath-circle');
  const cycle = () => {
    c.textContent = 'Inhala'; c.classList.add('inhale');
    breathTimer = setTimeout(() => {
      c.textContent = 'Retén';
      breathTimer = setTimeout(() => {
        c.textContent = 'Exhala'; c.classList.remove('inhale');
        breathTimer = setTimeout(cycle, 8000);
      }, 7000);
    }, 4000);
  };
  cycle();
}

function resetBreath() {
  clearTimeout(breathTimer);
  const c = document.getElementById('breath-circle');
  c.textContent = 'Respira'; c.classList.remove('inhale');
}

function completeSession() {
  clearInterval(sessionTimer); clearTimeout(breathTimer);
  sessionRunning = false;
  const seguimiento = LB.get(LB.KEYS.seguimiento);
  seguimiento.push({ id: Date.now(), usuario_id: user.id, sesion_id: currentSession.id, completado: true, fecha: LB.today() });
  LB.set(LB.KEYS.seguimiento, seguimiento);
  closeModal();
  loadStats();
  renderGrid(filtroActual);
  LB.toast(`🎉 ¡${currentSession.nombre} completada!`, 'success');
}

/* ── INIT ── */
function init() {
  // Recomendar sesión según hora del día
  const h = new Date().getHours();
  const idx = h < 10 ? 1 : h < 14 ? 0 : h < 18 ? 4 : 3;
  setFeatured(idx);
  loadStats();
  renderGrid('Todas');
}
init();