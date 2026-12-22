// 📜 Importar planos desde Game.log: regalo de un amigo de la Orden.
// Lee los avisos "Plano recibido / Received Blueprint" del log en el navegador; no sube nada a internet.
const aliasIgnis={
  "Atzkav \"Igniter\"  Rifle Francotirador": "Atzkav \"Igniter\" Sniper Rifle",
  "Atzkav \"Mirage\"  Rifle Francotirador": "Atzkav \"Mirage\" Sniper Rifle",
  "7SA 'Concord' [Civil|S1|A|Escudo]": "7SA 'Concord'",
  "Palatino Raider Camo (Pantalones)": "Palatino Legs Raider Camo",
  "7CA 'Nargun' [Civil|S3|A|Escudo]": "7CA 'Nargun'",
  "Testudo Purgatory Camo (Mochila)": "Testudo Backpack Purgatory Camo",
  "Testudo Purgatory Camo (Piernas)": "Testudo Legs Purgatory Camo",
  "Chiron Purgatory Camo (Mochila)": "Chiron Backpack Purgatory Camo",
  "Chiron Purgatory Camo (Piernas)": "Chiron Legs Purgatory Camo",
  "Pistola Arclight \"Nightstalker\"": "Arclight \"Nightstalker\" Pistol",
  "Testudo Purgatory Camo (Brazos)": "Testudo Arms Purgatory Camo",
  "Warden Purgatory Camo (Mochila)": "Warden Backpack Purgatory Camo",
  "Chiron Purgatory Camo (Brazos)": "Chiron Arms Purgatory Camo",
  "Escopeta BR-2 \"Purgatory Camo\"": "BR-2 \"Purgatory Camo\" Shotgun",
  "Escopeta Devastator \"Midnight\"": "Devastator \"Midnight\" Shotgun",
  "Monde Purgatory Camo (Piernas)": "Monde Legs Purgatory Camo",
  "Palatino Raider Camo (Mochila)": "Palatino Backpack Raider Camo",
  "Testudo Purgatory Camo (Casco)": "Testudo Helmet Purgatory Camo",
  "Testudo Purgatory Camo (Pecho)": "Testudo Core Purgatory Camo",
  "Chiron Purgatory Camo (Casco)": "Chiron Helmet Purgatory Camo",
  "Chiron Purgatory Camo (Pecho)": "Chiron Core Purgatory Camo",
  "Monde Purgatory Camo (Brazos)": "Monde Arms Purgatory Camo",
  "Palatino Raider Camo (Brazos)": "Palatino Arms Raider Camo",
  "Monde Purgatory Camo (Casco)": "Monde Helmet Purgatory Camo",
  "Monde Purgatory Camo (Pecho)": "Monde Core Purgatory Camo",
  "Overlord Supernova (Piernas)": "Overlord Legs Supernova",
  "Palatino Raider Camo (Casco)": "Palatino Helmet Raider Camo",
  "Palatino Raider Camo (Pecho)": "Palatino Core Raider Camo",
  "Pantalones Antium Camo Musgo": "Antium Legs Moss Camo",
  "Scalpel  Rifle Francotirador": "Scalpel Sniper Rifle",
  "Testudo Combustion (Mochila)": "Testudo Backpack Combustion",
  "Testudo Combustion (Piernas)": "Testudo Legs Combustion",
  "Atzkav  Rifle Francotirador": "Atzkav Sniper Rifle",
  "LMG Demeco \"Purgatory Camo\"": "Demeco \"Purgatory Camo\" LMG",
  "Rifle Skarnov \"Raider Camo\"": "Skarnov \"Raider Camo\" Rifle",
  "Corbel Raider Camo (Casco)": "Corbel Helmet Raider Camo",
  "Corbel Raider Camo (Pecho)": "Corbel Core Raider Camo",
  "Pistola Arclight \"Warhawk\"": "Arclight \"Warhawk\" Pistol",
  "Rifle S71 \"Purgatory Camo\"": "S71 \"Purgatory Camo\" Rifle",
  "Antium Camo Musgo (Casco)": "Antium Helmet Moss Camo",
  "Antium Moss Camo (Brazos)": "Antium Arms Moss Camo",
  "Antium Moss Camo (Coraza)": "Antium Core Moss Camo",
  "HAVEN [Civil|S3|D|Escudo]": "HAVEN",
  "ADP-mk4 Woodland (Pecho)": "ADP-mk4 Core Woodland",
  "Pistola Coda \"Nighthawk\"": "Coda \"Nighthawk\" Pistol",
  "[IND|1|C] Surveyor-Lite": "Surveyor-Lite",
  "[MIL|2|A] QuadraCell MT": "QuadraCell MT",
  "INK [Civil|S1|D|Escudo]": "INK",
  "Pistola Coda \"Big Boss\"": "Coda \"Big Boss\" Pistol",
  "[CIV|3|D] SparkJet Pro": "SparkJet Pro",
  "[IND|3|C] Surveyor-Max": "Surveyor-Max",
  "[IND|0|C] Surveyor-Go": "Surveyor-Go",
  "Antium Maroon (Casco)": "Antium Helmet Maroon",
  "Citadel Base (Coraza)": "Citadel Core Base",
  "R97 Escopeta \"Kismet\"": "R97 \"Kismet\" Shotgun",
  "[CIV|3|A] TigerLilly": "TigerLilly",
  "[MIL|1|A] QuadraCell": "QuadraCell",
  "[SIG|1|C] SonicLite": "SonicLite",
  "Antium (Pantalones)": "Antium Legs",
  "Morozov-SH (Brazos)": "Morozov-SH Arms",
  "[CIV|2|D] SparkJet": "SparkJet",
  "[IND|2|C] Surveyor": "Surveyor",
  "[SIG|1|C] HeatSafe": "HeatSafe",
  "[SIG|2|C] HeatSink": "HeatSink",
  "Monde Hiro (Pecho)": "Monde Core Hiro",
  "[CIV|0|D] DuraJet": "DuraJet",
  "Balor HCH (Casco)": "Balor HCH Helmet",
  "Testudo (Brazos)": "Testudo Arms",
  "Propulsor TH-01": "TH-01 Propulsor",
  "Aril (Piernas)": "Aril Legs",
  "Badami (Casco)": "Badami Helmet",
  "Strata (Pecho)": "Strata Core",
  "Argus (Casco)": "Argus Helmet",
  "Aril (Brazos)": "Aril Arms",
  "Monde (Pecho)": "Monde Core",
  "Aril (Casco)": "Aril Helmet",
  "Aril (Pecho)": "Aril Core",
  "ADP (Pecho)": "ADP Core",
  "Scalpel  cargador para Rifle Francotirador (12 cap)": "Scalpel Sniper Rifle Magazine (12 cap)",
  "Cargador de Escopeta Doble Ravager-212 (16 cap)": "Ravager-212 Twin Shotgun Magazine (16 cap)",
  "Batería de SMG Quartz de Energía (cap. 45)": "Quartz Energy SMG Battery (45 cap)",
  "Batería de Pistola Arclight (30 cap)": "Arclight Pistol Battery (30 cap)",
  "Cargador de Escopeta Deadrig (8 cap)": "Deadrig Shotgun Magazine (8 cap)",
  "Cañón de impulsor de masa Sledge II": "Sledge II Mass Driver Cannon",
  "Cargador de escopeta BR-2 (12 cap)": "BR-2 Shotgun Magazine (12 cap)",
  "Batería de Rifle Skarnov (30 cap)": "Skarnov Rifle Battery (30 cap)",
  "Strata Levski Edición (Mochila)": "Strata Backpack Levski Edition",
  "Escopeta R97 Cargador (18 cap)": "R97 Shotgun Magazine (18 cap)",
  "Cañon 11-Series Broadsword": "11-Series Broadsword Cannon",
  "Láser de minería Arbor MHV": "Arbor MHV Mining Laser",
  "Morozov-SH Base (Piernas)": "Morozov-SH Legs",
  "Calico Táctico (Brazos)": "Calico Arms Tactical",
  "Modulo raspador Cinch": "Cinch Scraper Module",
  "Repetidor Attrition-1": "Attrition-1 Repeater",
  "Repetidor Attrition-3": "Attrition-3 Repeater",
  "Dust Devil (Piernas)": "Dust Devil Armor Legs",
  "Láser minero Lawson": "Lawson Mining Laser",
  "Dust Devil (Pecho)": "Dust Devil Armor Core",
  "Piecemeal (Brazos)": "Piecemeal Armor Arms",
  "Cañón Omnisky XV": "Omnisky XV Cannon",
  "Ballesta Novian": "Novian Crossbow",
  "Módulo Clearcut": "Clearcut Module",
  "Cañón M5A": "M5A Cannon"
}
async function leerBP(archivos,avance){
 const nombres=new Set()
 let i=0
 for(const archivo of archivos){
  avance(++i,archivos.length)
  let resto=''
  for await(const bloque of archivo.stream().pipeThrough(new TextDecoderStream())){
   const lineas=(resto+bloque).split('\n')
   resto=lineas.pop().slice(-8192)
   for(const linea of lineas) procesar(linea)
  }
  procesar(resto)
 }
 function procesar(linea){
  if(!/Added notification/i.test(linea))return
  const m=linea.replace(/<[^>]*>/g,'').match(/(?:Plano recibido|Blueprint received|Received Blueprint):\s*(.{1,200}?)(?::\s*"|"\s*\[|"|$)/i)
  if(m)nombres.add(m[1].trim().normalize('NFC'))
 }
 return nombres
}
function instalarImportadorBP(){
 const panel=document.createElement('details')
 panel.className='tarjeta'
 panel.innerHTML='<summary style="cursor:pointer;font-weight:700;font-size:1.1rem">📜 Subir mis planos desde el Game.log del juego (pulsa aquí)</summary><p>Selecciona Game.log o varios .log de LIVE/logbackups. Se leen en este dispositivo. Solo se detectan avisos de recepción. El historial puede estar incompleto.</p><input type="file" multiple accept=".log" style="max-width:100%"><p role="status"></p><div style="max-height:18rem;overflow:auto"></div><button type="button" class="boton" hidden>Añadir seleccionados</button>'
 panel.style.marginBottom='1rem';panel.style.border='1px solid var(--acento,#e8731c)';document.getElementById('cf-lista-bp').prepend(panel)
 const input=panel.querySelector('input'),estado=panel.querySelector('[role]'),lista=panel.querySelector('div'),ok=panel.querySelector('button')
 input.onchange=async()=>{
  const files=[...input.files]
  input.disabled=true
  lista.replaceChildren()
  ok.hidden=true
  try{
   const encontrados=await leerBP(files,(i,n)=>estado.textContent='Leyendo '+i+' de '+n)
   const validos=new Set(D.blueprints.map(b=>b.nombre)),vistos=new Set()
   let nuevos=0,pendientes=0
   for(const original of [...encontrados].sort()){
    const nombre=validos.has(original)?original:aliasIgnis[original]
    const valido=validos.has(nombre)
    if(valido&&vistos.has(nombre))continue
    if(valido)vistos.add(nombre)
    const fila=document.createElement('label')
    fila.style.display='block'
    const check=document.createElement('input')
    check.type='checkbox'
    check.disabled=!valido||TENGO.has(nombre)
    check.checked=valido
    check.value=nombre||''
    if(!valido)pendientes++
    else if(!check.disabled)nuevos++
    fila.append(check,' '+original+(!valido?' · Revisar':nombre===original?'':' → '+nombre)+(valido&&check.disabled?' · Ya guardado':''))
    lista.append(fila)
   }
   estado.textContent=nuevos+' nuevos · '+(vistos.size-nuevos)+' guardados · '+pendientes+' por revisar. Comprueba las equivalencias antes de añadir.'
   ok.hidden=!nuevos
  }catch{estado.textContent='No se completó la lectura. Prueba con menos archivos en un navegador actualizado.'}
  finally{input.disabled=false;input.value=''}
 }
 ok.onclick=()=>{
  const elegidos=[...lista.querySelectorAll('input:checked:enabled')].map(x=>x.value)
  const union=new Set([...TENGO,...elegidos])
  try{localStorage.setItem(CLAVE_TENGO,JSON.stringify([...union]))}
  catch{estado.textContent='No se pudo guardar en el navegador.';return}
  const cantidad=union.size-TENGO.size
  elegidos.forEach(x=>TENGO.add(x))
  pintarBps()
  estado.textContent='Añadidos '+cantidad+' planos en este navegador. Para que la Orden los vea, pulsa 📋 Copiar mi lista y pégala en Discord con /misbp importar.'
  ok.hidden=true
  lista.replaceChildren()
 }
}

