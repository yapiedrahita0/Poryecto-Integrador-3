/* ════════════════════════
   emocional.js — Lógica de la página
   Depende de: lb.js (cargado antes)
════════════════════════ */

const user = LB.init('emocional');
let selectedNivel = 5;
const DAYS_ES = ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];

function updateSlider(val) {
  selectedNivel = parseInt(val);
  document.getElementById('slider-val').textContent = val;
  const info = LB.moodInfo(selectedNivel);
  // Highlight closest mood button
  const buttons = document.querySelectorAll('.mood-opt');
  const vals = [2,4,6,8,10];
  document.querySelectorAll('.mood-opt').forEach(b=>b.classList.remove('selected'));
  const closest = vals.reduce((p,c) => Math.abs(c-selectedNivel)<Math.abs(p-selectedNivel)?c:p);
  buttons[vals.indexOf(closest)]?.classList.add('selected');
}

function selectMood(nivel, btn) {
  document.querySelectorAll('.mood-opt').forEach(b=>b.classList.remove('selected'));
  btn.classList.add('selected');
  selectedNivel = nivel;
  document.getElementById('mood-slider').value = nivel;
  document.getElementById('slider-val').textContent = nivel;
}

function guardarRegistro() {
  const comment = document.getElementById('mood-comment').value.trim();
  const registros = LB.get(LB.KEYS.emocional);
  registros.push({ id:Date.now(), usuario_id:user.id, nivel_animo:selectedNivel, comentario:comment, fecha:LB.today() });
  LB.set(LB.KEYS.emocional, registros);
  LB.toast(`💚 Estado ${selectedNivel}/10 guardado`, 'success');
  checkAlreadyToday(registros);
  renderWeek(registros);
  renderTrend(registros);
  renderHistorial(registros);
}

function checkAlreadyToday(registros) {
  const todayEntries = registros.filter(r=>r.usuario_id===user.id&&r.fecha===LB.today());
  const badge = document.getElementById('already-badge');
  const btn = document.getElementById('btn-save');
  if (todayEntries.length) {
    badge.style.display = 'inline-flex';
    btn.textContent = 'Actualizar mi estado';
    // Pre-fill last entry
    const last = todayEntries[todayEntries.length-1];
    selectedNivel = last.nivel_animo;
    document.getElementById('mood-slider').value = selectedNivel;
    updateSlider(selectedNivel);
    if (last.comentario) document.getElementById('mood-comment').value = last.comentario;
  }
}

function renderWeek(registros) {
  const track = document.getElementById('week-track');
  const todayStr = LB.today();
  const days = [];
  for(let i=6;i>=0;i--) { const d=new Date(); d.setDate(d.getDate()-i); days.push(d.toISOString().split('T')[0]); }
  const myReg = registros.filter(r=>r.usuario_id===user.id);

  track.innerHTML = days.map(date=>{
    const entries = myReg.filter(r=>r.fecha===date);
    const avg = entries.length ? Math.round(entries.reduce((a,e)=>a+e.nivel_animo,0)/entries.length) : null;
    const info = avg ? LB.moodInfo(avg) : null;
    const isToday = date===todayStr;
    const d = new Date(date+'T12:00');
    return `
    <div class="wt-day">
      <div class="wt-circle ${avg?'filled':''} ${isToday?'today-circle':''}" style="${avg?`border-color:${LB.moodInfo(avg).color}40`:''}">
        ${avg ? info.emoji : '<span style="font-size:.7rem;color:var(--dim)">—</span>'}
      </div>
      <div class="wt-lbl">${DAYS_ES[d.getDay()]}</div>
      ${avg?`<div class="wt-nivel">${avg}/10</div>`:''}
    </div>`;
  }).join('');
}

function renderTrend(registros) {
  const myReg = registros.filter(r=>r.usuario_id===user.id);
  const last30=[]; for(let i=29;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);last30.push(d.toISOString().split('T')[0]);}
  const todayStr = LB.today();

  const bars = document.getElementById('trend-bars');
  bars.innerHTML = last30.map(date=>{
    const entries = myReg.filter(r=>r.fecha===date);
    const avg = entries.length ? entries.reduce((a,e)=>a+e.nivel_animo,0)/entries.length : 0;
    const h = avg ? (avg/10)*75+5 : 3;
    return `<div class="trend-bar-w"><div class="trend-bar ${date===todayStr?'t-today':''}" style="height:${h}px" title="${avg?`${date}: ${avg.toFixed(1)}/10`:'Sin registro'}"></div></div>`;
  }).join('');

  const filled = last30.map(d=>myReg.filter(r=>r.fecha===d).reduce((a,e)=>a+e.nivel_animo,0)/Math.max(1,myReg.filter(r=>r.fecha===d).length)).filter(v=>v>0);
  if(filled.length){
    const avg=(filled.reduce((a,b)=>a+b,0)/filled.length).toFixed(1);
    document.getElementById('trend-summary').textContent=`Promedio: ${avg}/10 · ${filled.length} días registrados`;
  }
}

function renderHistorial(registros) {
  const myReg = registros.filter(r=>r.usuario_id===user.id).sort((a,b)=>b.id-a.id).slice(0,15);
  const list = document.getElementById('em-list');
  if(!myReg.length){ list.innerHTML='<div class="em-empty">Aún no hay registros</div>'; return; }
  list.innerHTML = myReg.map(r=>{
    const info = LB.moodInfo(r.nivel_animo);
    return `
    <div class="em-item">
      <div class="em-emoji">${info.emoji}</div>
      <div class="em-body">
        <div class="em-header">
          <div class="em-nivel" style="color:${info.color}">${info.label} · ${r.nivel_animo}/10</div>
          <div class="em-date">${LB.fmtDate(r.fecha)}</div>
        </div>
        ${r.comentario?`<div class="em-comment">"${r.comentario}"</div>`:''}
      </div>
    </div>`;
  }).join('');
}

function init(){
  const registros = LB.get(LB.KEYS.emocional);
  checkAlreadyToday(registros);
  renderWeek(registros);
  renderTrend(registros);
  renderHistorial(registros);
}
init();