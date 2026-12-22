// 🎓 Academia: lee datos/academia.json y muestra cada categoría con sus guías (o "Próximamente")
// y los enlaces a las herramientas de la web que ya existen.
const { esc } = Ignis;
const NIVEL = { Novato: '🟢', Intermedio: '🟡', Avanzado: '🔴' };
Ignis.datos('academia').then((d) => {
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
