/* ════════════════════════
   historial.js — Lógica de la página
   Depende de: lb.js (cargado antes)
════════════════════════ */

const user = LB.init('historial');
let filtroHist = 'todo';

const DIAS = ['D','L','M','X','J','V','S'];
const tipoColors = { 'Respiración':'dot-sage','Meditación':'dot-sky','Estiramiento':'dot-amber','Mindfulness':'dot-sky','Movimiento':'dot-sage','Relajación':'dot-rose' };

function loadStats() {
  const seg = LB.get(LB.KEYS.seguimiento).filter(s => s.usuario_id === user.id && s.completado);
  document.getElementById('s-total').textContent = seg.length;
  if (seg.length) document.getElementById('s-total-d').textContent = `↑ Sigue así`;

  const totalMin = seg.reduce((a,s) => { const sd=LB.SESIONES.find(d=>d.id===s.sesion_id); return a+(sd?sd.minutos:5); }, 0);
  document.getElementById('s-min').textContent = totalMin;

  // Racha
  const dates = [...new Set(seg.map(s=>s.fecha))].sort().reverse();
  let racha = 0; let d = new Date();
  for (let i=0;i<60;i++) {
    const ds = d.toISOString().split('T')[0];
    if (dates.includes(ds)) { racha++; d.setDate(d.getDate()-1); } else break;
  }
  document.getElementById('s-racha').textContent = racha;

  // Ánimo
  const em = LB.get(LB.KEYS.emocional).filter(e=>e.usuario_id===user.id);
  if (em.length) {
    const avg = (em.reduce((a,e)=>a+e.nivel_animo,0)/em.length).toFixed(1);
    document.getElementById('s-animo').textContent = avg;
  }
}

function renderActivity() {
  const seg = LB.get(LB.KEYS.seguimiento).filter(s=>s.usuario_id===user.id&&s.completado);
  const countByDate = {};
  seg.forEach(s => { countByDate[s.fecha] = (countByDate[s.fecha]||0)+1; });

  const grid = document.getElementById('activity-grid');
  const days = ['L','M','X','J','V','S','D'];
  grid.innerHTML = days.map(d=>`<div class="week-col"><div class="week-day-lbl">${d}</div></div>`).join('');

  // Generate last 28 days aligned to week
  const cells = [];
  for (let i=27;i>=0;i--) {
    const d = new Date(); d.setDate(d.getDate()-i);
    cells.push(d.toISOString().split('T')[0]);
  }

  // Find start padding
  const firstDay = new Date(cells[0]);
  const pad = (firstDay.getDay()+6)%7; // Mon=0
  
  // Reset grid
  grid.innerHTML = '';
  const cols = Array.from({length:7},()=>document.createElement('div'));
  cols.forEach((c,i)=>{ c.className='week-col'; c.innerHTML=`<div class="week-day-lbl">${days[i]}</div>`; grid.appendChild(c); });

  // Fill blanks for first week
  for(let i=0;i<pad;i++) {
    const blank = document.createElement('div');
    blank.className='activity-cell';
    blank.style.opacity='.2';
    cols[i].appendChild(blank);
  }

  const todayStr = LB.today();
  let activeDays = 0;
  cells.forEach(date => {
    const count = countByDate[date]||0;
    const lvl = count===0?0:count===1?1:count<=2?2:count<=3?3:4;
    const dayOfWeek = (new Date(date+'T12:00').getDay()+6)%7;
    const cell = document.createElement('div');
    cell.className='activity-cell'+(lvl?` lvl-${lvl}`:'')+( date===todayStr?' today':'');
    cell.title=`${date}: ${count} sesión${count!==1?'es':''}`;
    if(lvl) { cell.textContent='·'; activeDays++; }
    cols[dayOfWeek].appendChild(cell);
  });

  document.getElementById('active-days-label').textContent = `${activeDays} días activos`;
}

function renderHist(filtro) {
  const seg = LB.get(LB.KEYS.seguimiento).filter(s=>s.usuario_id===user.id&&s.completado);
  const now = new Date();
  const filtered = seg.filter(s => {
    const d = new Date(s.fecha+'T12:00');
    if(filtro==='semana') { const mon=new Date(now); mon.setDate(now.getDate()-((now.getDay()+6)%7)); mon.setHours(0,0,0,0); return d>=mon; }
    if(filtro==='mes')    { return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear(); }
    return true;
  }).sort((a,b)=>b.fecha.localeCompare(a.fecha)||b.id-a.id);

  const list = document.getElementById('hist-list');
  if (!filtered.length) {
    list.innerHTML=`<div class="hist-empty"><div style="font-size:2rem">📭</div><p>No hay sesiones en este periodo</p></div>`;
    return;
  }

  list.innerHTML = filtered.map(s => {
    const ses = LB.SESIONES.find(d=>d.id===s.sesion_id)||{nombre:'Sesión',tipo:'—',emoji:'🌿'};
    const d = new Date(s.fecha+'T12:00');
    const day = d.getDate();
    const mon = d.toLocaleDateString('es',{month:'short'});
    const dotColor = tipoColors[ses.tipo]||'dot-sage';
    return `
    <div class="hist-item">
      <div class="hist-date-col"><div class="hist-date-day">${day}</div><div class="hist-date-mon">${mon}</div></div>
      <div class="hist-dot ${dotColor}"></div>
      <div class="hist-info"><div class="hist-name">${ses.emoji} ${ses.nombre}</div><div class="hist-meta">${ses.tipo} · ${ses.minutos||5} min</div></div>
      <div class="hist-badge">✓ Completada</div>
    </div>`;
  }).join('');
}

function filtrarHist(f, btn) {
  filtroHist = f;
  document.querySelectorAll('.filter-chip').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  renderHist(f);
}

function renderMoodBars() {
  const em = LB.get(LB.KEYS.emocional).filter(e=>e.usuario_id===user.id);
  const bars = document.getElementById('mood-bars');
  const last7=[]; for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);last7.push(d.toISOString().split('T')[0]);}
  const todayStr = LB.today();
  bars.innerHTML = last7.map(date=>{
    const entries = em.filter(e=>e.fecha===date);
    const avg = entries.length ? entries.reduce((a,e)=>a+e.nivel_animo,0)/entries.length : 0;
    const pct = avg ? (avg/10)*85+10 : 5;
    const dayIdx=(new Date(date+'T12:00').getDay()+6)%7;
    const isToday=date===todayStr;
    return `<div class="mood-bar-wrap">
      <div class="mood-bar ${isToday?'today-bar':''}" style="height:${pct}px" title="${avg?`Nivel ${avg.toFixed(1)}`:'Sin registro'}"></div>
      <div class="mood-day-lbl">${DIAS[(new Date(date+'T12:00').getDay())]}</div>
    </div>`;
  }).join('');
}

loadStats();
renderActivity();
renderHist('todo');
renderMoodBars();