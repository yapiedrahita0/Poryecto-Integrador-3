/* auth.js — Lógica de autenticación */

/* ════════════════════════════════
   UTILIDADES
════════════════════════════════ */
const $ = id => document.getElementById(id);

function showToast(msg, type = '') {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast' + (type ? ' ' + type : '');
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

function setMsg(id, text, type = '') {
  const el = $(id);
  el.textContent = text;
  el.className = 'field-msg ' + type;
}

function clearMsg(id) { setMsg(id, ''); }

function togglePass(inputId, btn) {
  const inp = $(inputId);
  const isHidden = inp.type === 'password';
  inp.type = isHidden ? 'text' : 'password';
  btn.querySelector('svg').style.opacity = isHidden ? '.4' : '1';
}

function setLoading(btnId, state) {
  const btn = $(btnId);
  btn.disabled = state;
  btn.classList.toggle('loading', state);
}

/* ════════════════════════════════
   TABS
════════════════════════════════ */
function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach((b, i) => b.classList.toggle('active', (i===0 && tab==='login') || (i===1 && tab==='register')));
  $('panel-login').classList.toggle('active',    tab === 'login');
  $('panel-register').classList.toggle('active', tab === 'register');
}

/* ════════════════════════════════
   FORTALEZA DE CONTRASEÑA
════════════════════════════════ */
function checkStrength(val) {
  let score = 0;
  if (val.length >= 8)              score++;
  if (/[A-Z]/.test(val))            score++;
  if (/[0-9]/.test(val))            score++;
  if (/[^A-Za-z0-9]/.test(val))     score++;

  const segs = ['seg1','seg2','seg3','seg4'];
  const cls  = score <= 1 ? 'weak' : score === 2 ? 'medium' : 'strong';
  segs.forEach((s, i) => {
    $(s).className = 'strength-seg' + (i < score ? ' ' + cls : '');
  });

  const labels = ['', 'Débil', 'Aceptable', 'Buena', 'Excelente'];
  setMsg('reg-pass-msg', val.length ? labels[score] || '' : '', cls === 'weak' ? 'error' : cls === 'medium' ? '' : 'success');
}

/* ════════════════════════════════
   LOCALSTORAGE HELPERS
════════════════════════════════ */
const USERS_KEY    = 'lb_usuarios';
const SESSION_KEY  = 'lb_sesion';

function getUsers()         { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); }
function saveUsers(users)   { localStorage.setItem(USERS_KEY, JSON.stringify(users)); }
function saveSession(user)  { localStorage.setItem(SESSION_KEY, JSON.stringify(user)); }

// Simple hash (no criptográfico — para producción real usar bcrypt en backend)
async function hashPass(pass) {
  const msgBuffer = new TextEncoder().encode(pass);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2,'0')).join('');
}

/* ════════════════════════════════
   REGISTRO
════════════════════════════════ */
async function handleRegister() {
  // Limpiar mensajes
  ['reg-nombre','reg-fecha','reg-sexo','reg-email','reg-pass','reg-pass2'].forEach(f => clearMsg(f+'-msg'));

  const nombre = $('reg-nombre').value.trim();
  const fecha  = $('reg-fecha').value;
  const sexo   = $('reg-sexo').value;
  const email  = $('reg-email').value.trim().toLowerCase();
  const pass   = $('reg-pass').value;
  const pass2  = $('reg-pass2').value;

  let valid = true;

  if (!nombre || nombre.length < 2) {
    setMsg('reg-nombre-msg', 'Ingresa tu nombre (mín. 2 caracteres)', 'error'); valid = false;
  }
  if (!fecha) {
    setMsg('reg-fecha-msg', 'Selecciona tu fecha', 'error'); valid = false;
  }
  if (!sexo) {
    setMsg('reg-sexo-msg', 'Elige una opción', 'error'); valid = false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setMsg('reg-email-msg', 'Correo inválido', 'error'); valid = false;
  }
  if (pass.length < 8) {
    setMsg('reg-pass-msg', 'Mínimo 8 caracteres', 'error'); valid = false;
  }
  if (pass !== pass2) {
    setMsg('reg-pass2-msg', 'Las contraseñas no coinciden', 'error'); valid = false;
  }

  if (!valid) return;

  // Verificar email duplicado
  const users = getUsers();
  if (users.find(u => u.correo === email)) {
    setMsg('reg-email-msg', 'Este correo ya está registrado', 'error'); return;
  }

  setLoading('btn-register', true);
  await new Promise(r => setTimeout(r, 900)); // UX feedback

  const hash = await hashPass(pass);
  const nuevoUsuario = {
    id: Date.now(),
    nombre,
    correo: email,
    contraseña_hash: hash,
    fecha_nacimiento: fecha,
    sexo,
    fecha_creacion: new Date().toISOString()
  };

  users.push(nuevoUsuario);
  saveUsers(users);

  setLoading('btn-register', false);
  showToast('¡Cuenta creada con éxito! 🌿', 'success');

  setTimeout(() => {
    saveSession({ id: nuevoUsuario.id, nombre: nuevoUsuario.nombre, correo: nuevoUsuario.correo });
    showRedirect(nuevoUsuario.nombre);
  }, 1000);
}

/* ════════════════════════════════
   LOGIN
════════════════════════════════ */
async function handleLogin() {
  clearMsg('login-email-msg');
  clearMsg('login-pass-msg');

  const email = $('login-email').value.trim().toLowerCase();
  const pass  = $('login-pass').value;

  let valid = true;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setMsg('login-email-msg', 'Correo inválido', 'error'); valid = false;
  }
  if (!pass) {
    setMsg('login-pass-msg', 'Ingresa tu contraseña', 'error'); valid = false;
  }
  if (!valid) return;

  setLoading('btn-login', true);
  await new Promise(r => setTimeout(r, 700));

  const users = getUsers();
  const hash  = await hashPass(pass);
  const user  = users.find(u => u.correo === email && u.contraseña_hash === hash);

  setLoading('btn-login', false);

  if (!user) {
    setMsg('login-email-msg', '', '');
    setMsg('login-pass-msg', 'Correo o contraseña incorrectos', 'error');
    showToast('Credenciales incorrectas', 'error');
    return;
  }

  saveSession({ id: user.id, nombre: user.nombre, correo: user.correo });
  showToast('¡Bienvenid@ de vuelta! 🌿', 'success');
  setTimeout(() => showRedirect(user.nombre), 600);
}

/* ════════════════════════════════
   REDIRECT FEEDBACK
════════════════════════════════ */
function showRedirect(nombre) {
  document.querySelector('.tabs').style.display       = 'none';
  $('panel-login').style.display                      = 'none';
  $('panel-register').style.display                   = 'none';
  $('redirect-msg').style.display                     = 'block';
  $('welcome-name').textContent                       = nombre;

  // Animación barra de progreso
  requestAnimationFrame(() => {
    $('progress-fill').style.width = '100%';
  });

  setTimeout(() => {
    window.location.href = 'dashboard.html';
  }, 2200);
}

/* ════════════════════════════════
   AUTO-LOGIN si ya hay sesión
════════════════════════════════ */
window.addEventListener('DOMContentLoaded', () => {
  const sesion = localStorage.getItem(SESSION_KEY);
  if (sesion) {
    const u = JSON.parse(sesion);
    window.location.href = 'dashboard.html';
  }
});
