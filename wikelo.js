// Wikelo: lista de tratos, búsqueda por lo que da o lo que pide, y "Mi lista" con todo lo que hay que juntar.
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const norm = (s) => Ignis.normalizar(String(s ?? ''));
  const GUARDA = 'wikelo-mios';
  let mios = new Set();
  try { mios = new Set(JSON.parse(localStorage.getItem(GUARDA) || '[]')); } catch (e) { /* lista vacía */ }
  const guardar = () => localStorage.setItem(GUARDA, JSON.stringify([...mios]));

  const ETIQUETA = { nave: '🚀 Nave o vehículo', armadura: '🛡️ Armadura', arma: '🔫 Arma', otro: '📦 Otro', inicio: '👋 Bienvenida' };
  const cant = (x) => (x.scu ? `${x.scu} SCU` : `×${x.c}`);
  let tipo = '';
  let D = null;

  function tarjeta(t) {
    const marcado = mios.has(t.titulo);
    const chips = [
      `<span class="chip">${ETIQUETA[t.tipo]}</span>`,
      t.rep ? `<span class="chip">⭐ +${t.rep} reputación</span>` : '',
      t.nivelRep ? `<span class="chip mal">🔒 Necesitas: ${esc(t.nivel)}</span>` : '',
      t.planos.length ? `<span class="chip bien">📐 Da el blueprint</span>` : '',
    ].join('');
    return `<article class="tarjeta wk-trato${marcado ? ' marcado' : ''}">
      <h3>${esc(t.titulo)}</h3>
      <div class="chips">${chips}</div>
      <h4>🎁 Te da</h4>
      <ul class="wk-lista wk-da">${t.da.map((x) => `<li><span>${esc(x.n)}</span><b>${x.c > 1 ? '×' + x.c : ''}</b></li>`).join('')}</ul>
      ${t.planos.length ? `<h4>📐 Blueprint</h4><ul class="wk-lista wk-da">${t.planos.map((p) => `<li><span>${esc(p)}</span></li>`).join('')}</ul>` : ''}
      <h4>📦 Le llevas</h4>
      <ul class="wk-lista wk-pide">${t.pide.map((x) => `<li><button type="button" data-buscar="${esc(x.n)}">${esc(x.n)}</button><b>${cant(x)}</b></li>`).join('')}</ul>
      <label class="wk-marcar"><input type="checkbox" data-marcar="${esc(t.titulo)}"${marcado ? ' checked' : ''}> Lo quiero hacer</label>
    </article>`;
  }

  function miLista() {
    const caja = $('wk-mi-lista');
    const elegidos = D.tratos.filter((t) => mios.has(t.titulo));
    caja.classList.toggle('oculto', tipo !== 'mios');
    if (tipo !== 'mios') return;
    if (!elegidos.length) { caja.innerHTML = '<div class="vacio"><div class="emoji">🧾</div>Todavía no marcaste ningún trato. Marca "Lo quiero hacer" en los que te interesen.</div>'; return; }
    const total = new Map();
    for (const t of elegidos) for (const x of t.pide) {
      const k = x.n, v = total.get(k) || { c: 0, scu: 0 };
      if (x.scu) v.scu += x.scu; else v.c += x.c;
      total.set(k, v);
    }
    const filas = [...total].sort((a, b) => a[0].localeCompare(b[0])).map(([n, v]) => `<li><span>${esc(n)}</span><b>${[v.c ? '×' + v.c : '', v.scu ? v.scu + ' SCU' : ''].filter(Boolean).join(' + ')}</b></li>`).join('');
    caja.innerHTML = `<h3>🧾 Todo lo que tienes que juntar para ${elegidos.length} trato${elegidos.length > 1 ? 's' : ''}</h3><ul class="wk-lista">${filas}</ul>`;
  }

  function pintar() {
    const q = norm($('wk-q').value.trim());
    const lista = D.tratos.filter((t) => {
      if (tipo === 'mios' ? !mios.has(t.titulo) : tipo && t.tipo !== tipo) return false;
      if (!q) return true;
      return [t.titulo, ...t.da.map((x) => x.n), ...t.pide.map((x) => x.n), ...t.planos].some((s) => norm(s).includes(q));
    });
    $('wk-cuenta').textContent = `${lista.length} trato${lista.length === 1 ? '' : 's'}${q ? ' con "' + $('wk-q').value.trim() + '"' : ''}`;
    $('wk-tratos').innerHTML = lista.length ? lista.map(tarjeta).join('') : (tipo === 'mios' ? '' : '<div class="vacio"><div class="emoji">🦎</div>No hay tratos con eso. Prueba con otra palabra.</div>');
    miLista();
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-buscar]');
    if (b) { $('wk-q').value = b.dataset.buscar; elegir(''); window.scrollTo({ top: $('wk-q').getBoundingClientRect().top + scrollY - 90, behavior: 'smooth' }); }
    const p = e.target.closest('#wk-tipos button');
    if (p) elegir(p.dataset.tipo);
  });
  document.addEventListener('change', (e) => {
    const c = e.target.closest('[data-marcar]');
    if (!c) return;
    if (c.checked) mios.add(c.dataset.marcar); else mios.delete(c.dataset.marcar);
    guardar();
    c.closest('.wk-trato').classList.toggle('marcado', c.checked);
    if (tipo === 'mios') pintar();
  });
  function elegir(t) {
    tipo = t;
    document.querySelectorAll('#wk-tipos button').forEach((x) => x.classList.toggle('activa', x.dataset.tipo === t));
    pintar();
  }

  Ignis.cargando($('wk-tratos'), 'Cargando los tratos de Wikelo…');
  Ignis.datos('wikelo').then((d) => {
    D = d;
    $('version').innerHTML = `Datos del parche <b>${esc(d.version.split('-')[0])}</b>`;
    $('wk-estaciones').innerHTML = d.estaciones.map((s) => `<li>${esc(s.replace('Wikelo Emporium ', ''))}</li>`).join('');
    $('wk-niveles').innerHTML = d.niveles.map(([n, t]) => `<li><b>${esc(t)}</b>: desde ${n} puntos</li>`).join('');
    const q = new URLSearchParams(location.search).get('q');
    if (q) $('wk-q').value = q;
    $('wk-q').addEventListener('input', pintar);
    pintar();
  }).catch((e) => Ignis.error($('wk-tratos'), e));
})();
