(() => {
  // Solo se muestran unidades inequívocas del catálogo de recetas.
  const unidades = {"Taranite": "SCU", "Hephaestanite": "SCU", "Iron": "SCU", "Hadanite": "ud.", "Tungsten": "SCU", "Silicon": "SCU", "Ouratite": "SCU", "Aslarite": "SCU", "Stileron": "SCU", "Lindinium": "SCU", "Copper": "SCU", "Dolivine": "ud.", "Quartz": "SCU", "Laranite": "SCU", "Corundum": "SCU", "Aphorite": "ud.", "Sadaryx": "ud.", "Gold": "SCU", "Recycled Material Composite": "SCU", "Torite": "SCU", "Titanium": "SCU", "Aluminum": "SCU", "Agricium": "SCU", "Tin": "SCU", "Riccite": "SCU", "Janalite": "ud.", "Savrilium": "SCU", "Beryl": "SCU", "Beradom": "ud.", "Degnous Root": "ud.", "Carinite": "ud.", "Saldynium (Ore)": "ud."};
  window.IgnisCalidad = (id, nombre, materiales, calidad) => {
    const arma = id === 'ar', campo = arma ? 'arran' : 'ran';
    const activo = calidad != null, valores = [].concat(calidad ?? 500);
    const promedio = Math.round(valores.reduce((a,b)=>a+b,0)/valores.length);
    const esc = x => Ignis.esc(String(x || ''));
    const filas = materiales.map(({i,mat,ranura,cantidad,mejora}) => {
      const q = valores[i] ?? valores[0];
      const efecto = Array.isArray(mejora) ? mejora.join(', ') : mejora;
      return `<label><strong>${esc(mat || ranura)} · ${cantidad == null ? 'Cantidad pendiente' : esc(String(cantidad))+' '+(unidades[mat] || 'unidad sin confirmar')}</strong>
        <small>${esc(ranura)} · ${esc(efecto || 'Sin efecto registrado')}</small>
        <input type="range" data-${campo}="${i}" value="${q}" min="0" max="1000" step="1"><b data-${campo}v="${i}">${q}</b></label>`;
    }).join('');
    return `<section class="ig-cal"><label><input type="checkbox" id="${arma?'ar-craft':'tr-craft-c'}" ${activo?'checked':''}> Simular fabricación</label>
      <a href="crafteo.html?bp=${encodeURIComponent(nombre)}">Receta y origen del plano ↗</a>
      ${activo ? `<label><strong>Calidad general · 0 a 1000</strong><input id="${id}-cal" type="range" min="0" max="1000" value="${promedio}"><b>${promedio}</b></label>
      <div>${[500,750,900,1000].map(q=>`<button type="button" data-nivel-ig="${q}">${q===500?'Restaurar 500':q===1000?'Máxima':q}</button>`).join('')}</div>${filas}` : ''}</section>`;
  };
  document.addEventListener('click', e=>{
    const b=e.target.closest('[data-nivel-ig]');
    if(!b)return;
    const slider=b.closest('.ig-cal').querySelector('input[type=range]');
    slider.value=b.dataset.nivelIg;
    slider.dispatchEvent(new Event('change',{bubbles:true}));
  });
  document.addEventListener('input',e=>{
    if(e.target.matches('.ig-cal input[id][type=range]'))e.target.nextElementSibling.textContent=e.target.value;
  });
  const tabs=document.querySelector('.ig-tabs');
  if(tabs){
    function mostrar(v){
      document.body.dataset.trVista=v;
      for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.vista===v));
    }
    mostrar('resumen');
    document.addEventListener('click',e=>{
      const b=e.target.closest('.ig-tabs button');
      if(b)mostrar(b.dataset.vista);
      if(e.target.closest('#tr-izq button,#tr-der button,#tr-figura [data-slot]'))mostrar('equipar');
    },true);
  }
})();
