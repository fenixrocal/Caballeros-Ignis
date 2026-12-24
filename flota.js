// 🛸 Flota de la Orden: galería de todas las naves por fabricante, en holograma o en foto.
// Idea y primera versión del dueño (hecha con ChatGPT, "Visor Ignis"); integrada y mejorada para la web.
// Lee la colección Flota de datos/cartas.json (tools/exportar-flota.js + exportar-cartas.js del bot).
// Imágenes oficiales de RSI enlazadas (no copiadas) y logos de fabricantes del Fan Kit de RSI, con su aviso.
// Se monta debajo de #r-nave en naves.html; al pulsar una nave abre su ficha (verNave de naves.js).
(async () => {
  const mount = document.getElementById('r-nave');
  if (!mount || document.getElementById('ignis-flota')) return;
  const LOGOS = {
    Aegis: 'aegis-dynamics-white', 'Anvil Aerospace': 'anvil-aerospace-white', Aopoa: 'aopoa-logo-main-light', Argo: 'argo-logo-main-light',
    Banu: 'banu-white', 'Consolidated Outland': 'consolidated-outland-white', Crusader: 'crusader-industries-white', Drake: 'drake-interplanetary-white',
    Esperia: 'esperia-white', 'Gatac Manufacture': 'gatac-logo-main-light', 'Kruger Intergalactic': 'kruger-intergalactic-white',
    MISC: 'misc-logo-secondarymark-white', 'Origin Jumpworks': 'origin-jumpworks-white', Roberts: 'rsi-white', Tumbril: 'tumbril-white',
  };
  const NOMBRE = { Roberts: 'Roberts Space Industries' };
  const RAREZA = { comun: ['Común', '#b9c2c9'], 'poco-comun': ['Poco común', '#5fd68a'], rara: ['Rara', '#5fb8ff'], epica: ['Épica', '#ff9d4d'], legendaria: ['Legendaria', '#ffd34d'] };
  const TAM = ['Mini', 'Pequeña', 'Mediana', 'Grande', 'Capital'];
  const MOD = 'flota-modo';

  const host = document.createElement('section');
  host.id = 'ignis-flota';
  host.setAttribute('aria-label', 'Flota por fabricante');
  mount.after(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
:host{display:block;min-width:0;margin:2rem 0 1rem;color:#f3ece6;font:inherit;--a:#ffab51;--t:#7fd1c7;--h:#5ff5ff}
*{box-sizing:border-box}button,input,select,a{font:inherit;color:inherit}
button,input,select{background:#1e1814;border:1px solid #6b5242;border-radius:10px;padding:.55rem .8rem;min-height:44px}
input,select{font-size:16px}button{cursor:pointer}
button:hover,button[aria-pressed=true],button:focus-visible{border-color:var(--a);color:var(--a);background:#302116;outline:none}
h2{margin:.2rem 0 1rem;font-size:clamp(1.5rem,3.5vw,2rem)}
.eti{color:var(--t);font:700 .75rem/1 ui-monospace,monospace;letter-spacing:.2em}
.fila{display:flex;gap:.5rem;align-items:center}
.marcas{display:flex;overflow-x:auto;gap:.6rem;scrollbar-width:thin;scrollbar-color:#94592a transparent;padding:.3rem 0 .7rem;flex:1;scroll-behavior:smooth}
.marcas button{flex:0 0 150px;font-size:.85rem;display:grid;align-content:center;justify-items:center;gap:.35rem;min-height:92px}
.marcas img{width:104px;height:42px;object-fit:contain}
.marcas .txt{height:42px;display:grid;place-items:center;font:800 1.05rem/1 system-ui;letter-spacing:.08em;text-transform:uppercase;color:#ddd}
.marcas small{color:#cdbfb2}
.herr{flex-wrap:wrap;margin:1rem 0}.herr input{flex:1 1 200px}
output{color:var(--t);margin-left:auto}
.rejilla{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(200px,100%),1fr));gap:1.1rem}
@media (max-width:560px){.rejilla{grid-template-columns:repeat(2,minmax(0,1fr));gap:.7rem}}
/* 🎴 Cada nave en el marco de su carta (img/cartas/marco-<rareza>.webp, 750 × 1050) */
.nave.marco{all:unset;box-sizing:border-box;position:relative;display:block;aspect-ratio:750/1050;cursor:pointer;container-type:inline-size;border-radius:4.5cqw;transition:transform .25s,filter .25s}
.nave.marco:hover,.nave.marco:focus-visible{transform:translateY(-4px);filter:drop-shadow(0 8px 18px #ff9d4d40)}
.nave.marco:focus-visible{outline:2px solid var(--a);outline-offset:3px}
.nave.marco .fondo{position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none}
.nave.marco figure{position:absolute;left:6.7%;top:16.6%;width:86.7%;height:43.8%;aspect-ratio:auto;z-index:1;border-radius:2cqw}
.nave.marco figure .mbtc{width:11cqw;height:11cqw;bottom:2cqw;right:2cqw}
.nave.marco .nm{position:absolute;left:8%;top:4.2%;width:62%;margin:0;z-index:3;font:800 6.6cqw/1.1 system-ui,sans-serif;color:#f3ece6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nave.marco .rol{position:absolute;left:8%;top:11.2%;width:62%;margin:0;z-index:3;font:500 4.2cqw/1.1 system-ui,sans-serif;color:#cdbfb2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nave.marco .gema{top:4.6%;left:auto;right:6.5%;font-size:3.6cqw;padding:1.2cqw 2cqw}
.nave.marco .dts{position:absolute;left:6.7%;width:86.6%;top:63.6%;height:11.4%;z-index:3;display:grid;grid-template-columns:repeat(3,1fr);align-items:center;text-align:center}
.nave.marco .dts span{display:grid;gap:.6cqw;font:800 5.2cqw/1 system-ui,sans-serif;color:#f3ece6;margin:0}
.nave.marco .dts small{font:700 3cqw/1 system-ui,sans-serif;letter-spacing:.12em;color:#cdbfb2;text-transform:uppercase}
.nave.marco .fab{position:absolute;left:8%;right:8%;top:87%;margin:0;z-index:3;text-align:center;font:700 3.8cqw/1.1 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#e8d9c9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nave.marco .proc{position:absolute;left:8%;right:8%;top:78.5%;margin:0;z-index:3;text-align:center;font:500 3.8cqw/1.1 system-ui,sans-serif;color:#cdbfb2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nave{position:relative;text-align:left;overflow:hidden;padding:0 0 .8rem;width:100%;display:flex;flex-direction:column}
.nave b,.nave .sub{display:block;margin:.6rem .9rem 0}.nave .sub{font-size:.85rem;color:#cdbfb2;margin-top:.15rem}
.gema{position:absolute;top:.5rem;left:.5rem;z-index:3;font:700 .7rem/1 system-ui;padding:.3rem .5rem;border-radius:99px;background:#0b0907d9;border:1px solid currentColor}
figure{position:relative;margin:0;background:#09131b;overflow:hidden;aspect-ratio:16/9}
figure>img:first-child{display:block;width:100%;height:100%;object-fit:cover;transition:transform .35s,filter .35s}
figure .mbtc{position:absolute;bottom:6px;right:6px;width:38px;height:38px;object-fit:contain;filter:drop-shadow(0 1px 3px #000);z-index:3}
/* 🛸 Holograma: el mismo de las cartas Holo y del visor de la ficha */
.holo figure{background:radial-gradient(ellipse at 50% 85%,#0b4652,#02141a 72%)}
.holo figure>img:first-child{filter:grayscale(1) contrast(1.7) brightness(.62) sepia(1) hue-rotate(140deg) saturate(2.4) drop-shadow(0 0 8px var(--h));mix-blend-mode:screen;transform:scale(.92) translateY(-3%)}
.holo figure::before{content:"";position:absolute;left:50%;bottom:-38%;width:70%;aspect-ratio:1;transform:translateX(-50%) rotateX(74deg);border-radius:50%;
  border:2px solid #5ff5ff99;box-shadow:0 0 18px #5ff5ff88,inset 0 0 22px #5ff5ff66;z-index:1;pointer-events:none}
.holo figure::after{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;
  background:repeating-linear-gradient(0deg,#5ff5ff1f 0 2px,transparent 2px 6px),linear-gradient(to top,#5ff5ff33,transparent 55%)}
@media (prefers-reduced-motion:no-preference){
  .nave:hover figure>img:first-child{transform:scale(1.06)}
  .holo .nave:hover figure>img:first-child{transform:scale(.97) translateY(-5%)}
  .holo figure::after{animation:barrido 5s linear infinite}
  .holo figure>img:first-child{animation:flota 6s ease-in-out infinite,parpadeo 7s infinite}
  .holo figure{animation:encender .45s ease-out}
  @keyframes barrido{to{background-position:0 48px,0 0}}
  @keyframes flota{0%,100%{translate:0 0}50%{translate:0 -4px}}
  @keyframes parpadeo{0%,95%,100%{opacity:1}96%{opacity:.55}97%{opacity:.95}98%{opacity:.6}}
  @keyframes encender{from{clip-path:inset(49% 0)}to{clip-path:inset(0)}}
}
#mas{margin:1.2rem auto 0;display:block}#mas[hidden]{display:none}
.vacio{grid-column:1/-1;text-align:center;color:#cdbfb2;padding:2rem}
dialog{width:min(900px,94vw);background:#14110f;color:inherit;border:1px solid #94592a;border-radius:14px;padding:1rem}
dialog::backdrop{background:#050303da}dialog .fila{flex-wrap:wrap;justify-content:space-between}
dialog h2{margin:0}dialog figure{border-radius:10px;margin:.8rem 0}dialog p{margin:.3rem 0;color:#cdbfb2}
.acc{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.8rem}
.acc a{display:inline-flex;align-items:center;min-height:44px;padding:.5rem .9rem;border-radius:10px;border:1px solid #6b5242;text-decoration:none;color:var(--a)}
.acc a:hover{border-color:var(--a);background:#302116}
.pie{margin-top:1.2rem;color:#cdbfb2;font-size:.85rem}.pie a{color:var(--a)}
</style>
<span class="eti">CABALLEROS IGNIS / FLOTA</span><h2>🛸 Toda la flota, por fabricante</h2>
<div class="fila"><button class="ant" aria-label="Fabricantes anteriores">❮</button><div class="marcas" role="group" aria-label="Fabricante"></div><button class="sig" aria-label="Más fabricantes">❯</button></div>
<div class="fila herr">
  <input type="search" placeholder="Busca: Gladius, carga, minería…" aria-label="Buscar en la flota">
  <select class="tam" aria-label="Tamaño"><option value="">Todos los tamaños</option>${TAM.map((t) => `<option>${t}</option>`).join('')}<option value="Terrestre">🚙 Vehículos terrestres</option></select>
  <select class="rar" aria-label="Rareza de su carta"><option value="">Todas las rarezas</option>${Object.entries(RAREZA).map(([k, [t]]) => `<option value="${k}">${t}</option>`).join('')}</select>
  <button class="modo" aria-pressed="true">📷 Ver foto</button><output aria-live="polite">Cargando…</output>
</div>
<div class="rejilla"></div><button id="mas" hidden>Ver más naves</button>
<dialog aria-labelledby="dl-t"><div class="fila"><h2 id="dl-t"></h2><button class="cerrar" aria-label="Cerrar">✕</button></div><div class="foto"></div><p class="dl-sub"></p><p class="dl-datos"></p>
  <div class="acc"><button class="modo">📷 Ver foto</button><a class="dl-carta">🎴 Su carta holo</a><a class="dl-rsi" target="_blank" rel="noopener">Ficha oficial en RSI ↗</a></div></dialog>
<p class="pie">Imágenes oficiales de <a href="https://robertsspaceindustries.com/" target="_blank" rel="noopener">Roberts Space Industries</a> y logos del <a href="https://robertsspaceindustries.com/fankit" target="_blank" rel="noopener">Fan Kit de RSI</a> · © Cloud Imperium Rights LLC y Cloud Imperium Rights Ltd. · Made By The Community. Galería ideada por FenixRocal.</p>`;

  const $ = (s) => root.querySelector(s);
  const barra = $('.marcas'), rejilla = $('.rejilla'), dlg = $('dialog'), mas = $('#mas');
  let datos;
  try { datos = (await Ignis.datos('cartas')).cartas.filter((c) => c.col === 'flota'); } catch { $('output').textContent = 'No se pudo cargar la flota.'; return; }
  const marca = (c) => c.sub.split(' · ').at(-1);
  const norm = (s) => Ignis.normalizar(s || '');
  const tam = (c) => (c.datos?.find((d) => d[0] === 'Tamaño') || [])[1] || '';
  const img = (src, alt = '', clase = '') => { const i = new Image(); i.alt = alt; i.loading = 'lazy'; i.decoding = 'async'; i.referrerPolicy = 'no-referrer'; if (clase) i.className = clase; i.src = src; return i; };
  const seguroRsi = (u) => (/^https:\/\/robertsspaceindustries\.com\//.test(u || '') ? u : 'https://robertsspaceindustries.com/');
  const esRsi = (u) => /^https:\/\/media\.robertsspaceindustries\.com\//.test(u || '');

  function foto(c, grande = false) {
    const f = document.createElement('figure');
    const i = img(grande && esRsi(c.img_grande) ? c.img_grande : c.img, c.n);
    if (grande) i.onerror = () => { i.onerror = null; i.src = c.img; };
    f.append(i, img('img/marcas/madebythecommunity-white.webp', '', 'mbtc'));
    return f;
  }

  // Holograma por defecto (pedido del dueño: "que se vea como la tarjeta holo"); se recuerda la elección
  let holo = localStorage.getItem(MOD) !== 'foto';
  function aplicarModo() {
    for (const el of [rejilla, dlg]) el.classList.toggle('holo', holo);
    for (const b of root.querySelectorAll('.modo')) { b.setAttribute('aria-pressed', String(holo)); b.textContent = holo ? '📷 Ver foto' : '🛸 Holograma'; }
  }
  for (const b of root.querySelectorAll('.modo')) b.onclick = () => { holo = !holo; try { localStorage.setItem(MOD, holo ? 'holo' : 'foto'); } catch {} aplicarModo(); };
  aplicarModo();

  let activa = '', lista = [], i0 = 0;
  const cuenta = (m) => datos.filter((c) => !m || marca(c) === m).length;
  for (const m of ['', ...[...new Set(datos.map(marca))].sort((a, b) => cuenta(b) - cuenta(a))]) {
    const b = document.createElement('button');
    b.setAttribute('aria-pressed', 'false');
    if (LOGOS[m]) b.append(img(`img/marcas/${LOGOS[m]}.webp`, ''));
    else { const t = document.createElement('span'); t.className = 'txt'; t.textContent = m ? (NOMBRE[m] || m).split(' ')[0] : '✦ Todas'; b.append(t); }
    const s = document.createElement('small'); s.textContent = `${m ? NOMBRE[m] || m : 'Todos'} · ${cuenta(m)}`; b.append(s);
    b.onclick = () => { activa = m; for (const x of barra.children) x.setAttribute('aria-pressed', String(x === b)); reiniciar(); };
    barra.append(b);
  }
  $('.ant').onclick = () => barra.scrollBy(-330, 0);
  $('.sig').onclick = () => barra.scrollBy(330, 0);

  /** La nave de naves.js (UEX) que corresponde a la carta: mismo nombre, o "Fabricante + nombre" */
  function naveDe(c) {
    if (typeof N === 'undefined' || !N?.naves || typeof verNave !== 'function') return null;
    const n = norm(c.n);
    const igual = N.naves.filter((v) => [v.corto, v.nombre].some((t) => norm(t) === n));
    if (igual.length === 1) return igual[0];
    const fin = N.naves.filter((v) => norm(v.nombre).endsWith(' ' + n));
    return fin.length === 1 ? fin[0] : null;
  }
  function abrir(c) {
    const v = naveDe(c);
    if (v) { document.getElementById('q-nave').value = v.nombre; verNave(v); mount.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    // Sin ficha en UEX (o nombre ambiguo): foto grande, datos de la carta y enlaces
    $('#dl-t').textContent = c.n;
    $('.foto').replaceChildren(foto(c, true));
    $('.dl-sub').textContent = c.sub;
    $('.dl-datos').textContent = (c.datos || []).map((d) => `${d[0]}: ${d[1]}`).concat(c.proc ? [c.proc] : []).join(' · ');
    $('.dl-carta').href = `cartas.html?carta=${encodeURIComponent(c.id)}&variante=holo`;
    $('.dl-rsi').href = seguroRsi(c.url);
    dlg.showModal();
  }
  $('.cerrar').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  function siguientes() {
    for (const c of lista.slice(i0, i0 + 18)) {
      const b = document.createElement('button');
      b.className = 'nave marco';
      b.setAttribute('aria-label', `${c.n}, ${c.sub}`); b.title = c.n;
      const [rt, rc] = RAREZA[c.r] || ['', '#ccc'];
      const g = document.createElement('span'); g.className = 'gema'; g.style.color = rc; g.textContent = rt;
      const el = (tag, cls, txt) => { const x = document.createElement(tag); x.className = cls; if (txt != null) x.textContent = txt; return x; };
      const [rol, fab] = [c.sub.split(' · ')[0], marca(c)];
      const dts = el('div', 'dts');
      for (const [k, v] of (c.datos || []).slice(0, 3)) { const sp = el('span', ''); sp.append(el('small', '', k), document.createTextNode(v)); dts.append(sp); }
      b.append(foto(c), img(`img/cartas/marco-${RAREZA[c.r] ? c.r : 'comun'}.webp`, '', 'fondo'), g, el('p', 'nm', c.n), el('p', 'rol', rol), dts, el('p', 'proc', c.proc || ''), el('p', 'fab', NOMBRE[fab] || fab));
      b.onclick = () => abrir(c);
      rejilla.append(b);
      i0++;
    }
    mas.hidden = i0 >= lista.length;
  }
  function reiniciar() {
    const q = norm($('input').value), t = $('.tam').value, r = $('.rar').value;
    lista = datos.filter((c) => (!activa || marca(c) === activa) && (!t || tam(c) === t) && (!r || c.r === r) && (!q || norm(`${c.n} ${c.sub} ${c.proc || ''}`).includes(q))).sort((a, b) => a.n.localeCompare(b.n));
    $('output').textContent = `${lista.length} de ${datos.length} naves (las de la Ship Matrix de RSI; el Astillero también trae las variantes del juego)`;
    i0 = 0;
    rejilla.replaceChildren();
    if (!lista.length) rejilla.innerHTML = '<p class="vacio">Ninguna nave con esos filtros.</p>';
    siguientes();
  }
  mas.onclick = siguientes;
  $('input').oninput = reiniciar;
  $('.tam').onchange = reiniciar;
  $('.rar').onchange = reiniciar;
  barra.firstChild.click();
})();
