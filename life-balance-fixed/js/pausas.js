/* ════════════════════════
   pausas.js — Lógica de la página
   Depende de: lb.js (cargado antes)
════════════════════════ */

const user = LB.init('pausas');
let countdownInterval = null;

const SESION_LABELS = {
  '1':'🌬️ Respiración 4-7-8','2':'🧘 Meditación guiada','3':'🤸 Estiramiento escritorio',
  '4':'🌊 Body scan','5':'⬜ Respiración box','6':'🚶 Caminata mindful'
};
const SESION_DURS = {'1':5,'2':10,'3':7,'4':15,'5':5,'6':10};
const DOT_COLORS = ['pd-green','pd-amber','pd-sky','pd-green','pd-amber','pd-sky'];

function getPausas() {
  const all = LB.get(LB.KEYS.pausas);
  return all.filter(p => p.usuario_id === user.id);
}

function savePausas(pausas) {
  const others = LB.get(LB.KEYS.pausas).filter(p=>p.usuario_id!==user.id);
  LB.set(LB.KEYS.pausas, [...others, ...pausas]);
}

function toggleForm() {
  const f = document.getElementById('add-form');
  f.classList.toggle('open');
  if(f.classList.contains('open')) f.scrollIntoView({behavior:'smooth'});
}

function guardarPausa() {
  const hora  = document.getElementById('form-hora').value;
  const sesId = document.getElementById('form-sesion').value;
  const rep   = document.getElementById('form-repeat').value;
  const nota  = document.getElementById('form-nota').value.trim();
  if(!hora) { LB.toast('Elige una hora', 'error'); return; }

  const pausas = getPausas();
  pausas.push({ id:Date.now(), usuario_id:user.id, hora, sesion_id:sesId, repetir:rep, nota, activa:true });
  savePausas(pausas);
  document.getElementById('add-form').classList.remove('open');
  renderPausas();
  updateNextPause();
  LB.toast(`⏰ Pausa a las ${hora} guardada`, 'success');
}

function eliminarPausa(id) {
  const pausas = getPausas().filter(p=>p.id!==id);
  savePausas(pausas);
  renderPausas();
  updateNextPause();
  LB.toast('Pausa eliminada');
}

function togglePausaActiva(id) {
  const pausas = getPausas().map(p=>p.id===id?{...p,activa:!p.activa}:p);
  savePausas(pausas);
  renderPausas();
  updateNextPause();
}

function renderPausas() {
  const pausas = getPausas().sort((a,b)=>a.hora.localeCompare(b.hora));
  const list = document.getElementById('pausa-list');
  const now = new Date();
  const nowStr = now.getHours().toString().padStart(2,'0')+':'+now.getMinutes().toString().padStart(2,'0');

  if(!pausas.length){
    list.innerHTML=`<div style="text-align:center;padding:32px;color:var(--dim);font-size:.85rem;">No tienes pausas programadas.<br/>Agrega tu primera con el botón de arriba.</div>`;
    return;
  }

  list.innerHTML = pausas.map((p,i)=>{
    const isPast = p.hora < nowStr;
    const isNow  = p.hora === nowStr;
    const dotColor = DOT_COLORS[(parseInt(p.sesion_id)-1)%DOT_COLORS.length];
    const repLabel = p.repetir==='diario'?'Todos los días':p.repetir==='laboral'?'L–V':'Solo hoy';
    let badge = isPast ? `<span class="pausa-badge pb-done">Pasada</span>` : isNow ? `<span class="pausa-badge pb-now">¡Ahora!</span>` : `<span class="pausa-badge pb-hoy">Hoy</span>`;
    return `
    <div class="pausa-item ${isNow?'active-now':''} ${isPast&&!isNow?'past':''}">
      <div class="pausa-time">${p.hora}</div>
      <div class="pausa-dot ${dotColor}"></div>
      <div class="pausa-info">
        <div class="pausa-name">${SESION_LABELS[p.sesion_id]||'Sesión'}</div>
        <div class="pausa-dur">${SESION_DURS[p.sesion_id]||5} min · ${repLabel}${p.nota?` · ${p.nota}`:''}</div>
      </div>
      ${badge}
      <div class="pausa-actions">
        <button class="pa-btn" onclick="togglePausaActiva(${p.id})" title="${p.activa?'Desactivar':'Activar'}">${p.activa?'⏸':'▶'}</button>
        <button class="pa-btn del" onclick="eliminarPausa(${p.id})" title="Eliminar">✕</button>
      </div>
    </div>`;
  }).join('');
}

function updateNextPause() {
  const pausas = getPausas().filter(p=>p.activa).sort((a,b)=>a.hora.localeCompare(b.hora));
  const now = new Date();
  const nowStr = now.getHours().toString().padStart(2,'0')+':'+now.getMinutes().toString().padStart(2,'0');
  const next = pausas.find(p=>p.hora>=nowStr) || pausas[0];

  if(!next){ document.getElementById('np-time').textContent='—'; document.getElementById('np-name').textContent='Sin pausas activas'; document.getElementById('np-countdown').textContent='—'; return; }

  document.getElementById('np-time').textContent = next.hora;
  document.getElementById('np-name').textContent = SESION_LABELS[next.sesion_id]||'Sesión';
  document.getElementById('np-meta').textContent = `${SESION_DURS[next.sesion_id]||5} min · ${next.nota||'Pausa activa'}`;

  // Countdown
  clearInterval(countdownInterval);
  const updateCountdown = () => {
    const n = new Date();
    const [h,m] = next.hora.split(':').map(Number);
    const target = new Date(n.getFullYear(),n.getMonth(),n.getDate(),h,m,0);
    if(target<=n) target.setDate(target.getDate()+1);
    const diff = Math.max(0,Math.round((target-n)/60000));
    const hrs = Math.floor(diff/60);
    const mins = diff%60;
    document.getElementById('np-countdown').textContent = hrs>0?`${hrs}h ${mins}m`:`${mins} min`;
  };
  updateCountdown();
  countdownInterval = setInterval(updateCountdown, 30000);
}

async function pedirPermiso() {
  if(!('Notification' in window)){ LB.toast('Tu navegador no soporta notificaciones'); return; }
  const perm = await Notification.requestPermission();
  const btn = document.getElementById('btn-notify');
  if(perm==='granted'){
    btn.textContent='✓ Notificaciones activadas';
    btn.classList.add('granted');
    LB.toast('🔔 Recibirás avisos antes de cada pausa', 'success');
    scheduleBrowserNotifs();
  } else {
    LB.toast('No se pudieron activar las notificaciones');
  }
}

function scheduleBrowserNotifs() {
  if(Notification.permission!=='granted') return;
  const pausas = getPausas().filter(p=>p.activa);
  const now = new Date();
  pausas.forEach(p=>{
    const [h,m] = p.hora.split(':').map(Number);
    const target = new Date(now.getFullYear(),now.getMonth(),now.getDate(),h,m,0);
    const diff = target - now - 5*60*1000; // 5 min before
    if(diff>0){
      setTimeout(()=>{
        new Notification('LifeBalance ⏰', { body:`En 5 minutos: ${SESION_LABELS[p.sesion_id]}`, icon:'🌿' });
      }, diff);
    }
  });
}

function init(){
  // Check notification permission
  if(Notification.permission==='granted'){
    const btn = document.getElementById('btn-notify');
    btn.textContent='✓ Notificaciones activadas';
    btn.classList.add('granted');
  }
  renderPausas();
  updateNextPause();
}
init();