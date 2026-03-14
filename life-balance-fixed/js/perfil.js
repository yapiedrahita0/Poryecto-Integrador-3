/* ════════════════════════
   perfil.js — Lógica de la página
   Depende de: lb.js (cargado antes)
════════════════════════ */

const user = LB.init('perfil');
let editing = false;

function getFullUser() {
  const users = LB.get(LB.KEYS.usuarios);
  return users.find(u=>u.id===user.id) || user;
}

function renderFields(u, isEditing) {
  const fields = [
    { key:'nombre',           label:'Nombre completo', type:'text',  full:false },
    { key:'correo',           label:'Correo',           type:'email', full:false, disabled:true },
    { key:'fecha_nacimiento', label:'Fecha de nacimiento', type:'date', full:false },
    { key:'sexo',             label:'Sexo',             type:'select', options:['femenino','masculino','no-binario','prefiero-no-decir'], full:false },
  ];

  return fields.map(f=>{
    const val = u[f.key] || '—';
    const display = f.type==='date'&&val!=='—' ? LB.fmtDate(val) : val;
    if (!isEditing || f.disabled) {
      return `<div class="field-row ${f.full?'full':''}"><label>${f.label}</label><div class="field-display">${display}</div></div>`;
    }
    if (f.type==='select') {
      return `<div class="field-row ${f.full?'full':''}"><label>${f.label}</label>
        <select class="field-input" id="field-${f.key}">
          ${f.options.map(o=>`<option value="${o}" ${u[f.key]===o?'selected':''}>${o.charAt(0).toUpperCase()+o.slice(1)}</option>`).join('')}
        </select></div>`;
    }
    return `<div class="field-row ${f.full?'full':''}"><label>${f.label}</label>
      <input class="field-input" type="${f.type}" id="field-${f.key}" value="${u[f.key]||''}" ${f.disabled?'disabled':''}/>
    </div>`;
  }).join('');
}

function toggleEdit() {
  editing = !editing;
  const u = getFullUser();
  document.getElementById('fields-grid').innerHTML = renderFields(u, editing);
  document.getElementById('btn-edit').textContent = editing ? '✕ Cancelar' : '✏️ Editar';
  document.getElementById('btn-edit').classList.toggle('editing', editing);
  document.getElementById('save-row').style.display = editing ? 'flex' : 'none';
}

function cancelarEdit() {
  editing = false;
  const u = getFullUser();
  document.getElementById('fields-grid').innerHTML = renderFields(u, false);
  document.getElementById('btn-edit').textContent = '✏️ Editar';
  document.getElementById('btn-edit').classList.remove('editing');
  document.getElementById('save-row').style.display = 'none';
}

function guardarPerfil() {
  const users = LB.get(LB.KEYS.usuarios);
  const idx = users.findIndex(u=>u.id===user.id);
  if(idx===-1){ LB.toast('Error al guardar', 'error'); return; }

  const nombre = document.getElementById('field-nombre')?.value.trim();
  const fecha  = document.getElementById('field-fecha_nacimiento')?.value;
  const sexo   = document.getElementById('field-sexo')?.value;

  if(nombre) users[idx].nombre = nombre;
  if(fecha)  users[idx].fecha_nacimiento = fecha;
  if(sexo)   users[idx].sexo = sexo;

  LB.set(LB.KEYS.usuarios, users);

  // Update session name
  const sesion = JSON.parse(localStorage.getItem(LB.KEYS.session)||'{}');
  if(nombre) { sesion.nombre = nombre; localStorage.setItem(LB.KEYS.session, JSON.stringify(sesion)); }

  LB.toast('✓ Perfil actualizado', 'success');
  cancelarEdit();
  loadHero();
}

function loadHero() {
  const u = getFullUser();
  document.getElementById('hero-avatar').textContent = (u.nombre||'U').charAt(0).toUpperCase();
  document.getElementById('hero-name').textContent = u.nombre || '—';
  document.getElementById('hero-email').textContent = u.correo || '—';
  const since = u.fecha_creacion ? `Miembro desde ${new Date(u.fecha_creacion).toLocaleDateString('es-CO',{month:'long',year:'numeric'})}` : 'Miembro LifeBalance';
  document.getElementById('hero-since').textContent = since;

  // Stats
  const seg = LB.get(LB.KEYS.seguimiento).filter(s=>s.usuario_id===user.id&&s.completado);
  document.getElementById('hs-sesiones').textContent = seg.length;

  const dates = [...new Set(seg.map(s=>s.fecha))].sort().reverse();
  let racha=0; let d=new Date();
  for(let i=0;i<60;i++){ const ds=d.toISOString().split('T')[0]; if(dates.includes(ds)){racha++;d.setDate(d.getDate()-1);}else break; }
  document.getElementById('hs-racha').textContent = racha;
  document.getElementById('hs-dias').textContent = dates.length;

  // Render fields
  document.getElementById('fields-grid').innerHTML = renderFields(u, false);
}

function renderLogros() {
  const seg = LB.get(LB.KEYS.seguimiento).filter(s=>s.usuario_id===user.id&&s.completado);
  const em  = LB.get(LB.KEYS.emocional).filter(e=>e.usuario_id===user.id);
  const dates = [...new Set(seg.map(s=>s.fecha))].sort().reverse();
  let racha=0; let d=new Date();
  for(let i=0;i<60;i++){ const ds=d.toISOString().split('T')[0]; if(dates.includes(ds)){racha++;d.setDate(d.getDate()-1);}else break; }

  const logros = [
    { emoji:'🌱', name:'Primer paso', desc:'Completa tu primera sesión',     unlocked: seg.length>=1 },
    { emoji:'🔥', name:'Racha de 3',  desc:'3 días seguidos con sesión',      unlocked: racha>=3 },
    { emoji:'💚', name:'Autopilot',   desc:'Registra tu ánimo 7 días',        unlocked: em.length>=7 },
    { emoji:'🧘', name:'Zen master',  desc:'10 sesiones de meditación',       unlocked: seg.filter(s=>s.sesion_id===2).length>=10 },
    { emoji:'🌬️', name:'Respirador',  desc:'5 sesiones de respiración',       unlocked: seg.filter(s=>s.sesion_id===1||s.sesion_id===5).length>=5 },
    { emoji:'⚡', name:'Productivo',  desc:'30 sesiones completadas',         unlocked: seg.length>=30 },
    { emoji:'🏆', name:'Campeón',     desc:'Racha de 30 días',                unlocked: racha>=30 },
    { emoji:'🌊', name:'Equilibrio',  desc:'Usa los 4 tipos de sesión',       unlocked: new Set(seg.map(s=>LB.SESIONES.find(d=>d.id===s.sesion_id)?.tipo)).size>=4 },
  ];

  document.getElementById('logros-grid').innerHTML = logros.map(l=>`
    <div class="logro-card ${l.unlocked?'unlocked':'locked'}">
      <div class="logro-emoji">${l.emoji}</div>
      <div class="logro-name">${l.name}</div>
      <div class="logro-desc">${l.desc}</div>
      <div class="logro-badge ${l.unlocked?'lb-unlocked':'lb-locked'}">${l.unlocked?'✓ Logrado':'Pendiente'}</div>
    </div>`).join('');
}

function exportarDatos() {
  const data = {
    usuario: getFullUser(),
    sesiones_completadas: LB.get(LB.KEYS.seguimiento).filter(s=>s.usuario_id===user.id),
    registros_emocionales: LB.get(LB.KEYS.emocional).filter(e=>e.usuario_id===user.id),
    exportado_en: new Date().toISOString()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `lifebalance-datos-${LB.today()}.json`;
  a.click();
  LB.toast('⬇ Datos exportados', 'success');
}

function borrarDatos() {
  if(!confirm('¿Seguro? Se eliminarán tus sesiones, registros emocionales y pausas. Tu cuenta no se borrará.')) return;
  const keys = [LB.KEYS.seguimiento, LB.KEYS.emocional, LB.KEYS.pausas, LB.KEYS.habitos];
  keys.forEach(k => {
    const all = LB.get(k);
    if(Array.isArray(all)) LB.set(k, all.filter(i=>i.usuario_id!==user.id));
  });
  LB.toast('🗑 Datos borrados', 'success');
  loadHero();
  renderLogros();
}

loadHero();
renderLogros();