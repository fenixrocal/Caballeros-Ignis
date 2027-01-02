// ⛏️ Minería: minerales, mejor configuración y firmas (la misma lógica que /mineral y /firma de Ignis)
const { num, esc, normalizar } = Ignis;
const METODOS = {
  nave: { titulo: '🚀 Con nave', ayuda: 'Prospector, MOLE o Arrastra: rocas grandes en el espacio y en la superficie', calidad: 'shipmineables' },
  roc: { titulo: '🚙 Con ROC (o ATLS GEO)', ayuda: 'gemas medianas en la superficie de planetas y lunas', calidad: 'groundmineables' },
  mano: { titulo: '⛏️ A mano', ayuda: 'con la multiherramienta y su láser de minería, en cuevas y en el suelo', calidad: 'fpsmineables' },
};
const TIPO_LUGAR = { moon: 'luna', planet: 'planeta', belt: 'cinturón', lagrange: 'punto Lagrange', cluster: 'asteroides', cave: 'cueva', event: 'evento', special: 'especial' };
const RAREZA = { common: '⬜ Común', uncommon: '🟩 Poco común', rare: '🟦 Raro', epic: '🟪 Épico', legendary: '🟧 Legendario' };

/** Texto con **negritas**, _cursivas_ y líneas "-# nota" → HTML */
const md = (lineas) => lineas.filter((l) => l != null).map((l) => {
  if (l === '') return '<div style="height:.6rem"></div>';
  let h = esc(l).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|\s)_(.+?)_(?=\s|$|[.,)])/g, '$1<i>$2</i>');
  if (h.startsWith('-# ')) return `<p class="nota" style="margin:.2rem 0">${h.slice(3)}</p>`;
  return `<div style="margin:.15rem 0">${h}</div>`;
}).join('');

let D = null;

// ---------- Vista del mineral ----------
const rocasTexto = (p) => (p >= 0.995 ? 'todas las rocas' : `${p < 0.01 ? '<1' : num(p * 100)} % de las rocas`);
const lugarTexto = (r) => `${r.lugar}${TIPO_LUGAR[r.tipo] ? ` (${TIPO_LUGAR[r.tipo]})` : ''}`;
function bloquesDeLugares(lista, max = 4) {
  const bloques = [];
  for (const r of lista) {
    const clave = `${r.sistema}|${Math.round(r.rocas * 100)}|${Math.round(r.pct)}`;
    const b = bloques.find((x) => x.clave === clave);
    if (b) b.lugares.push(r); else bloques.push({ clave, lugares: [r], r });
  }
  return bloques.slice(0, max).map((b) => `<li><b>${esc(b.lugares.slice(0, 8).map(lugarTexto).join(', '))}${b.lugares.length > 8 ? ` y ${b.lugares.length - 8} más` : ''}</b> · ${esc(b.r.sistema)}<br><small>🪨 ${rocasTexto(b.r.rocas)} · ~${num(b.r.pct)} % de la roca es este mineral</small></li>`).join('');
}
function rangoCalidad(f, met) {
  const c = D.calidad?.[METODOS[met].calidad];
  const q = c?.[f.rareza]?.default ?? c?.elementOverrides?.[f.clave] ?? c?.default;
  return q ? `${num(q.min)}–${num(q.max)}` : null;
}

// 🧮 Calculadora de refinado: SCU en bruto × rendimiento del método (el que dice la terminal) × bonus de la refinería
function calcRefinado(f) {
  const refs = (f.refinerias ?? []).filter((r) => r.bonus);
  return `<form id="refi-calc" class="refi-calc" data-mineral="${esc(f.clave)}" onsubmit="return false">
    <h4>🧮 ¿Cuánto me queda al refinar?</h4>
    <div class="refi-campos"><label>SCU en bruto <input type="number" name="scu" min="0" step="1" value="${esc(localStorage.getItem('refi-scu') || '32')}" inputmode="decimal"></label>
    <label>Rendimiento del método (%) <input type="number" name="rend" min="1" max="100" step="1" value="${esc(localStorage.getItem('refi-rend') || '80')}" inputmode="decimal"></label>
    <label>Refinería <select name="ref"><option value="0">Otra (sin bonus)</option>${refs.map((r) => `<option value="${r.bonus}">${esc(r.nombre)} (${r.bonus > 0 ? '+' : ''}${num(r.bonus)} %)</option>`).join('')}</select></label></div>
    <output class="refi-res" aria-live="polite"></output>
    <p class="nota">El rendimiento cambia según el método que elijas: pon el que te muestra la terminal de refinería. El resultado es aproximado.</p></form>`;
}
document.addEventListener('input', (e) => {
  const fm = e.target.closest?.('#refi-calc'); if (!fm) return;
  const f = D.minerales.find((x) => x.clave === fm.dataset.mineral), v = (n) => Number(fm.elements[n].value) || 0;
  localStorage.setItem('refi-scu', fm.elements.scu.value); localStorage.setItem('refi-rend', fm.elements.rend.value);
  const ref = v('scu') * Math.min(100, v('rend')) / 100 * (1 + v('ref') / 100), pr = PRECIOS[f?.clave];
  fm.querySelector('.refi-res').innerHTML = `<span><small>Material refinado</small><b>${num(ref, 1)} SCU</b></span>${pr ? `<span><small>Valor al precio medio de venta</small><b>${num(Math.round(ref * pr))} aUEC</b><small>${num(pr)} aUEC/SCU · UEX</small></span>` : '<span><small>Precio</small><b>—</b><small>Sin precio de UEX todavía</small></span>'}`;
});
document.addEventListener('change', (e) => { if (e.target.closest?.('#refi-calc')) e.target.dispatchEvent(new Event('input', { bubbles: true })); });

function verMineral(f) {
  const salida = document.getElementById('r-mineral');
  const metodos = Object.entries(METODOS).filter(([m]) => f.lugares[m]?.length).map(([met, m]) => {
    const q = rangoCalidad(f, met);
    return `<div class="tarjeta"><h3>${m.titulo}</h3><p class="nota" style="margin-top:0">${m.ayuda}</p><ul class="lista-limpia">${bloquesDeLugares(f.lugares[met])}</ul>${q ? `<div class="chips"><span class="chip">⭐ Calidad <b>${q}</b> (de 1.000)</span></div>` : ''}</div>`;
  }).join('');
  const refs = (f.refinerias ?? []).filter((r) => r.bonus > 0);
  const peor = f.refinerias?.at(-1);
  const refinar = refs.length
    ? `<ul class="lista-limpia">${refs.slice(0, 6).map((r) => `<li><b>${esc(r.nombre)}</b>${r.nombre.includes(r.sistema) ? '' : ` (${esc(r.sistema)})`} <span class="chip bien">+${num(r.bonus)} %</span></li>`).join('')}</ul>${peor?.bonus < 0 ? `<p class="nota">Evita ${esc(peor.nombre)} (${esc(peor.sistema)}): ${num(peor.bonus)} %.</p>` : ''}`
    : `<p class="nota">${f.refinerias?.length ? 'Ninguna refinería da bonus para este mineral: refínalo en la que te quede más cerca.' : f.lugares.nave ? 'Sin datos de refinería para este mineral.' : 'No se refina: se vende o se usa tal cual.'}</p>`;
  salida.innerHTML = `
    <h2>⛏️ ${esc(f.nombre)}</h2>
    <div class="chips">${f.rareza ? `<span class="chip"><b>${RAREZA[f.rareza] ?? esc(f.rareza)}</b></span>` : ''}${f.firma ? `<span class="chip">📡 Firma (nave): <b>${num(f.firma)}</b></span>` : ''}${f.firmaSuelo && (f.lugares.roc || f.lugares.mano) ? `<span class="chip">📡 Firma (ROC/suelo): <b>${num(f.firmaSuelo)}</b></span>` : ''}
      <a class="chip" href="crafteo.html?material=${encodeURIComponent(f.material ?? f.nombre)}#materiales">📐 Qué puedo craftear</a></div>
    <div class="dos-columnas">${metodos}<div class="tarjeta"><h3>🏭 Dónde refinar</h3>${refinar}${f.refinerias?.length || f.lugares.nave ? calcRefinado(f) : ''}</div></div>
    <div class="tarjeta" id="config"></div>`;
  configuracion(f);
  document.querySelector('#refi-calc')?.dispatchEvent(new Event('input', { bubbles: true }));
  salida.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------- Mejor configuración ----------
const pesos = (roca = {}) => ({ pot: 1, res: 0.5 + Math.max(-0.4, roca.res ?? 0), inst: 0.05 + (roca.inst ?? 0) / 1000, ven: 0.05 + Math.max(0, roca.fino ?? 0) / 3 });
const puntos = (p, x, potencia) => p.pot * potencia - p.res * (x.res / 100) - p.inst * (x.inst / 100) + p.ven * (x.ven / 100);
const mejores = (lista, p, potencia, n) => [...lista].map((x) => ({ x, v: puntos(p, x, potencia(x)) })).sort((a, b) => b.v - a.v).slice(0, n).map((y) => y.x);
const dificultad = (r = {}) => (r.res > 0.6 || r.inst > 500 ? 'dificil' : r.res > 0.2 || r.inst > 150 ? 'media' : 'facil');
const efectoTexto = (x) => [x.res && `${x.res < 0 ? '🟢' : '🔴'} resistencia ${x.res > 0 ? '+' : ''}${num(x.res)} %`, x.inst && `${x.inst < 0 ? '🟢' : '🔴'} inestabilidad ${x.inst > 0 ? '+' : ''}${num(x.inst)} %`, x.ven && `${x.ven > 0 ? '🟢' : '🔴'} ventana ${x.ven > 0 ? '+' : ''}${num(x.ven)} %`].filter(Boolean).join(' · ');
const DECAE_POR_MASA = 0.2;
const cambio = (pct) => 1 + (pct ?? 0) / 100;
function alcance({ laser, cuantos = 1, pasivos = [], activo = null, gadget = null }, res) {
  const mods = pasivos.slice(0, laser.ranuras ?? 0);
  const mult = [...mods, activo].filter(Boolean).reduce((m, x) => m * (x.mult ?? 1), 1);
  const factor = [laser, ...mods, activo, gadget].filter(Boolean).reduce((f, x) => f * cambio(x.res), 1);
  const potencia = laser.pot * mult * cuantos;
  return { potencia, masa: Math.max(0, (potencia * (1 - res * factor)) / DECAE_POR_MASA), modulos: mods };
}
function veredicto(eq, op, roca, p) {
  const res = roca.res ?? 0;
  const base = { ...op, gadget: null, activo: null };
  const sin = alcance(base, res);
  const conActivo = op.activo ? alcance({ ...base, activo: op.activo }, res) : null;
  const opciones = eq.gadgets.map((g) => ({ g, a: alcance({ ...base, gadget: g }, res), aa: op.activo ? alcance({ ...base, gadget: g, activo: op.activo }, res) : null, v: puntos(p, g, 0) })).sort((x, y) => y.v - x.v);
  const masa = roca.masa;
  if (sin.masa >= masa * 1.1) {
    const g = opciones.find((o) => o.a.masa >= masa * 1.1);
    return { ok: '✅', txt: `la rompes${g ? ` · gadget: **${g.g.n}** para que sea más fácil de controlar` : ''}`, sobra: sin.masa > masa * 3 };
  }
  const conG = opciones.filter((o) => o.a.masa >= masa).sort((x, y) => y.v - x.v)[0];
  if (conG) return { ok: '🟡', txt: `solo con gadget: **${conG.g.n}** (sin él llegas hasta ${num(sin.masa)}, con él hasta ${num(conG.a.masa)})` };
  if (conActivo && conActivo.masa >= masa) return { ok: '🟡', txt: `con el módulo activo **${op.activo.n}** en el momento justo (llegas hasta ${num(conActivo.masa)})` };
  const todo = opciones.filter((o) => o.aa).sort((x, y) => y.aa.masa - x.aa.masa)[0];
  if (todo && todo.aa.masa >= masa) return { ok: '🟠', txt: `con todo: gadget **${todo.g.n}** + **${op.activo.n}** (llegas justo, hasta ${num(todo.aa.masa)})` };
  const tope = Math.max(sin.masa, ...opciones.map((o) => Math.max(o.a.masa, o.aa?.masa ?? 0)));
  return { ok: '❌', txt: `no llega ni con todo (hasta ${num(tope)}). Busca una roca más pequeña o que vengan más` };
}

function lineasConfiguracion(f, gente, medida) {
  const eq = D.equipo;
  const r = { ...(f.roca ?? {}), ...(medida.res != null ? { res: medida.res } : {}), ...(medida.inst != null ? { inst: medida.inst } : {}) };
  const p = pesos(r);
  const dif = dificultad(r);
  const partes = [];
  const pruebas = [];
  const pasivosRec = eq ? mejores(eq.modulos.filter((m) => !m.activo), p, (m) => (m.mult - 1) * 2, 2) : [];
  const activoRec = eq ? mejores(eq.modulos.filter((m) => m.activo), p, (m) => (m.mult - 1) * 2, 1)[0] : null;
  partes.push(
    `🪨 **${medida.res != null ? 'Tu roca' : 'El mineral'}:** resistencia **${num((r.res ?? 0) * 100)} %**${(r.res ?? 0) < 0 ? ' (ablanda la roca)' : ''} · inestabilidad **${num(r.inst ?? 0)}** · ventana ${r.fino > 1.5 ? '**muy estrecha**' : r.fino > 0.5 ? '**estrecha**' : 'normal'}${r.expl > 100 ? ' · ⚠️ **explota fuerte** si te pasas de carga' : ''}`,
    f.lugares.nave ? (dif === 'dificil' ? '-# Roca difícil: hace falta mucha potencia y bajar la resistencia. Mejor en grupo.' : dif === 'media' ? '-# Roca normal: cualquier nave de minería sirve con un buen láser.' : '-# Roca fácil: lo que importa es la potencia para ir rápido.') : null,
    '',
  );
  const naves = D.mineras ?? [];
  if (f.lugares.nave && eq) {
    const conLaseres = (activos) => { const k = Math.sqrt(3 / Math.max(1, activos)); return { ...p, res: p.res * k, ven: p.ven * k }; };
    const porTam = (t, pp) => mejores(eq.laseres.filter((l) => l.s === t), pp, (l) => l.pot / Math.max(...eq.laseres.filter((x) => x.s === t).map((x) => x.pot), 1), 2);
    const laserTxt = (l) => (l[0] ? `　🔫 Láser: **${l[0].n}** (${efectoTexto(l[0]) || 'sin modificadores'})${l[1] ? ` · o **${l[1].n}**` : ''}` : null);
    const naveTxt = (n) => `**${n.n}**${n.laseres[0].n ? ` (trae ${n.laseres[0].n.replace(' Mining Laser', '')})` : ''} · ${n.laseres.length} láser${n.laseres.length > 1 ? 'es' : ''} S${n.laseres[0].s} · 📦 ${num(n.mineral)} SCU de mineral`;
    const grupo = naves.filter((n) => n.tipo === 'nave' && n.laseres.length > 1);
    const solo = naves.filter((n) => n.tipo === 'nave' && n.laseres.length === 1);
    const mole = grupo[0];
    partes.push(`🚀 **CON NAVE** · ${gente === 1 ? '🧑 vas solo' : `👥 van ${gente}`}`);
    if (gente === 1) {
      if (solo.length) {
        const l = porTam(1, conLaseres(1));
        partes.push(`**A)** ${solo.map(naveTxt).join(' · ')}`, laserTxt(l));
        if (l[0]) pruebas.push({ etiqueta: `A) ${solo.map((n) => n.n.split(' ').slice(1).join(' ') || n.n).join('/')} + ${l[0].n.replace(' Mining Laser', '')}`, laser: l[0], cuantos: 1 });
      }
      if (mole) {
        const l = porTam(2, conLaseres(1));
        partes.push(`**B)** ${naveTxt(mole)}, **manejada por ti**: la estacionas junto a la roca y usas **1 de sus láseres S2**.`, laserTxt(l), '-# Un láser S2 tiene más potencia que uno S1 y la MOLE carga el triple, pero es más grande, más lenta y más cara.');
        if (l[0]) pruebas.push({ etiqueta: `B) MOLE, 1 láser + ${l[0].n.replace(' Mining Laser', '')}`, laser: l[0], cuantos: 1 });
      }
      if (dif === 'dificil') partes.push('-# Solo, esta roca cuesta: lleva el gadget y un módulo activo para el empujón final.');
    } else if (mole) {
      const activos = Math.min(mole.laseres.length, gente);
      const reparto = gente > mole.laseres.length ? `1 piloto + ${mole.laseres.length} en los láseres` : `estacionan y cada uno usa un láser (${activos} de ${mole.laseres.length})`;
      const l = porTam(2, conLaseres(activos));
      partes.push(`${naveTxt(mole)} · 👥 ${reparto}`, laserTxt(l));
      if (l[0]) pruebas.push({ etiqueta: `MOLE, ${activos} láser${activos > 1 ? 'es' : ''} ${l[0].n.replace(' Mining Laser', '')}`, laser: l[0], cuantos: activos });
      if (activos > 1 && l[1]) partes.push(`-# Pueden poner el mismo en todos o mezclar: ${l[0].n.replace(' Mining Laser', '')} + ${l[1].n.replace(' Mining Laser', '')}. Disparen a la vez sobre la misma roca: la potencia se suma.`);
      if (gente > 4) partes.push(`-# Sobran ${gente - 4}: que vayan en otra nave de minería o de escolta.`);
    }
    partes.push('-# El láser se cambia en el gestor de equipo de la nave o en una tienda de minería, si tu nave lo permite.', '');
    if (medida.masa) {
      const resCuenta = medida.res != null ? medida.res : Math.max(0, r.res ?? 0);
      partes.push(`⚖️ **TU ROCA: ${num(medida.masa)} de masa** · resistencia ${num(resCuenta * 100)} %${medida.res == null ? ' _(la del mineral: pon la de tu escáner para que sea exacto)_' : ''}`);
      const vs = pruebas.map((o) => ({ o, v: veredicto(eq, { laser: o.laser, cuantos: o.cuantos, pasivos: pasivosRec, activo: activoRec }, { ...r, res: resCuenta, masa: medida.masa }, p) }));
      for (const { o, v } of vs) partes.push(`${v.ok} **${o.etiqueta}**: ${v.txt}`);
      if (vs.some(({ v }) => v.sobra)) partes.push('-# Te sobra potencia: no pongas el láser al máximo o la carga se pasa de la zona verde y la roca explota.');
      partes.push(`-# Cuenta hecha con los módulos de abajo (${pasivosRec.map((m) => m.n.replace(' Module', '')).join(' + ') || 'sin módulos'}, los que quepan en el láser).`, '');
    }
  }
  if (f.lugares.roc) {
    const veh = naves.filter((n) => n.tipo !== 'nave');
    const s0 = eq ? mejores(eq.laseres.filter((l) => l.s === 0), p, () => 0, 1) : [];
    partes.push('🚙 **CON ROC (gemas)**', ...veh.map((n) => `• **${n.n}** · 👥 ${n.crew === 1 ? '1 persona' : `${n.crew} personas`}${n.mineral ? ` · 📦 ${num(n.mineral)} SCU` : ''} · trae ${n.laseres[0].n ?? 'láser S0'}`));
    if (s0[0]) partes.push(`　🔫 Mejor láser S0: **${s0[0].n}** (${efectoTexto(s0[0]) || 'sin modificadores'})`);
    partes.push('');
  }
  if (f.lugares.mano) partes.push('⛏️ **A MANO**', '• **Multiherramienta** con el accesorio de minería (**Pyro RYT**). Las gemas van a la mochila: lleva una grande.', '');
  if (eq && (f.lugares.nave || f.lugares.roc)) {
    const gadget = mejores(eq.gadgets, p, () => 0, 1)[0];
    partes.push('🧩 **MÓDULOS Y GADGET** (para los láseres con ranuras)');
    if (pasivosRec.length) partes.push(`• Pasivos: ${pasivosRec.map((m) => `**${m.n}** (${[m.mult !== 1 && `potencia ×${num(m.mult, 2)}`, efectoTexto(m)].filter(Boolean).join(' · ')})`).join(' · ')}`);
    if (activoRec) partes.push(`• Activo (se gasta, ${activoRec.cargas} usos): **${activoRec.n}** (${[activoRec.mult !== 1 && `potencia ×${num(activoRec.mult, 2)}`, efectoTexto(activoRec)].filter(Boolean).join(' · ')})`);
    if (gadget && medida.masa && f.lugares.nave) partes.push('• Gadget (se pega a la roca): el que sale arriba para **tu roca** ⚖️');
    else if (gadget) partes.push(`• Gadget (se pega a la roca): **${gadget.n}** (${efectoTexto(gadget)})`, f.lugares.nave ? '-# El gadget depende de la masa de la roca: escríbela arriba y te digo cuál.' : null);
  }
  return partes;
}

function configuracion(f) {
  const caja = document.getElementById('config');
  const estado = { gente: 1, masa: 0, res: null, inst: null };
  caja.innerHTML = `<h3>⚙️ Mejor configuración para ${esc(f.nombre)}</h3>
    ${f.lugares.nave ? `<div class="formulario">
      <label>👥 ¿Cuántos van?<select id="c-gente"><option value="1">Voy solo</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">5 o más</option></select></label>
      <label>⚖️ Masa de tu roca <small>la del escáner, opcional</small><input type="number" id="c-masa" min="0" placeholder="12000"></label>
      <label>🪨 Resistencia % <small>opcional</small><input type="number" id="c-res" min="0" max="100" placeholder="35"></label>
      <label>💥 Inestabilidad <small>opcional</small><input type="number" id="c-inst" min="0" placeholder="120"></label>
    </div>` : ''}<div id="c-salida"></div>`;
  const pintar = () => { document.getElementById('c-salida').innerHTML = md(lineasConfiguracion(f, estado.gente, estado)); };
  const leer = (id) => { const v = document.getElementById(id)?.value; return v === '' || v == null ? null : Number(v); };
  caja.querySelectorAll('input,select').forEach((el) => el.addEventListener('input', () => {
    estado.gente = Number(document.getElementById('c-gente')?.value ?? 1);
    estado.masa = leer('c-masa') || 0;
    const res = leer('c-res');
    estado.res = res == null ? null : res / 100;
    estado.inst = leer('c-inst');
    pintar();
  }));
  pintar();
}

// ---------- Firmas ----------
let F = null;
function leerFirma(valor) {
  const exactas = [], cerca = [];
  for (const m of [...F.minerales, ...F.otras]) for (let n = 1; n <= F.maxRocas; n++) {
    const firma = m.base * n;
    if (firma === valor) exactas.push({ ...m, rocas: n, firma });
    else if (Math.abs(firma - valor) <= Math.max(15, valor * 0.003)) cerca.push({ ...m, rocas: n, firma });
  }
  cerca.sort((a, b) => Math.abs(a.firma - valor) - Math.abs(b.firma - valor));
  return { exactas, cerca: cerca.slice(0, 5) };
}
const rocas = (n) => `${n} ${n === 1 ? 'roca' : 'rocas'}`;
function verFirma() {
  const valor = Number(document.getElementById('firma').value);
  const salida = document.getElementById('r-firma');
  if (!valor) return (salida.innerHTML = '');
  const { exactas, cerca } = leerFirma(valor);
  const li = (m) => `<li><b>${esc(m.nombre)}</b>${m.categoria ? ` · ${esc(m.categoria)}` : ''} · ${rocas(m.rocas)} <small>(${num(m.firma)})</small></li>`;
  salida.innerHTML = exactas.length
    ? `<div class="tarjeta"><h3>✅ ${num(valor)} es:</h3><ul class="lista-limpia">${exactas.map(li).join('')}</ul></div>`
    : cerca.length ? `<div class="tarjeta"><h3>🤔 No es exacto, lo más cercano a ${num(valor)}:</h3><ul class="lista-limpia">${cerca.map(li).join('')}</ul></div>`
      : `<div class="tarjeta">😕 ${num(valor)} no se parece a ninguna firma conocida. Puede ser otra cosa (nave, chatarra, señal de misión).</div>`;
}
function tablaFirmas() {
  const caja = document.getElementById('tabla-firmas');
  caja.innerHTML = '<label>Filtrar por mineral <input type="search" id="ig-mineral"></label><table><thead><tr><th>Mineral</th><th>1 roca</th><th>2</th><th>3</th><th>4</th></tr></thead></table>';
  const table = caja.querySelector('table'), cerradas = new Set();
  const grupos = [...new Set(F.minerales.map(m=>m.categoria)), 'Otras'];
  function render(){
    table.querySelectorAll('tbody').forEach(b=>b.remove());
    const q=Ignis.normalizar(caja.querySelector('input').value);
    grupos.forEach((cat,i)=>{
      const ms=(cat==='Otras'?F.otras:F.minerales.filter(m=>m.categoria===cat)).filter(m=>Ignis.normalizar(m.nombre).includes(q));
      if(!ms.length)return;
      const abierto=!cerradas.has(i);
      table.createTBody().innerHTML=`<tr><th colspan="5"><button type="button" class="chip" data-grupo="${i}" aria-expanded="${!!abierto}">${abierto?'−':'+'} ${esc(cat)} · ${ms.length}</button></th></tr>`+(abierto?ms.map(m=>`<tr><td>${esc(m.nombre)}</td>${cat==='Otras'?`<td colspan="4">Múltiplos de ${num(m.base)}</td>`:[1,2,3,4].map(n=>`<td class="n">${num(m.base*n)}</td>`).join('')}</tr>`).join(''):'');
    });
    if(!table.tBodies.length)table.createTBody().innerHTML='<tr><td colspan="5">Sin coincidencias</td></tr>';
  }
  caja.oninput=()=>{cerradas.clear();render()};
  caja.onclick=e=>{const b=e.target.closest('[data-grupo]');if(!b)return;const n=Number(b.dataset.grupo);if(cerradas.has(n))cerradas.delete(n);else cerradas.add(n);render()};
  render();
}

// ---------- Tabla de minerales (diseño propio de Ignis) ----------
// Filas por rareza, como los periodos de una tabla periódica. Las gemas (ROC y a mano) van en su propia fila.
const FILAS = [
  { id: 'legendary', titulo: 'Legendario', color: '#ff9f1a' },
  { id: 'epic', titulo: 'Épico', color: '#b36bff' },
  { id: 'rare', titulo: 'Raro', color: '#3da5ff' },
  { id: 'uncommon', titulo: 'Poco común', color: '#2ecc71' },
  { id: 'common', titulo: 'Común', color: '#b9a99c' },
  { id: 'gema', titulo: 'Gemas · ROC y a mano', color: '#7fd1c7' },
];
// Los que son elementos reales llevan su símbolo de verdad; el resto se arma con sus letras.
const SIMBOLOS_REALES = { copper: 'Cu', gold: 'Au', iron: 'Fe', tin: 'Sn', silicon: 'Si', aluminium: 'Al', titanium: 'Ti', tungsten: 'W' };
function simbolos(lista) {
  const usados = new Set(Object.values(SIMBOLOS_REALES));
  const res = {};
  for (const f of lista) {
    if (SIMBOLOS_REALES[f.clave]) { res[f.clave] = SIMBOLOS_REALES[f.clave]; continue; }
    const letras = f.nombre.replace(/[^a-z]/gi, '');
    let s = null;
    for (let i = 1; i < letras.length && !s; i++) {
      const c = letras[0].toUpperCase() + letras[i].toLowerCase();
      if (!usados.has(c)) s = c;
    }
    s = s ?? letras.slice(0, 2);
    usados.add(s);
    res[f.clave] = s;
  }
  return res;
}
const filaDe = (f) => (f.lugares.nave && f.rareza ? f.rareza : 'gema');
const metodosIconos = (f) => ['nave', 'roc', 'mano'].filter((m) => f.lugares[m]?.length).map((m) => ({ nave: '🚀', roc: '🚙', mano: '⛏️' })[m]).join('');

/** Precio medio de venta en UEX (aUEC por SCU). Se busca el refinado y, si no hay, el que se vende tal cual. */
async function preciosUex(minerales) {
  try {
    const lista = await Ignis.uex('commodities', 360, (d) => d.map((c) => [c.name, Number(c.price_sell) || 0, Number(c.is_raw) === 1 ? 1 : 0]));
    const precio = {};
    for (const f of minerales) {
      const nombres = [f.material, f.nombre].filter(Boolean).map((n) => n.toLowerCase());
      const candidatos = lista.filter(([n, p]) => p > 0 && nombres.some((x) => n.toLowerCase() === x || n.toLowerCase().startsWith(`${x} (`)));
      candidatos.sort((a, b) => a[2] - b[2]);
      if (candidatos[0]) precio[f.clave] = candidatos[0][1];
    }
    return precio;
  } catch { return {}; }
}

let mostrarPestana = null, PRECIOS = {};
function tablaMinerales(precios = {}) {
  const caja = document.getElementById('tabla-minerales');
  const filtro = { metodo: 'todos', texto: '' };
  const sim = simbolos([...D.minerales].sort((a, b) => a.nombre.localeCompare(b.nombre)));
  let numero = 0;
  const celda = (f, fila) => {
    numero++;
    const r = f.roca ?? {};
    const res = Math.max(0, Math.min(1, r.res ?? 0));
    const explota = (r.expl ?? 0) >= 100;
    const precio = precios[f.clave];
    return `<button class="el" data-mineral="${esc(f.clave)}" style="--c:${fila.color}" data-metodos="${Object.keys(f.lugares).join(' ')}" data-nombre="${esc(normalizar(f.nombre))}"
      title="${esc(f.nombre)}${precio ? ` · ${num(precio)} aUEC/SCU` : ''}">
      <span class="el-num">${numero}</span>
      ${explota ? '<span class="el-expl" title="Explota fuerte si te pasas de carga">💥</span>' : ''}
      <b class="el-sim">${esc(sim[f.clave])}</b>
      <span class="el-nom">${esc(f.nombre)}</span>
      <span class="el-precio">${precio ? `${num(precio)}` : '—'}</span>
      <span class="el-pie"><span class="el-met">${metodosIconos(f)}</span><span class="el-res" title="Resistencia ${num((r.res ?? 0) * 100)} %"><i style="width:${res * 100}%"></i></span></span>
    </button>`;
  };
  const porFila = FILAS.map((fila) => ({ fila, lista: D.minerales.filter((f) => filaDe(f) === fila.id).sort((a, b) => (precios[b.clave] ?? 0) - (precios[a.clave] ?? 0) || a.nombre.localeCompare(b.nombre)) })).filter((x) => x.lista.length);
  caja.innerHTML = `
    <div class="tm-controles">
      <input type="search" id="tm-q" placeholder="🔎 Filtra por nombre…" aria-label="Filtrar minerales">
      <div class="chips" id="tm-metodo">
        <button class="chip activa" data-m="todos">Todos</button>
        <button class="chip" data-m="nave">🚀 Nave</button>
        <button class="chip" data-m="roc">🚙 ROC</button>
        <button class="chip" data-m="mano">⛏️ A mano</button>
      </div>
      <span class="chip" id="tm-cuenta"></span>
    </div>
    <div class="tm-tabla">${porFila.map(({ fila, lista }) => `
      <div class="tm-fila" style="--c:${fila.color}">
        <div class="tm-etiqueta"><span>${esc(fila.titulo)}</span></div>
        <div class="tm-celdas">${lista.map((f) => celda(f, fila)).join('')}</div>
      </div>`).join('')}
    </div>
    <div class="tm-leyenda">
      <span>Pulsa un mineral para ver dónde sale y cómo minarlo</span>
      <span>Número: precio medio de venta en <a href="https://uexcorp.space" target="_blank" rel="noopener">UEX</a> (aUEC por SCU)</span>
      <span>🚀 nave · 🚙 ROC · ⛏️ a mano</span>
      <span><span class="el-res tm-res-ej"><i style="width:60%"></i></span> resistencia de la roca</span>
      <span>💥 explota fuerte si te pasas de carga</span>
    </div>`;
  const aplicar = () => {
    let vis = 0;
    caja.querySelectorAll('.el').forEach((b) => {
      const ok = (filtro.metodo === 'todos' || b.dataset.metodos.split(' ').includes(filtro.metodo)) && (!filtro.texto || b.dataset.nombre.includes(filtro.texto));
      b.classList.toggle('apagado', !ok);
      if (ok) vis++;
    });
    caja.querySelector('#tm-cuenta').textContent = `${vis} de ${D.minerales.length} minerales`;
  };
  caja.querySelector('#tm-q').addEventListener('input', (e) => { filtro.texto = normalizar(e.target.value); aplicar(); });
  caja.querySelector('#tm-metodo').addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    filtro.metodo = b.dataset.m;
    caja.querySelectorAll('#tm-metodo [data-m]').forEach((x) => x.classList.toggle('activa', x === b));
    aplicar();
  });
  caja.querySelector('.tm-tabla').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mineral]');
    if (!b) return;
    const f = D.minerales.find((x) => x.clave === b.dataset.mineral);
    mostrarPestana?.('minerales');
    document.getElementById('q-mineral').value = f.nombre;
    verMineral(f);
  });
  aplicar();
}

// ---------- Inicio ----------
mostrarPestana = Ignis.pestanas();
const portada = document.getElementById('r-mineral');
Ignis.cargando(portada, 'Cargando minerales…');
Promise.all([Ignis.datos('mineria'), Ignis.datos('firmas')]).then(([d, firmas]) => {
  D = d; F = firmas;
  document.getElementById('version').textContent = `Parche ${String(d.version).split('-')[0]}`;
  portada.innerHTML = '';
  const metodos = (f) => Object.keys(f.lugares).map((m) => METODOS[m].titulo.split(' ')[0]).join('');
  Ignis.sugerir(document.getElementById('q-mineral'), D.minerales, verMineral, { extra: (f) => `${metodos(f)} ${f.rareza ? esc(RAREZA[f.rareza] ?? '') : ''}` });
  const orden = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
  document.getElementById('lista-minerales').innerHTML = [...D.minerales].sort((a, b) => orden.indexOf(a.rareza) - orden.indexOf(b.rareza) || a.nombre.localeCompare(b.nombre))
    .map((f) => `<button class="chip" data-mineral="${esc(f.clave)}" style="cursor:pointer">${(RAREZA[f.rareza] ?? '').split(' ')[0]} ${esc(f.nombre)} ${metodos(f)}</button>`).join('');
  document.getElementById('lista-minerales').addEventListener('click', (e) => {
    const b = e.target.closest('[data-mineral]');
    if (b) { const f = D.minerales.find((x) => x.clave === b.dataset.mineral); document.getElementById('q-mineral').value = f.nombre; verMineral(f); }
  });
  const pedido = new URLSearchParams(location.search).get('mineral');
  const elegido = pedido && (D.minerales.find((x) => x.clave === pedido) ?? Ignis.buscar(D.minerales, pedido)[0]);
  if (elegido) { document.getElementById('q-mineral').value = elegido.nombre; verMineral(elegido); }
  tablaFirmas();
  tablaMinerales();
  preciosUex(D.minerales).then((p) => { PRECIOS = p; if (Object.keys(p).length) tablaMinerales(p); document.querySelector('#refi-calc')?.dispatchEvent(new Event('input')); });
  document.getElementById('b-firma').onclick = verFirma;
  document.getElementById('firma').addEventListener('keydown', (e) => e.key === 'Enter' && verFirma());
  document.getElementById('firma').addEventListener('input', verFirma);
}).catch((e) => Ignis.error(portada, e));
