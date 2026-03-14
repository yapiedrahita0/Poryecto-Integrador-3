/* ════════════════════════════════════
   LifeBalance — lb.js
   Sidebar, auth guard, storage helpers,
   datos de sesiones y utilidades
════════════════════════════════════ */

const LB = {

  /* ──────────────────
     CLAVES localStorage
  ────────────────── */
  KEYS: {
    session:     'lb_sesion',
    usuarios:    'lb_usuarios',
    emocional:   'lb_registros_emocionales',
    seguimiento: 'lb_seguimiento',
    habitos:     'lb_habitos',
    pausas:      'lb_pausas',
  },

  /* ──────────────────
     RUTAS
  ────────────────── */
  RUTAS: {
    auth:      'auth.html',
    dashboard: 'dashboard.html',
    sesiones:  'sesiones.html',
    historial: 'historial.html',
    emocional: 'emocional.html',
    pausas:    'pausas.html',
    perfil:    'perfil.html',
  },

  /* ──────────────────
     STORAGE HELPERS
  ────────────────── */
  get(key)      { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } },
  set(key, val) { localStorage.setItem(key, JSON.stringify(val)); },

  /* ──────────────────
     AUTH
  ────────────────── */
  getUser() {
    const raw = localStorage.getItem(this.KEYS.session);
    if (!raw) { window.location.replace(this.RUTAS.auth); return null; }
    return JSON.parse(raw);
  },
  logout() {
    localStorage.removeItem(this.KEYS.session);
    window.location.replace(this.RUTAS.auth);
  },

  /* ──────────────────
     FECHAS
  ────────────────── */
  today() { return new Date().toISOString().split('T')[0]; },
  fmtDate(str) {
    if (!str) return '—';
    return new Date(str + 'T12:00').toLocaleDateString('es-CO', { day:'numeric', month:'short', year:'numeric' });
  },
  greeting(nombre) {
    const h = new Date().getHours();
    const g = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
    return `${g}, ${nombre.split(' ')[0]} 👋`;
  },

  /* ──────────────────
     MOOD
  ────────────────── */
  moodInfo(n) {
    const m = [null,
      {emoji:'😔',label:'Muy mal',  color:'#c97a7a'},
      {emoji:'😔',label:'Mal',       color:'#c97a7a'},
      {emoji:'😐',label:'Regular',   color:'#8a9e8c'},
      {emoji:'😐',label:'Así así',   color:'#8a9e8c'},
      {emoji:'🙂',label:'Bien',      color:'#7fa882'},
      {emoji:'🙂',label:'Bien',      color:'#7fa882'},
      {emoji:'😊',label:'Muy bien',  color:'#a8c9ab'},
      {emoji:'😊',label:'Muy bien',  color:'#a8c9ab'},
      {emoji:'🤩',label:'Excelente', color:'#c9994a'},
      {emoji:'🤩',label:'Excelente', color:'#c9994a'},
    ];
    return m[Math.min(10, Math.max(1, n))];
  },

  /* ──────────────────
     TOAST
  ────────────────── */
  toast(msg, type = '') {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.className = 'toast' + (type ? ' ' + type : '');
    t.classList.add('show');
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove('show'), 3200);
  },

  /* ──────────────────
     SESIONES (catálogo)
  ────────────────── */
  SESIONES: [
    { id:1, nombre:'Respiración 4-7-8',             tipo:'Respiración',  emoji:'🌬️', minutos:5,  nivel:'Principiante', desc:'Técnica para reducir ansiedad y activar el nervioso parasimpático.',       beneficios:['Reduce ansiedad','Mejora el sueño','Calma el sistema nervioso'] },
    { id:2, nombre:'Meditación guiada',              tipo:'Meditación',   emoji:'🧘', minutos:10, nivel:'Principiante', desc:'Sesión de mindfulness para atención plena y reducción del estrés.',         beneficios:['Foco mental','Reduce estrés','Claridad emocional'] },
    { id:3, nombre:'Estiramiento de escritorio',     tipo:'Estiramiento', emoji:'🤸', minutos:7,  nivel:'Principiante', desc:'Secuencia de estiramientos para aliviar tensión del trabajo sedentario.',   beneficios:['Alivia tensión','Mejora postura','Activa circulación'] },
    { id:4, nombre:'Body scan de relajación',        tipo:'Mindfulness',  emoji:'🌊', minutos:15, nivel:'Intermedio',   desc:'Recorrido consciente por el cuerpo para liberar tensión y conectar.',        beneficios:['Relajación profunda','Mejora el sueño','Conciencia corporal'] },
    { id:5, nombre:'Respiración box',                tipo:'Respiración',  emoji:'⬜', minutos:5,  nivel:'Principiante', desc:'Técnica 4-4-4-4 usada por atletas para control del estrés bajo presión.',   beneficios:['Control emocional','Foco instantáneo','Reduce cortisol'] },
    { id:6, nombre:'Caminata mindful',               tipo:'Movimiento',   emoji:'🚶', minutos:10, nivel:'Principiante', desc:'Caminata consciente con atención plena a cada paso y respiración.',          beneficios:['Activa el cuerpo','Mindfulness en movimiento','Reduce ruido mental'] },
    { id:7, nombre:'Relajación muscular progresiva', tipo:'Relajación',   emoji:'💆', minutos:12, nivel:'Intermedio',   desc:'Tensión y liberación muscular para eliminar el estrés físico acumulado.',   beneficios:['Libera tensión','Reduce insomnio','Calma la mente'] },
    { id:8, nombre:'Visualización positiva',         tipo:'Meditación',   emoji:'✨', minutos:8,  nivel:'Principiante', desc:'Guía de visualización para autoconfianza e intenciones positivas.',           beneficios:['Motivación','Autoconfianza','Claridad de metas'] },
  ],

  /* ──────────────────
     STATS DE USUARIO
  ────────────────── */
  getStats(userId) {
    const seg = this.get(this.KEYS.seguimiento).filter(s => s.usuario_id === userId && s.completado);
    const em  = this.get(this.KEYS.emocional).filter(e => e.usuario_id === userId);

    // Racha
    const fechas = [...new Set(seg.map(s => s.fecha))].sort().reverse();
    let racha = 0, d = new Date();
    for (let i = 0; i < 60; i++) {
      const ds = d.toISOString().split('T')[0];
      if (fechas.includes(ds)) { racha++; d.setDate(d.getDate()-1); } else break;
    }

    // Minutos
    const mins = seg.reduce((a, s) => {
      const ses = this.SESIONES.find(x => x.id === s.sesion_id);
      return a + (ses ? ses.minutos : 5);
    }, 0);

    // Ánimo prom (7 días)
    const last7 = [];
    for (let i=6;i>=0;i--) { const x=new Date(); x.setDate(x.getDate()-i); last7.push(x.toISOString().split('T')[0]); }
    const emSemana = em.filter(e => last7.includes(e.fecha));
    const avgAnimo = emSemana.length
      ? (emSemana.reduce((a,e)=>a+e.nivel_animo,0)/emSemana.length).toFixed(1)
      : null;

    return { sesiones: seg.length, mins, racha, avgAnimo, diasActivos: fechas.length };
  },

  /* ══════════════════════════════
     SIDEBAR
  ══════════════════════════════ */
  _nav: [
    { g:'Principal', id:'dashboard', ruta:'dashboard', label:'Dashboard',
      icon:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>' },
    { g:'Principal', id:'sesiones',  ruta:'sesiones',  label:'Sesiones',
      icon:'<path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2V9M9 21H5a2 2 0 01-2-2V9m0 0h18"/>' },
    { g:'Principal', id:'pausas',    ruta:'pausas',    label:'Pausas activas', badge:'3',
      icon:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>' },
    { g:'Principal', id:'historial', ruta:'historial', label:'Mi progreso',
      icon:'<path d="M3 3v18h18"/><path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"/>' },
    { g:'Bienestar', id:'emocional', ruta:'emocional', label:'Registro emocional',
      icon:'<path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>' },
    { g:'Cuenta',    id:'perfil',    ruta:'perfil',    label:'Mi perfil',
      icon:'<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>' },
  ],

  buildSidebar(activePage) {
    const groups = ['Principal','Bienestar','Cuenta'];
    let html = `
      <a href="${this.RUTAS.dashboard}" class="brand">
        <div class="brand-icon">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 3c-1.5 3-5 4-5 7a5 5 0 0010 0c0-3-3.5-4-5-7z"/>
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 10v4M10 14h4"/>
          </svg>
        </div>
        <span class="brand-name">LifeBalance</span>
      </a>`;

    groups.forEach(g => {
      const items = this._nav.filter(n => n.g === g);
      if (!items.length) return;
      html += `<span class="nav-label">${g}</span>`;
      items.forEach(n => {
        const active = n.id === activePage;
        html += `
          <a href="${this.RUTAS[n.ruta]}" class="nav-item${active ? ' active' : ''}">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">${n.icon}</svg>
            ${n.label}
            ${n.badge ? `<span class="nav-badge">${n.badge}</span>` : ''}
          </a>`;
      });
    });

    html += `
      <div class="sidebar-footer">
        <div class="user-chip">
          <div class="avatar" id="sb-avatar">?</div>
          <div class="user-info">
            <div class="uname" id="sb-name">…</div>
            <div class="urole">Miembro</div>
          </div>
          <button class="logout-btn" onclick="LB.logout()" title="Cerrar sesión">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </div>`;
    return html;
  },

  /* Llama esto al cargar cada página protegida */
  init(activePage) {
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) sidebar.innerHTML = this.buildSidebar(activePage);
    const user = this.getUser();
    if (!user) return null;
    const n = document.getElementById('sb-name');
    const a = document.getElementById('sb-avatar');
    if (n) n.textContent = user.nombre;
    if (a) a.textContent = user.nombre.charAt(0).toUpperCase();
    return user;
  },
};
