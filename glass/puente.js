// 📡 Ignis Glass por el puente (app web instalable en la web de la Orden, carpeta glass/). Va ANTES de movil.js:
// guarda la sala y la llave del QR (vienen después de «#», que el navegador nunca manda a ningún servidor) y hace que las
// peticiones del celular (/m/…, /sc.json y las imágenes de las teclas) viajen por el puente, cifradas con AES-256-GCM.
// Las pantallas son las mismas del Wi-Fi: no cambian.
(() => {
  'use strict';
  const CLAVE = 'ignis-puente', ESPERA = 9000, $ = (s) => document.querySelector(s);
  const b64a = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64d = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

  // 1) el QR: #p=<base64url de {h, s, k}>
  const h = /[#&]p=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (h) {
    try { const j = JSON.parse(new TextDecoder().decode(b64d(h[1]))); if (j.h && /^[A-Za-z0-9_-]{22}$/.test(j.s) && b64d(j.k).length === 32) localStorage.setItem(CLAVE, JSON.stringify({ h: j.h, s: j.s, k: j.k })); } catch { /* QR dañado */ }
    history.replaceState(0, '', location.pathname);
  }
  let cfg = null;
  try { cfg = JSON.parse(localStorage.getItem(CLAVE)); } catch { /* sin guardar */ }
  let cid = localStorage.getItem(CLAVE + '-id');
  if (!cid) { cid = b64a(crypto.getRandomValues(new Uint8Array(12))); localStorage.setItem(CLAVE + '-id', cid); }
  window.IGNIS_PUENTE = { listo: !!cfg, olvidar() { localStorage.removeItem(CLAVE); location.reload(); } };

  // sin emparejar: la pantalla de entrada explica cómo escanear el QR
  if (!cfg) addEventListener('DOMContentLoaded', () => {
    const j = $('#join form'); if (!j) return;
    j.querySelectorAll('input,button,#jerr').forEach((x) => { x.hidden = true; });
    const p = j.querySelector('p'); if (p) p.innerHTML = 'Abre <b>Ignis Glass</b> en tu PC → <b>📱 Teléfono o tableta</b> → <b>📡 Puente por internet</b> → «Mostrar el QR del puente», y escanéalo con la cámara de este celular.';
  });

  // 2) cifrado
  let llave = null;
  const lista = cfg ? crypto.subtle.importKey('raw', b64d(cfg.k), 'AES-GCM', false, ['encrypt', 'decrypt']).then((k) => { llave = k; }) : Promise.resolve();
  const enc = new TextEncoder(), dec = new TextDecoder();
  async function sellar(obj) {
    await lista;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode('ignis-puente/1/m2p') }, llave, enc.encode(JSON.stringify(obj))));
    const t = new Uint8Array(12 + c.length); t.set(iv); t.set(c, 12); return b64a(t);
  }
  async function abrir(s) {
    await lista;
    const b = b64d(s);
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: enc.encode('ignis-puente/1/p2m') }, llave, b.slice(12))));
  }

  // 3) conexión con el puente (se reconecta sola)
  let ws = null, abierto = false, hayPC = false, n = 0, espera = 1000;
  const pend = new Map(), cola = [];
  function conectar() {
    if (!cfg) return;
    const esq = /^(127\.0\.0\.1|localhost)(:|$)/.test(cfg.h) ? 'ws://' : 'wss://';
    ws = new WebSocket(`${esq}${cfg.h}/sala/${cfg.s}?rol=movil&id=${cid}`);
    ws.onopen = () => { abierto = true; espera = 1000; while (cola.length) ws.send(cola.shift()); };
    ws.onmessage = async (ev) => {
      let j; try { j = JSON.parse(ev.data); } catch { return; }
      if (j.ev === 'pc') { hayPC = true; return; }
      if (j.ev === 'sin-pc') { hayPC = false; for (const [, p] of pend) p.mal(new TypeError('El PC no está conectado al puente')); pend.clear(); return; }
      if (typeof j.d !== 'string') return;
      let r; try { r = await abrir(j.d); } catch { return; } // no es de nuestra PC
      const p = pend.get(r.i); if (!p) return;
      pend.delete(r.i); p.bien(r);
    };
    ws.onclose = () => { abierto = false; hayPC = false; for (const [, p] of pend) p.mal(new TypeError('Sin conexión con el puente')); pend.clear(); setTimeout(conectar, espera); espera = Math.min(espera * 2, 15000); };
  }
  conectar();
  addEventListener('visibilitychange', () => { if (!document.hidden && ws && ws.readyState > 1) { espera = 1000; conectar(); } });

  async function pedir(m, p, b) {
    const i = ++n, d = await sellar({ i, m, p, b: b || '', t: Date.now() });
    return new Promise((bien, mal) => {
      const tm = setTimeout(() => { pend.delete(i); mal(new TypeError('El PC no contestó a tiempo')); }, ESPERA);
      pend.set(i, { bien: (r) => { clearTimeout(tm); bien(r); }, mal: (e) => { clearTimeout(tm); mal(e); } });
      const msg = JSON.stringify({ d });
      if (abierto) ws.send(msg); else cola.push(msg);
    });
  }

  // 4) fetch por el puente para las rutas del PC (las mismas que usa el Wi-Fi); lo demás sigue normal
  const fetchNormal = window.fetch.bind(window), reciente = new Map();
  window.fetch = async (u, o = {}) => {
    const s = typeof u === 'string' ? u : u.url;
    if (!/^\/(m\/|sc\.json)/.test(s)) return fetchNormal(u, o);
    if (!cfg) return new Response('{"error":"sin emparejar"}', { status: 401, headers: { 'content-type': 'application/json' } });
    const m = (o.method || 'GET').toUpperCase();
    // los datos en vivo se piden muy seguido: si ya hay una igual en camino, se comparte
    if (m === 'GET' && reciente.has(s)) return (await reciente.get(s)).clone();
    const prom = pedir(m, s, typeof o.body === 'string' ? o.body : '').then((r) => {
      const c = r.c || 'text/plain';
      if (c.endsWith(';base64')) return new Response(b64d(r.b.replace(/\+/g, '-').replace(/\//g, '_')), { status: r.s, headers: { 'content-type': c.slice(0, -7) } });
      return new Response(r.b, { status: r.s, headers: { 'content-type': c } });
    });
    if (m === 'GET') { reciente.set(s, prom); prom.finally(() => setTimeout(() => reciente.delete(s), 250)); }
    return (await prom).clone();
  };

  // 5) las imágenes de las teclas (<img src="/m/key…">) también van por el puente
  const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'), caras = new Map();
  Object.defineProperty(HTMLImageElement.prototype, 'src', {
    get() { return d.get.call(this); },
    set(v) {
      if (typeof v !== 'string' || !v.startsWith('/m/')) { d.set.call(this, v); return; }
      this.__pu = v;
      if (caras.has(v)) { d.set.call(this, caras.get(v)); return; }
      window.fetch(v).then((r) => r.ok ? r.blob() : null).then((b) => {
        if (!b || this.__pu !== v) return;
        const url = URL.createObjectURL(b);
        caras.set(v, url);
        if (caras.size > 300) { const [k, x] = caras.entries().next().value; URL.revokeObjectURL(x); caras.delete(k); }
        d.set.call(this, url);
      }).catch(() => {});
    },
  });
})();
