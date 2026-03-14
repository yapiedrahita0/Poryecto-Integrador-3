/* ════════════════════════════════════
   dashboard.js — Lógica del dashboard
   Depende de: lb.js (cargado antes)
════════════════════════════════════ */

/* ── Estado global ── */
let currentUser  = null;
let currentSes   = null;
let sesRunning   = false;
let sesTimer     = null;
let breathTimer  = null;
let timeLeft     = 0;

const DIAS = ['L','M','X','J','V','S','D'];
const HABITS = [
  { emoji:'🌬️', nombre:'Respiración matutina' },
  { emoji:'🧘', nombre:'Meditación' },
  { emoji:'🚶', nombre:'Caminata 10 min' },
  { emoji:'📴', nombre:'Sin pantallas 1h antes' },
  { emoji:'📓', nombre:'Diario de gratitud' },
];

/* ══════════════════
   GREETING
══════════════════ */
function setGreeting(nombre) {
  const el = document.getElementById('greeting-text');
  const dt = document.getElementById('greeting-date');
  if (el) el.textContent = LB.greeting(nombre);
  if (dt) dt.textContent = new Date().toLocaleDateString('es-CO', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
}

/* ══════════════════
   MOOD CHECK-IN
══════════════════ */
function selectMood(nivel, btn) {
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');

  const registros = LB.get(LB.KEYS.emocional);
  registros.push({ id: Date.now(), usuario_id: currentUser.id, nivel_animo: nivel, comentario: '', fecha: LB.today() });
  LB.set(LB.KEYS.emocional, registros);

  renderStreak(registros);
  renderMoodChart(registros);
  document.getElementById('stat-animo').textContent = nivel;
  LB.toast('Estado emocional registrado 🌿', 'success');
}

function renderStreak(registros) {
  const fechas = [...new Set(registros.filter(r => r.usuario_id === currentUser.id).map(r => r.fecha))].sort().reverse();
  let racha = 0, d = new Date();
  for (let i=0; i<30; i++) {
    const s = d.toISOString().split('T')[0];
    if (fechas.includes(s)) { racha++; d.setDate(d.getDate()-1); } else break;
  }
  document.getElementById('streak-num').textContent = racha;
  document.getElementById('stat-racha').textContent  = racha;
}

/* ══════════════════
   MOOD CHART
══════════════════ */
function renderMoodChart(registros) {
  const last7 = [];
  for (let i=6; i>=0; i--) { const d=new Date(); d.setDate(d.getDate()-i); last7.push(d.toISOString().split('T')[0]); }

  const container = document.getElementById('mood-chart');
  if (!container) return;
  container.innerHTML = '';

  const avgs = last7.map(date => {
    const entries = registros.filter(r => r.usuario_id === currentUser.id && r.fecha === date);
    return entries.length ? entries.reduce((s,e)=>s+e.nivel_animo,0)/entries.length : 0;
  });

  avgs.forEach((val, i) => {
    const pct = val ? (val/10)*85+10 : 5;
    const group = document.createElement('div'); group.className='bar-group';
    const bar   = document.createElement('div'); bar.className='bar'+(i===6?' today':''); bar.style.height=pct+'px'; bar.title=val?`Nivel ${val.toFixed(1)}/10`:'Sin registro';
    const lbl   = document.createElement('div'); lbl.className='bar-day'; lbl.textContent=DIAS[(new Date(last7[i]+'T12:00').getDay()+6)%7];
    group.append(bar, lbl);
    container.appendChild(group);
  });

  const filled = avgs.filter(v=>v>0);
  if (filled.length) {
    const avg = (filled.reduce((a,b)=>a+b,0)/filled.length).toFixed(1);
    document.getElementById('stat-animo').textContent = avg;
  }
}

/* ══════════════════
   STATS
══════════════════ */
function renderStats() {
  const seg = LB.get(LB.KEYS.seguimiento).filter(s => s.usuario_id === currentUser.id && s.completado);

  // Esta semana
  const mon = new Date(); mon.setDate(mon.getDate()-((mon.getDay()+6)%7)); mon.setHours(0,0,0,0);
  const semana = seg.filter(s => new Date(s.fecha+'T12:00') >= mon);
  document.getElementById('stat-sesiones').textContent = semana.length;
  if (semana.length) document.getElementById('stat-sesiones-d').textContent = `↑ ${semana.length} completadas`;

  // Minutos
  const mins = seg.reduce((a,s)=>{ const ses=LB.SESIONES.find(x=>x.id===s.sesion_id); return a+(ses?ses.minutos:5); },0);
  document.getElementById('stat-minutos').textContent = mins;

  // Ring semanal
  const last7 = [];
  for (let i=0;i<7;i++) { const d=new Date(); d.setDate(d.getDate()-i); last7.push(d.toISOString().split('T')[0]); }
  const diasConSes = new Set(seg.filter(s=>last7.includes(s.fecha)).map(s=>s.fecha)).size;
  document.getElementById('ring-val').textContent = `${diasConSes}/7`;
  document.getElementById('weekly-pct').textContent = Math.round((diasConSes/7)*100)+'%';
  setTimeout(()=>{ const f=document.getElementById('ring-fill'); if(f) f.style.strokeDashoffset=220-(220*diasConSes/7); }, 300);
}

/* ══════════════════
   SESIONES RECOMENDADAS
══════════════════ */
function renderSessions() {
  const h = new Date().getHours();
  // Selecciona 4 sesiones según hora del día
  const idxOrder = h < 10 ? [1,0,5,6] : h < 14 ? [0,4,2,1] : h < 18 ? [2,4,0,3] : [3,1,6,0];
  const sel = idxOrder.map(i => LB.SESIONES[i]);

  const colors = ['st-green','st-amber','st-sky','st-rose'];
  const list = document.getElementById('session-list');
  if (!list) return;

  list.innerHTML = sel.map((s,i) => `
    <div class="session-item" onclick="openModal(${s.id})">
      <div class="session-thumb ${colors[i]}">${s.emoji}</div>
      <div class="session-info">
        <div class="sname">${s.nombre}</div>
        <div class="smeta">${s.tipo} · ${s.nivel}</div>
      </div>
      <div class="session-dur">${s.minutos} min</div>
      <button class="play-btn" onclick="event.stopPropagation();openModal(${s.id})">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
      </button>
    </div>`).join('');
}

/* ══════════════════
   PAUSAS
══════════════════ */
function renderPausas() {
  const pausas = LB.get(LB.KEYS.pausas).filter(p => p.usuario_id === currentUser.id && p.activa);
  const list   = document.getElementById('pausa-list');
  if (!list) return;

  const now = new Date();
  const nowStr = now.getHours().toString().padStart(2,'0')+':'+now.getMinutes().toString().padStart(2,'0');
  const sorted = pausas.sort((a,b) => a.hora.localeCompare(b.hora));
  const proximas = sorted.filter(p => p.hora >= nowStr).slice(0,4);

  const SESION_LABELS = {'1':'🌬️ Respiración','2':'🧘 Meditación','3':'🤸 Estiramiento','4':'🌊 Body scan','5':'⬜ Respiración box','6':'🚶 Caminata'};
  const DOTS = ['green','amber','sky','green'];

  if (!proximas.length) {
    list.innerHTML = `<div style="text-align:center;padding:20px;color:var(--dim);font-size:.82rem;">
      No hay pausas programadas.<br/>
      <a href="pausas.html" style="color:var(--sage);text-decoration:none;">Configura tus pausas →</a>
    </div>`;
    return;
  }

  list.innerHTML = proximas.map((p,i) => {
    const isPast = p.hora < nowStr;
    const badge  = isPast ? '<span class="pausa-badge pb-tarde">Pasada</span>' : i===0 ? '<span class="pausa-badge pb-prox">Próxima</span>' : '<span class="pausa-badge pb-hoy">Hoy</span>';
    return `
    <div class="pausa-item">
      <span class="pausa-time">${p.hora}</span>
      <div class="pausa-dot ${DOTS[i%4]}"></div>
      <div class="pausa-info">
        <div class="pname">${SESION_LABELS[p.sesion_id]||'Pausa activa'}</div>
        <div class="pdur">${p.nota||'Pausa programada'}</div>
      </div>
      ${badge}
    </div>`;
  }).join('');
}

/* ══════════════════
   HÁBITOS
══════════════════ */
function renderHabits() {
  const key    = `${LB.KEYS.habitos}_${currentUser.id}_${LB.today()}`;
  const saved  = LB.get(key);
  const habits = HABITS.map((h,i) => ({ ...h, done: saved[i]?.done || false }));

  const list = document.getElementById('habits-list');
  if (!list) return;

  list.innerHTML = habits.map((h,i) => `
    <div class="habit-row">
      <span class="habit-emoji">${h.emoji}</span>
      <span class="habit-name">${h.nombre}</span>
      <div class="hdot${h.done?' done':''}" onclick="toggleHabit(${i})"></div>
    </div>`).join('');

  const done = habits.filter(h=>h.done).length;
  document.getElementById('habits-label').textContent = `${done}/${HABITS.length}`;
}

function toggleHabit(idx) {
  const key    = `${LB.KEYS.habitos}_${currentUser.id}_${LB.today()}`;
  const saved  = LB.get(key);
  const habits = HABITS.map((h,i) => ({ done: saved[i]?.done || false }));
  habits[idx].done = !habits[idx].done;
  LB.set(key, habits);
  renderHabits();
  if (habits[idx].done) LB.toast(`✓ ${HABITS[idx].nombre}`, 'success');
}

/* ══════════════════
   MODAL SESIÓN
══════════════════ */
function openModal(sesionId) {
  currentSes = LB.SESIONES.find(s => s.id === sesionId);
  if (!currentSes) return;
  document.getElementById('modal-emoji').textContent = currentSes.emoji;
  document.getElementById('modal-title').textContent = currentSes.nombre;
  document.getElementById('modal-meta').textContent  = `${currentSes.tipo} · ${currentSes.minutos} min`;
  timeLeft = currentSes.minutos * 60;
  updateTimer();
  document.getElementById('modal-start-btn').textContent = '▶ Iniciar';
  sesRunning = false;
  resetBreath();
  clearInterval(sesTimer); clearTimeout(breathTimer);
  document.getElementById('modal-overlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  clearInterval(sesTimer); clearTimeout(breathTimer);
  sesRunning = false;
}

function toggleSession() {
  sesRunning = !sesRunning;
  document.getElementById('modal-start-btn').textContent = sesRunning ? '⏸ Pausar' : '▶ Reanudar';
  if (sesRunning) {
    startBreath();
    sesTimer = setInterval(() => { timeLeft--; updateTimer(); if (timeLeft<=0) { clearInterval(sesTimer); completeSession(); } }, 1000);
  } else {
    clearInterval(sesTimer); clearTimeout(breathTimer); resetBreath();
  }
}

function updateTimer() {
  const m = Math.floor(timeLeft/60).toString().padStart(2,'0');
  const s = (timeLeft%60).toString().padStart(2,'0');
  document.getElementById('modal-timer').textContent = `${m}:${s}`;
}

function startBreath() {
  const c = document.getElementById('breath-circle');
  const cycle = () => {
    c.textContent='Inhala'; c.classList.add('inhale');
    breathTimer = setTimeout(()=>{ c.textContent='Retén';
      breathTimer = setTimeout(()=>{ c.textContent='Exhala'; c.classList.remove('inhale');
        breathTimer = setTimeout(cycle, 8000);
      }, 7000);
    }, 4000);
  };
  cycle();
}

function resetBreath() {
  clearTimeout(breathTimer);
  const c = document.getElementById('breath-circle');
  c.textContent='Respira'; c.classList.remove('inhale');
}

function completeSession() {
  clearInterval(sesTimer); clearTimeout(breathTimer); sesRunning=false;
  const seg = LB.get(LB.KEYS.seguimiento);
  seg.push({ id:Date.now(), usuario_id:currentUser.id, sesion_id:currentSes.id, completado:true, fecha:LB.today() });
  LB.set(LB.KEYS.seguimiento, seg);
  closeModal();
  renderStats();
  LB.toast(`🎉 ¡${currentSes.nombre} completada!`, 'success');
}

/* ══════════════════
   INIT
══════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  currentUser = LB.init('dashboard');
  if (!currentUser) return;

  setGreeting(currentUser.nombre);

  const registros = LB.get(LB.KEYS.emocional);
  renderStreak(registros);
  renderMoodChart(registros);
  renderStats();
  renderSessions();
  renderPausas();
  renderHabits();

  // Pre-marcar mood si ya registró hoy
  const hoy = registros.find(r => r.usuario_id===currentUser.id && r.fecha===LB.today());
  if (hoy) {
    const vals = [2,4,6,8,10];
    const closest = vals.reduce((p,c) => Math.abs(c-hoy.nivel_animo)<Math.abs(p-hoy.nivel_animo)?c:p);
    document.querySelectorAll('.mood-btn')[vals.indexOf(closest)]?.classList.add('selected');
  }
});
