// 🎓 Academia: lee datos/academia.json y muestra cada categoría con sus guías (o "Próximamente")
// y los enlaces a las herramientas de la web que ya existen.
const { esc } = Ignis;
const NIVEL = { Novato: '🟢', Intermedio: '🟡', Avanzado: '🔴' };
// 🧭 Rutas de aprendizaje (26 de diciembre de 2026): objetivos que marcas tú. El avance se guarda solo en este
// navegador: no da experiencia ni fichas, no se envía a ningún lado y no se marca solo por abrir la página.
const CLAVE = 'academia-progreso';
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } };
const guardarP = (p) => { try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch {} };
let RUTAS = [];
function pintarRutas() {
  const caja = document.getElementById('ac-rutas'); if (!caja || !RUTAS.length) return;
  const p = leer();
  caja.innerHTML = `<h2>🧭 Rutas de aprendizaje</h2>
    <p class="nota">Marca cada paso cuando lo hagas en el juego. Tu avance se guarda solo en este navegador: no da experiencia ni fichas.</p>
    <div class="ac-rutas">${RUTAS.map((r) => {
      const hechos = r.objetivos.filter((o) => p[r.id]?.[o.id]).length, n = r.objetivos.length;
      return `<section class="tarjeta ac-ruta" aria-labelledby="ruta-${esc(r.id)}">
        <h3 id="ruta-${esc(r.id)}">${esc(r.emoji)} ${esc(r.titulo)} <small>${hechos} de ${n}${hechos === n ? ' · ✅ completa' : ''}</small></h3>
        <div class="ac-barra" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${hechos}" aria-label="Avance de ${esc(r.titulo)}"><i style="width:${(hechos / n) * 100}%"></i></div>
        <ol class="ac-obj">${r.objetivos.map((o) => { const ok = !!p[r.id]?.[o.id]; return `<li class="${ok ? 'ok' : ''}">
          <button type="button" class="ac-marca" data-ruta="${esc(r.id)}" data-obj="${esc(o.id)}" aria-pressed="${ok}" aria-label="${ok ? 'Hecho' : 'Pendiente'}: ${esc(o.t)}">${ok ? '✔' : ''}</button>
          <div><b>${esc(o.t)}</b><small>${esc(o.ayuda || '')}</small>${o.url ? `<a href="${esc(o.url)}">Abrir la herramienta →</a>` : ''}</div></li>`; }).join('')}</ol>
        <p class="ac-ruta-acc">${r.guia ? `<a class="boton secundario chico" href="${esc(r.guia)}">📘 Leer la guía</a>` : ''}${hechos ? `<button type="button" class="boton secundario chico" data-reiniciar="${esc(r.id)}">↺ Empezar de nuevo</button>` : ''}</p>
      </section>`; }).join('')}</div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-obj],[data-reiniciar]'); if (!b) return;
  const p = leer();
  if (b.dataset.reiniciar) { if (!confirm('¿Borrar el avance de esta ruta en este navegador?')) return; delete p[b.dataset.reiniciar]; }
  else { const r = (p[b.dataset.ruta] ||= {}); if (r[b.dataset.obj]) delete r[b.dataset.obj]; else r[b.dataset.obj] = new Date().toISOString().slice(0, 10); }
  guardarP(p); pintarRutas();
  document.querySelector(b.dataset.obj ? `[data-ruta="${b.dataset.ruta}"][data-obj="${b.dataset.obj}"]` : `#ruta-${b.dataset.reiniciar}`)?.focus?.();
});
Ignis.datos('academia').then((d) => {
  RUTAS = d.rutas ?? [];
  pintarRutas();
  const cats = d.categorias ?? [];
  document.getElementById('ac-indice').innerHTML = cats.map((c) => `<a class="chip" href="#${esc(c.id)}">${esc(c.emoji)} ${esc(c.titulo)}${c.guias?.length ? ` · ${c.guias.length}` : ''}</a>`).join('');
  document.getElementById('ac-lista').innerHTML = cats.map((c) => `
    <section class="tarjeta ac-cat" id="${esc(c.id)}">
      <h2>${esc(c.emoji)} ${esc(c.titulo)}</h2>
      <p>${esc(c.descripcion)}</p>
      ${c.guias?.length
        ? `<ul class="ac-guias">${c.guias.map((g) => `<li><a href="${esc(g.url)}">${g.nivel ? `${NIVEL[g.nivel] ?? '📘'} ` : '📘 '}<b>${esc(g.titulo)}</b>${g.resumen ? `<small>${esc(g.nivel ? `${g.nivel} · ` : '')}${esc(g.resumen)}</small>` : ''}</a></li>`).join('')}</ul>`
        : '<p class="ac-pronto">📚 Guías próximamente</p>'}
      ${c.herramientas?.length ? `<div class="ac-herr">${c.herramientas.map(([url, t]) => `<a class="chip" href="${esc(url)}">${esc(t)}</a>`).join('')}</div>` : ''}
    </section>`).join('');
  // Si llegaste con #categoría, baja a ella cuando ya existe
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}).catch(() => {
  document.getElementById('ac-lista').innerHTML = '<div class="vacio"><div class="emoji">🎓</div>No pude cargar la Academia. Recarga la página.</div>';
});
