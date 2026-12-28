// Misiones (pestaña de crafteo.html): todas las del juego con filtros (sistema, facción, tipo, legalidad, blueprint, rango, enemigos)
const TMIS={Mercenary:'Mercenario','Bounty Hunter':'Cazarrecompensas','Ship Mining':'Minería con nave','Hand Mining':'Minería a mano','Ground Vehicle Mining':'Minería con ROC',Refueling:'Reabastecimiento',Salvage:'Recuperación',Delivery:'Reparto',Courier:'Mensajería',Hauling:'Transporte de carga','Hauling - Interstellar':'Transporte interestelar','Hauling - Planetary':'Transporte planetario','Hauling - Local':'Transporte local','Hauling - Stellar':'Transporte estelar',Collection:'Recolección',Investigation:'Investigación',Priority:'Prioritaria',Maintenance:'Mantenimiento','PvP Missions':'Contra jugadores',local:'Local'}; // 🇲🇽 tipos de misión (igual que el Overlay)
// y orden por paga, reputación o rango. Las rivalidades entre facciones las anota la Orden en el panel
// (ajustes.js → rivalidades), porque el juego no las publica.
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const norm = (s) => Ignis.normalizar(String(s ?? ''));
  const num = (n) => Number(n || 0).toLocaleString('es-MX');
  const POR_PAGINA = 60;
  const CONTRA = { criminal: '🏴‍☠️ Criminales', ninetails: '🦊 Nine Tails', xenothreat: '☢️ XenoThreat', vanduul: '👽 Vanduul', uee: '🎖️ Armada UEE', security: '🛡️ Seguridad', advocacy: '⚖️ Advocacy', civilian: '🧑‍🚀 Civiles', unmanned: '🤖 Drones' };
  const CAT = { career: '', story: '📖 Historia', event: '🎉 Evento' };
  let D = null;
  let mostrar = POR_PAGINA;
  const campos = ['q', 'sistema', 'faccion', 'mi-rango', 'tipo', 'cat', 'contra', 'legal', 'orden'];
  const marcas = ['conbp', 'darep', 'sinrango', 'comp', 'naves'];

  // Rivales: los que dice el juego (pestaña de reputación del mobiGlas) y los que anota la Orden en el panel
  // (ajustes.js → rivalidades: [{ a: 'Headhunters', b: 'XenoThreat', nota: '' }])
  const rivales = (nombre) => {
    const n = norm(nombre);
    const delJuego = (D.facciones.find((f) => norm(f.n) === n)?.rivales || []).map((con) => ({ con, nota: '', juego: true }));
    const lista = Array.isArray(window.AJUSTES?.rivalidades) ? window.AJUSTES.rivalidades : [];
    const deLaOrden = lista.filter((r) => r && (norm(r.a) === n || norm(r.b) === n)).map((r) => ({ con: norm(r.a) === n ? r.b : r.a, nota: r.nota || '' }))
      .filter((r) => !delJuego.some((x) => norm(x.con) === norm(r.con)));
    return [...delJuego, ...deLaOrden];
  };
  const aliados = (nombre) => D.facciones.find((f) => norm(f.n) === norm(nombre))?.aliados || [];
  const fac = (i) => D.facciones[i] || { n: '¿?', legal: null };
  const legalChip = (f) => (f.legal === true ? '<span class="chip bien">⚖️ Legal</span>' : f.legal === false ? '<span class="chip mal">⚖️ Ilegal</span>' : '');
  const repTotal = (m) => m.rep.reduce((s, r) => s + r[2], 0);

  function tarjeta(m, completa) {
    const todo = completa === true; // .map(tarjeta) manda el índice como segundo dato
    const f = fac(m.f);
    const chips = [
      ...m.sis.map((s) => `<span class="chip">🌌 ${esc(s)}</span>`),
      `<span class="chip">🧭 ${esc(TMIS[m.tipo] || m.tipo)}</span>`,
      m.il ? '<span class="chip mal">🚨 ILEGAL</span>' : '',
      CAT[m.cat] ? `<span class="chip">${CAT[m.cat]}</span>` : '',
      m.una ? '<span class="chip">1️⃣ Solo una vez</span>' : '',
      m.cad ? '<span class="chip">🔗 En cadena</span>' : '',
      m.comp ? '<span class="chip">👥 Compartible</span>' : '<span class="chip">👤 Solo tú</span>',
      m.bps.length ? '<span class="chip bien">📐 Blueprint</span>' : '',
    ].join('');
    const filas = [
      `<li><span>💰 Paga</span><b class="ms-paga">${m.paga ? num(m.paga) + ' aUEC' : 'Variable'}</b></li>`,
      m.entrada ? `<li><span>🎟️ Entrada</span><b>${num(m.entrada)} aUEC</b></li>` : '',
      ...m.rep.map(([i, e, n]) => `<li><span>⭐ ${esc(e)} con ${esc(fac(i).n)}</span><b class="ms-rep">${n > 0 ? '+' : ''}${num(n)}</b></li>`),
      m.req ? `<li><span>🔒 Necesitas</span><b>${esc(m.req.r)} (${num(m.req.n)})${m.req.f !== m.f ? ` con ${esc(fac(m.req.f).n)}` : ''}</b></li>` : '<li><span>🔓 Rango</span><b>No pide</b></li>',
      m.tope ? `<li><span>⏏️ Deja de salir en</span><b>${esc(m.tope)}</b></li>` : '',
      m.contra.length ? `<li><span>⚔️ Peleas contra</span><b>${m.contra.map((c) => CONTRA[c] || esc(c)).join(', ')}</b></li>` : '',
      m.min ? `<li><span>⏱️ Tiempo</span><b>${m.min} min</b></li>` : '',
    ].join('');
    const riv = rivales(f.n);
    return `<article class="tarjeta ms-mision">
      <h3>${esc(m.t)}${m.en ? ` <small class="ms-en">${esc(m.en)}</small>` : ''}</h3>
      <p class="ms-quien">🏢 <button type="button" data-faccion="${m.f}">${esc(f.n)}</button> ${legalChip(f)}</p>
      <div class="chips">${chips}</div>
      <ul class="ms-datos">${filas}</ul>
      ${todo ? '<div class="ms-desc" data-desc></div>' : `<button type="button" class="boton secundario chico ms-ver" data-ver-mision="${D.misiones.indexOf(m)}">📖 Ver la misión completa</button>`}
      ${riv.length ? `<p class="ms-aviso">⚔️ Rivales de ${esc(f.n)}: ${riv.map((r) => esc(r.con)).join(', ')}</p>` : ''}
      ${m.bps.length ? `<h4>📐 Puede darte <small title="El % es la probabilidad de cada plano dentro de los premios de la misión, según los datos de SCMDB. Terminar la misión no garantiza un plano." style="font-weight:400;color:var(--suave)">· posible, no garantizado</small></h4><ul class="ms-bps">${m.bps.slice(0, todo ? 99 : 6).map(([n, p]) => `<li><a href="crafteo.html?bp=${encodeURIComponent(n)}">${esc(n)}</a><span>🎲 ${Math.round(p * 1000) / 10} %</span></li>`).join('')}${!todo && m.bps.length > 6 ? `<li><span>…y ${m.bps.length - 6} más</span></li>` : ''}</ul>` : ''}
    </article>`;
  }

  // 📖 La misión completa en una ventana: todo lo de la tarjeta, todos los planos y la descripción de nuestra traducción
  let DESC = null;
  async function verMision(i) {
    const m = D.misiones[i]; if (!m) return;
    let dlg = document.getElementById('ms-dialogo');
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'ms-dialogo'; dlg.className = 'ms-dialogo'; document.body.append(dlg); dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-cerrar]')) dlg.close(); }); }
    dlg.innerHTML = `<button type="button" class="ms-cerrar" data-cerrar aria-label="Cerrar">✕</button>${tarjeta(m, true)}`;
    dlg.showModal();
    const caja = dlg.querySelector('[data-desc]');
    caja.innerHTML = '<p class="nota">Cargando la descripción…</p>';
    DESC ??= await Ignis.datos('misiones-desc').catch(() => ({ d: {} }));
    const t = DESC.d?.[i];
    caja.innerHTML = t ? `<h4>📖 Lo que dice el contrato</h4><p class="ms-desc-t">${esc(t).replace(/\n/g, '<br>')}</p><p class="nota">Texto de nuestra traducción de fans (no oficial). «(lugar)» y «(destino)» los pone el juego según tu contrato.</p>` : '<p class="nota">Esta misión no trae descripción en nuestros datos (el juego la arma al ofrecerla).</p>';
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-ver-mision]'); if (b) verMision(Number(b.dataset.verMision)); });

  function valores() {
    const v = {};
    for (const c of campos) v[c] = $('ms-' + c).value;
    for (const c of marcas) v[c] = $('ms-' + c).checked;
    return v;
  }

  function filtrar(v) {
    const q = norm(v.q).trim();
    const faccion = v.faccion === '' ? null : Number(v.faccion);
    const miRango = v['mi-rango'] === '' ? null : Number(v['mi-rango']);
    let lista = D.misiones.filter((m) => {
      if (v.sistema && !m.sis.includes(v.sistema)) return false;
      if (faccion != null && m.f !== faccion && !m.rep.some((r) => r[0] === faccion)) return false;
      if (miRango != null && m.req && m.req.f === faccion && m.req.n > miRango) return false;
      if (v.tipo && m.tipo !== v.tipo) return false;
      if (v.cat && m.cat !== v.cat) return false;
      if (v.contra && !m.contra.includes(v.contra)) return false;
      if (v.legal === 'legal' && m.il) return false;
      if (v.legal === 'ilegal' && !m.il) return false;
      if (v.conbp && !m.bps.length) return false;
      if (v.darep && !m.rep.length) return false;
      if (v.sinrango && m.req) return false;
      if (v.comp && !m.comp) return false;
      if (v.naves && !m.contra.length) return false;
      if (q && !m._q.includes(q)) return false;
      return true;
    });
    const orden = {
      paga: (a, b) => b.paga - a.paga,
      rep: (a, b) => repTotal(b) - repTotal(a) || b.paga - a.paga,
      rango: (a, b) => (a.req?.n ?? 0) - (b.req?.n ?? 0) || b.paga - a.paga,
      nombre: (a, b) => a.t.localeCompare(b.t),
    }[v.orden] || (() => 0);
    lista = lista.slice().sort(orden);
    return lista;
  }

  function infoFaccion(i) {
    const caja = $('ms-faccion-info');
    if (i == null) { caja.innerHTML = ''; return; }
    const f = fac(i);
    const suyas = D.misiones.filter((m) => m.f === i);
    const conRep = D.misiones.filter((m) => m.f !== i && m.rep.some((r) => r[0] === i)).length;
    const riv = rivales(f.n);
    const ali = aliados(f.n);
    const juego = riv.filter((r) => r.juego), orden = riv.filter((r) => !r.juego);
    caja.innerHTML = `<div class="tarjeta ms-faccion">
      <h3>🏢 ${esc(f.n)} ${legalChip(f)}</h3>
      <p>${suyas.length} misiones suyas${conRep ? ` · ${conRep} de otras facciones también te dan reputación con ${esc(f.n)}` : ''}.</p>
      ${ali.length ? `<p class="ms-aliados">🤝 Aliados según el juego: ${ali.map(esc).join(', ')}</p>` : ''}
      ${juego.length ? `<p class="ms-aviso">⚔️ Rivales según el juego: ${juego.map((r) => esc(r.con)).join(', ')}</p>` : ''}
      ${orden.length ? `<p class="ms-aviso">⚠️ Rivales que anotó la Orden: ${orden.map((r) => esc(r.con) + (r.nota ? ` (${esc(r.nota)})` : '')).join(', ')}</p>` : ''}
      ${!ali.length && !riv.length ? '<p>El juego no dice aliados ni rivales de esta facción.</p>' : ''}
    </div>`;
  }

  // 📈 ¿Cuántas misiones me faltan para subir de rango? Con la facción y "Mi rango" elegidos.
  // Los rangos salen de lo que piden las misiones (req) y el avance de la barra lo pone el jugador (el juego no muestra el número).
  function subirRango() {
    const caja = $('ms-subir');
    const i = $('ms-faccion').value === '' ? null : Number($('ms-faccion').value);
    const cur = $('ms-mi-rango').value === '' ? null : Number($('ms-mi-rango').value);
    if (i == null || cur == null) { caja.innerHTML = ''; return; }
    const rangos = new Map(); // n → { r, e }
    for (const m of D.misiones) if (m.req && m.req.f === i && !rangos.has(m.req.n)) rangos.set(m.req.n, { r: m.req.r, e: m.req.e });
    const orden = [...rangos].sort((a, b) => a[0] - b[0]);
    const sig = orden.find(([n]) => n > cur);
    const pctBarra = Number(document.getElementById('ms-avance')?.value || 0);
    if (!sig) { caja.innerHTML = `<div class="ms-subir"><h3>📈 ¿Cuánto me falta?</h3><p>🏆 Ya tienes el rango más alto que piden las misiones de esta facción.</p></div>`; return; }
    const [nSig, { r: rSig, e: esc0 }] = sig;
    const actual = cur + (nSig - cur) * pctBarra / 100;
    const faltan = Math.max(0, nSig - actual);
    const nDe = (nombre) => orden.find(([, x]) => x.r === nombre)?.[0];
    const opciones = D.misiones.map((m) => {
      if (m.f !== i && !m.rep.some(([f]) => f === i)) return null;
      if (m.req && m.req.f === i && m.req.n > cur) return null; // todavía no te la dan
      if (m.tope && (nDe(m.tope) ?? Infinity) <= cur) return null; // ya no da reputación a tu rango
      const gana = m.rep.filter(([f, e]) => f === i && e === esc0).reduce((t, x) => t + x[2], 0);
      return gana > 0 ? { m, gana, veces: Math.ceil(faltan / gana) } : null;
    }).filter(Boolean).sort((a, b) => a.veces - b.veces || b.m.paga - a.m.paga);
    const vistas = new Set(), mejores = [];
    for (const x of opciones) { if (vistas.has(x.m.t)) continue; vistas.add(x.m.t); mejores.push(x); if (mejores.length >= 5) break; }
    const rActual = cur === 0 ? 'Recién empiezo' : rangos.get(cur)?.r || '';
    caja.innerHTML = `<div class="ms-subir"><h3>📈 ¿Cuánto me falta para <b>${esc(rSig)}</b>?</h3>
      <label class="ms-avance"><span>Tu barra de <b>${esc(rActual)}</b> en el juego va al <b id="ms-avance-v">${pctBarra}</b> %</span><input type="range" id="ms-avance" min="0" max="95" step="5" value="${pctBarra}"></label>
      <p>Te faltan <b>${num(Math.round(faltan))}</b> de ${esc(esc0.toLowerCase())} (de ${num(cur)} a ${num(nSig)}).</p>
      ${mejores.length ? `<ol class="ms-subir-l">${mejores.map((x) => `<li><b>${num(x.veces)} ×</b> ${esc(x.m.t)} <small>· +${num(x.gana)} c/u · ${num(x.m.paga)} aUEC${x.m.sis?.length ? ' · ' + esc(x.m.sis.join(', ')) : ''}</small></li>`).join('')}</ol>
        <p class="nota">Las que menos veces hay que hacer primero. Cuenta solo la reputación de esta facción en "${esc(esc0)}"; algunas misiones también dan de otros gremios.</p>` : '<p class="nota">No encontré misiones de tu rango que den esta reputación.</p>'}</div>`;
  }

  function rangosDe(i) {
    const sel = $('ms-mi-rango');
    const l = $('ms-mi-rango-l');
    sel.innerHTML = '<option value="">Cualquiera</option>';
    if (i == null) { l.classList.add('oculto'); return; }
    const vistos = new Map();
    for (const m of D.misiones) if (m.req && m.req.f === i && !vistos.has(m.req.n)) vistos.set(m.req.n, m.req.r);
    if (!vistos.size) { l.classList.add('oculto'); return; }
    sel.innerHTML += `<option value="0">Recién empiezo (0)</option>` + [...vistos].sort((a, b) => a[0] - b[0]).map(([n, r]) => `<option value="${n}">${esc(r)} (${num(n)})</option>`).join('');
    l.classList.remove('oculto');
  }

  function pintar() {
    const v = valores();
    const lista = filtrar(v);
    $('ms-cuenta').textContent = `${num(lista.length)} de ${num(D.misiones.length)} misiones`;
    $('ms-lista').innerHTML = lista.length
      ? lista.slice(0, mostrar).map(tarjeta).join('')
      : '<div class="vacio" style="grid-column:1/-1"><div class="emoji">🎯</div>No hay misiones con esos filtros. Prueba quitando alguno.</div>';
    const mas = $('ms-mas');
    mas.classList.toggle('oculto', lista.length <= mostrar);
    mas.textContent = `Ver más (${num(lista.length - mostrar)} más)`;
    // Guardar los filtros en el enlace, para compartirlo
    const p = new URLSearchParams();
    for (const c of campos) if (v[c] && !(c === 'orden' && v[c] === 'paga')) p.set(c, v[c]);
    for (const c of marcas) if (v[c]) p.set(c, '1');
    if (location.hash === '#misiones') history.replaceState(null, '', (p.toString() ? `?${p}` : location.pathname) + '#misiones');
  }

  function opciones(id, lista) {
    $(id).innerHTML += lista.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
  }

  let listo = null;
  function iniciar() {
  if (listo) return listo;
  if (window.matchMedia('(max-width: 700px)').matches) $('ms-ayuda').open = false;
  Ignis.cargando?.($('ms-lista'), 'Cargando misiones…');
  return (listo = Ignis.datos('misiones').then((d) => {
    D = d;
    $('version').textContent = `Parche ${String(d.version).split('-')[0]}`;
    for (const m of D.misiones) { // 🇲🇽 título y rango con NUESTRA traducción; el inglés queda en chiquito para quien juega sin ella
      if (m.te && !m.en) { m.en = m.t; m.t = m.te; }
      if (m.req?.re && !m.req.en) { m.req.en = m.req.r; m.req.r = m.req.re; }
      if (m.topeEs && !m.topeEn) { m.topeEn = m.tope; m.tope = m.topeEs; }
    }
    for (const m of D.misiones) m._q = norm([m.t, m.en || '', m.req?.en || '', fac(m.f).n, m.tipo, ...m.bps.map((b) => b[0]), ...m.rep.map((r) => fac(r[0]).n)].join(' '));
    opciones('ms-sistema', [...new Set(D.misiones.flatMap((m) => m.sis))].sort().map((s) => [s, s]));
    const cuenta = new Map();
    for (const m of D.misiones) cuenta.set(m.f, (cuenta.get(m.f) || 0) + 1);
    opciones('ms-faccion', D.facciones.map((f, i) => [i, `${f.n} (${cuenta.get(i) || 0})`]).filter(([i]) => cuenta.get(i)).sort((a, b) => a[1].localeCompare(b[1])));
    opciones('ms-tipo', [...new Set(D.misiones.map((m) => m.tipo))].map((t) => [t, TMIS[t] || t]).sort((a, b) => a[1].localeCompare(b[1])));
    opciones('ms-contra', Object.keys(CONTRA).filter((c) => D.misiones.some((m) => m.contra.includes(c))).map((c) => [c, CONTRA[c]]));

    // Filtros que vienen en el enlace
    const p = new URLSearchParams(location.search);
    if (p.get('faccion') && !/^\d+$/.test(p.get('faccion'))) { // ?faccion=Headhunters
      const i = D.facciones.findIndex((f) => norm(f.n) === norm(p.get('faccion')));
      if (i >= 0) p.set('faccion', String(i));
    }
    for (const c of campos) if (p.get(c) != null && c !== 'mi-rango') $('ms-' + c).value = p.get(c);
    for (const c of marcas) $('ms-' + c).checked = p.get(c) === '1';
    const fi = $('ms-faccion').value === '' ? null : Number($('ms-faccion').value);
    rangosDe(fi);
    if (p.get('mi-rango') != null) $('ms-mi-rango').value = p.get('mi-rango');
    infoFaccion(fi);
    pintar();

    const cambio = () => { mostrar = POR_PAGINA; pintar(); subirRango(); };
    document.addEventListener('input', (e) => { if (e.target.id === 'ms-avance') { $('ms-avance-v').textContent = e.target.value; } });
    document.addEventListener('change', (e) => { if (e.target.id === 'ms-avance') { subirRango(); document.getElementById('ms-avance')?.focus(); } });
    $('ms-faccion').addEventListener('change', () => { const i = $('ms-faccion').value === '' ? null : Number($('ms-faccion').value); rangosDe(i); infoFaccion(i); subirRango(); });
    for (const c of campos) $('ms-' + c).addEventListener(c === 'q' ? 'input' : 'change', cambio);
    for (const c of marcas) $('ms-' + c).addEventListener('change', cambio);
    $('ms-mas').addEventListener('click', () => { mostrar += POR_PAGINA; pintar(); });
    $('ms-limpiar').addEventListener('click', () => {
      for (const c of campos) $('ms-' + c).value = c === 'orden' ? 'paga' : '';
      for (const c of marcas) $('ms-' + c).checked = false;
      rangosDe(null); infoFaccion(null); cambio();
    });
    $('ms-lista').addEventListener('click', (e) => {
      const b = e.target.closest('[data-faccion]');
      if (!b) return;
      $('ms-faccion').value = b.dataset.faccion;
      $('ms-faccion').dispatchEvent(new Event('change'));
      cambio();
      window.scrollTo({ top: $('ms-faccion').getBoundingClientRect().top + scrollY - 120, behavior: 'smooth' });
    });
  }).catch((e) => Ignis.error($('ms-lista'), e)));
  }
  window.IgnisMisiones = {
    iniciar,
    buscar: (texto) => iniciar().then(() => { for (const c of campos) $('ms-' + c).value = c === 'orden' ? 'paga' : ''; for (const c of marcas) $('ms-' + c).checked = false; rangosDe(null); infoFaccion(null); $('ms-q').value = texto; mostrar = POR_PAGINA; pintar(); }),
  };
  // Si se abre directo en la pestaña de misiones
  if (location.hash === '#misiones') iniciar();
})();
