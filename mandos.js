// 🕹️ Configurador de mandos: dos palancas (HOSAS) como las Thrustmaster SOL-R 2, o cualquier joystick.
// Asignas cada botón, seta y eje a una acción del juego (en español) y descargas un perfil de controles que
// Star Citizen carga en Opciones → Asignación de teclas → Perfiles de control (carpeta Controls\Mappings).
// Si subes tu actionmaps.xml, respeta lo que ya tienes, aprende los grupos (actionmap) y el nombre de tus palancas.
// Un botón = una acción (nada de macros). Todo pasa en tu navegador: el archivo no se sube a ningún lado.
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => Ignis.esc(String(s ?? ''));
  const GUARDA = 'mandos-ignis';
  const CAT = { ejes: '🎚️ Ejes', vuelo: '✈️ Vuelo', energia: '⚡ Energía', combate: '🎯 Combate', mineria: '⛏️ Minería', salvamento: '♻️ Salvamento', nave: '🚪 Nave', comms: '📡 Comunicaciones', peligro: '⚠️ Peligro', pie: '🚶 A pie', paneles: '🖥️ Paneles y mapas', caza: '🛩️ Escuadra y caza', explorar: '🔭 Exploración', srv: '🚙 SRV (vehículo)' };
  const EJES = [['x', 'Eje X (izq./der.)'], ['y', 'Eje Y (adelante/atrás)'], ['rotz', 'Giro de la palanca (Z)'], ['z', 'Eje Z (palanca de la base)'], ['rotx', 'Mini palanca ↔ (Rot X)'], ['roty', 'Mini palanca ↕ (Rot Y)'], ['slider1', 'Rueda / deslizador']];
  const HAT = [['up', '⬆️'], ['down', '⬇️'], ['left', '⬅️'], ['right', '➡️']];
  let A = [], porId = new Map(); let aprendido = {}; // aprendido: acción → actionmap del archivo del jugador
  let original = null, textoOriginal = '', extra = [];
  let doc = null, productos = {}; // XML del jugador y nombres de sus palancas por instancia
  const nuevo = !leer();
  let est = leer() || { palancas: { izq: { js: 1, botones: 44, setas: 2 }, der: { js: 2, botones: 44, setas: 2 } }, asig: {}, nombre: 'Ignis SOL-R 2' };
  // ⭐ Perfil de la Orden para dos SOL-R 2 (como juega FenixRocal): derecha = combate, energía y quantum;
  // izquierda = vuelo, cuántico, minería, puertas, tren y VTOL. Las teclas son por número: se ajustan al subir el actionmaps.xml.
  const ORDEN = {
    der: { x: 'v_roll', y: 'v_pitch', rotz: 'v_yaw',
      button1: 'v_attack1_group1', button2: 'v_attack1_group2', button3: 'v_weapon_launch_missile', button4: 'v_weapon_countermeasure_decoy_launch',
      button5: 'v_weapon_countermeasure_noise_launch', button6: 'v_target_cycle_in_view_fwd', button7: 'v_target_cycle_attacker_fwd', button8: 'v_target_cycle_hostile_fwd',
      button9: 'v_target_unlock', button10: 'v_weapon_preset_next', button11: 'v_weapon_gimbals_state_toggle', button12: 'v_weapon_cycle_missile_fwd',
      button13: 'v_toggle_qdrive_engagement', button14: 'v_power_toggle_shields', button15: 'v_power_toggle_weapons', button16: 'v_engineering_assignment_reset',
      hat1_up: 'v_engineering_assignment_engine_increase', hat1_down: 'v_engineering_assignment_shields_increase', hat1_left: 'v_engineering_assignment_weapons_increase', hat1_right: 'v_engineering_assignment_reset',
      hat2_up: 'v_power_throttle_up', hat2_down: 'v_power_throttle_down', hat2_left: 'v_engineering_assignment_weapons_decrease', hat2_right: 'v_engineering_assignment_shields_decrease' },
    izq: { x: 'v_strafe_lateral', y: 'v_strafe_longitudinal', rotz: 'v_strafe_vertical', slider1: 'v_mining_throttle',
      button1: 'v_afterburner', button2: 'v_space_brake', button3: 'v_master_mode_cycle_long', button4: 'v_toggle_landing_system',
      button5: 'v_vtol_toggle', button6: 'v_toggle_all_doors', button7: 'v_toggle_all_doorlocks', button8: 'v_lights',
      button9: 'v_cycle_industrial_mode', button10: 'v_toggle_mining_laser_fire', button11: 'v_toggle_mining_laser_type', button12: 'v_mining_use_permanent_modifier',
      button13: 'v_mining_use_consumable1', button14: 'v_mining_use_consumable2', button15: 'v_mining_use_consumable3', button16: 'v_flightready',
      button17: 'v_atc_request', button18: 'v_ifcs_throttle_swap_mode', button19: 'v_ifcs_vector_decoupling_toggle', button20: 'v_power_toggle_thrusters',
      hat1_up: 'v_toggle_scan_mode', hat1_down: 'v_invoke_ping', hat1_left: 'v_dec_scan_focus_level', hat1_right: 'v_inc_scan_focus_level',
      hat2_up: 'v_ifcs_speed_limiter_increment', hat2_down: 'v_ifcs_speed_limiter_decrement', hat2_left: 'v_view_cycle_fwd', hat2_right: 'v_view_look_behind' },
  };
  // 🎮 Elite Dangerous: solo reconoce los primeros 32 botones de cada mando (la seta y los ejes van aparte).
  const TOPE = 32;
  const ELITE = {
    der: { x: 'RollAxisRaw', y: 'PitchAxisRaw', rotz: 'YawAxisRaw', slider1: 'RadarRangeAxis', rotx: 'ExplorationFSSCameraYaw', roty: 'ExplorationFSSCameraPitch',
      hat1_up: 'UI_Up', hat1_down: 'UI_Down', hat1_left: 'UI_Left', hat1_right: 'UI_Right' },
    izq: { x: 'LateralThrustRaw', y: 'AheadThrust', rotz: 'VerticalThrustRaw', z: 'ThrottleAxis', rotx: 'HeadLookYawAxis', roty: 'HeadLookPitchAxisRaw', slider1: 'ExplorationFSSRadioTuningX_Raw',
      hat1_up: 'FocusCommsPanel', hat1_down: 'FocusRadarPanel', hat1_left: 'FocusLeftPanel', hat1_right: 'FocusRightPanel' },
  };
  // Lo que ya haces en Star Citizen pasa al mismo botón en Elite: el dedo que dispara, dispara en los dos.
  const TRADUCE = [['v_weapon_preset_attack', 'PrimaryFire'], ['v_attack1_group1', 'PrimaryFire'], ['v_attack1_group2', 'SecondaryFire'], ['v_weapon_toggle_launch_missile', 'SecondaryFire'], ['v_weapon_launch_missile', 'SecondaryFire'],
    ['v_afterburner', 'UseBoostJuice'], ['v_space_brake', 'SetSpeedZero'], ['v_toggle_qdrive_engagement', 'HyperSuperCombination'], ['v_master_mode_cycle_long', 'DeployHardpointToggle'], ['v_master_mode_cycle', 'DeployHardpointToggle'],
    ['v_toggle_landing_system', 'LandingGearToggle'], ['v_deploy_landing_system', 'LandingGearToggle'], ['v_lights', 'ShipSpotLightToggle'], ['v_light_amplification_toggle', 'NightVisionToggle'], ['v_ifcs_vector_decoupling_toggle', 'ToggleFlightAssist'],
    ['v_engineering_assignment_weapons_increase', 'IncreaseWeaponsPower'], ['v_engineering_assignment_engine_increase', 'IncreaseEnginesPower'], ['v_engineering_assignment_shields_increase', 'IncreaseSystemsPower'], ['v_engineering_assignment_reset', 'ResetPowerDistribution'],
    ['v_weapon_preset_next', 'CycleFireGroupNext'], ['v_weapon_preset_prev', 'CycleFireGroupPrevious'], ['v_weapon_countermeasure_decoy_launch', 'FireChaffLauncher'], ['v_weapon_countermeasure_noise_launch', 'DeployHeatSink'], ['v_power_toggle_shields', 'UseShieldCell'],
    ['v_target_cycle_in_view_fwd', 'SelectTarget'], ['v_target_cycle_attacker_fwd', 'SelectHighestThreat'], ['v_target_cycle_hostile_fwd', 'CycleNextHostileTarget'], ['v_target_cycle_subitem_fwd', 'CycleNextSubsystem'], ['v_target_cycle_all_fwd', 'CycleNextTarget'],
    ['v_toggle_scan_mode', 'PlayerHUDModeToggle'], ['v_invoke_ping', 'ExplorationFSSEnter'], ['v_view_freelook_mode', 'HeadLookToggle'], ['v_starmap', 'GalaxyMapOpen'], ['v_accel_range_increment', 'ForwardKey'], ['v_accel_range_decrement', 'BackwardKey']];
  // El mismo botón en otro modo: en el vehículo, en los menús o en el escáner hace lo equivalente.
  const PAREJAS = { PrimaryFire: ['BuggyPrimaryFireButton', 'UI_Select', 'ExplorationFSSZoomIn'], SecondaryFire: ['BuggySecondaryFireButton', 'UI_Back', 'ExplorationFSSZoomOut'], CycleFireGroupNext: ['BuggyCycleFireGroupNext', 'CycleNextPanel'],
    CycleFireGroupPrevious: ['BuggyCycleFireGroupPrevious', 'CyclePreviousPanel'], SelectTarget: ['SelectTarget_Buggy', 'ExplorationFSSTarget'], UseBoostJuice: ['VerticalThrustersButton'], SetSpeedZero: ['AutoBreakBuggyButton'], DeployHardpointToggle: ['ToggleBuggyTurretButton'],
    ToggleFlightAssist: ['ToggleDriveAssist'], ShipSpotLightToggle: ['HeadlightsBuggyButton'], LandingGearToggle: ['RecallDismissShip'], ExplorationFSSEnter: ['ExplorationFSSQuit'], PlayerHUDModeToggle: ['PlayerHUDModeToggle_Buggy', 'ExplorationFSSDiscoveryScan'],
    RollAxisRaw: ['SteeringAxis', 'BuggyRollAxisRaw'], PitchAxisRaw: ['BuggyPitchAxis'], ThrottleAxis: ['DriveSpeedAxis'], HeadLookYawAxis: ['BuggyTurretYawAxisRaw'], HeadLookPitchAxisRaw: ['BuggyTurretPitchAxisRaw'],
    ...Object.fromEntries(['ToggleCargoScoop', 'IncreaseWeaponsPower', 'IncreaseEnginesPower', 'IncreaseSystemsPower', 'ResetPowerDistribution', 'FocusLeftPanel', 'FocusRightPanel', 'FocusCommsPanel', 'FocusRadarPanel', 'UIFocus', 'GalaxyMapOpen', 'SystemMapOpen', 'HeadLookToggle'].map((x) => [x, [x + '_Buggy']])) };
  // Con qué se llenan los botones que sobran, de lo más útil a lo menos. Nada peligroso (tirar la carga, eyectarse…): eso se pone a mano.
  const RELLENO = {
    sc: { der: 'v_target_cycle_in_view_fwd v_target_cycle_hostile_fwd v_target_cycle_attacker_fwd v_target_cycle_subitem_fwd v_target_cycle_friendly_fwd v_target_toggle_pin_index_1 v_target_toggle_pin_index_2 v_target_toggle_pin_index_3 v_target_remove_all_pins v_weapon_aim_type_cycle v_weapon_countermeasure_decoy_burst_increase v_weapon_countermeasure_decoy_burst_decrease v_weapon_bombing_toggle_desired_impact_point v_auto_targeting_toggle_long v_target_cycle_all_fwd v_target_toggle_lock_index_1 v_target_toggle_lock_index_2 v_target_toggle_lock_index_3',
      izq: 'v_toggle_docking_request v_autoland v_transform_cycle v_starmap mobiglas v_light_amplification_toggle v_view_freelook_mode v_accel_range_increment v_accel_range_decrement v_ifcs_speed_limiter_toggle v_lock_rotation v_look_ahead_enable v_target_hail foip_pushtotalk v_toggle_all_portlocks v_operator_mode_cycle_forward v_atc_loading_area_request v_dock_toggle_view notification_accept notification_decline v_mfd_interact_cycle_forwards_short v_mfd_interact_cycle_backwards_short v_target_cycle_subitem_reset turret_recenter turret_gyromode turret_remote_cycle_next turret_remote_cycle_prev' },
    elite: { der: 'PrimaryFire SecondaryFire SelectTarget DeployHardpointToggle SelectHighestThreat CycleFireGroupNext FireChaffLauncher UseShieldCell DeployHeatSink IncreaseSystemsPower IncreaseEnginesPower IncreaseWeaponsPower ResetPowerDistribution CycleNextHostileTarget CycleNextSubsystem CycleNextTarget CycleFireGroupPrevious PlayerHUDModeToggle CyclePreviousTarget CyclePreviousSubsystem CyclePreviousHostileTarget ChargeECM TriggerFieldNeutraliser NightVisionToggle TargetWingman0 TargetWingman1 TargetWingman2 SelectTargetsTarget WingNavLock OrderFocusTarget OrderAggressiveBehaviour OrderDefensiveBehaviour OrderFollow',
      izq: 'UseBoostJuice SetSpeedZero HyperSuperCombination LandingGearToggle ToggleCargoScoop ToggleFlightAssist TargetNextRouteSystem Supercruise SetSpeed75 GalaxyMapOpen SystemMapOpen ExplorationFSSEnter HeadLookToggle ShipSpotLightToggle SetSpeed50 SetSpeed100 ToggleReverseThrottleInput Hyperspace UIFocus QuickCommsPanel RadarIncreaseRange RadarDecreaseRange OrderRequestDock OrderHoldPosition OrderHoldFire OrbitLinesToggle SetSpeed25 ForwardKey BackwardKey MicrophoneMute OpenCodexGoToDiscovery FriendsMenu PhotoCameraToggle GalnetAudio_Play_Pause GalnetAudio_SkipForward' },
  };
  const IGUALES = { // acciones que hacen lo mismo: si tienes una, «Rellenar» no agrega la otra
    v_master_mode_cycle_long: ['v_master_mode_cycle'], v_toggle_landing_system: ['v_deploy_landing_system', 'v_retract_landing_system'],
    v_toggle_all_doors: ['v_open_all_doors', 'v_close_all_doors'], v_cycle_industrial_mode: ['v_toggle_mining_mode', 'v_toggle_salvage_mode'],
    v_mining_throttle: ['v_increase_mining_throttle'],
  };
  // Lo que esa palanca no tiene (una segunda seta) o viene siempre encendido (un interruptor puesto) no sirve para asignar
  function falta(lado, e) {
    if (arteDe(lado) === 'pedales') return true; // los pedales los asigna el jugador
    const m = mandoDe(lado), h = /^hat(\d+)_/.exec(e), b = /^button(\d+)$/.exec(e);
    return h ? Number(h[1]) > est.palancas[lado].setas : b ? (DECK && !!m && Number(b[1]) > m.botones) || !!(m?.b || est.fijos?.[lado] || []).includes(Number(b[1])) : !!m && m.ejes[e] == null;
  }
  function perfilOrden(solo) {
    for (const lado of ['izq', 'der']) for (const [e, id] of Object.entries(ORDEN[lado]).sort(([a], [b]) => falta(lado, a) - falta(lado, b)).map(([e, id]) => [ejeReal(lado, e), id])) {
      const k = `js${est.palancas[lado].js}_${e}`, no = falta(lado, e);
      if (solo && (est.asig[id] || (IGUALES[id] || []).some((x) => est.asig[x]))) continue; // ya la tienes (o una que hace lo mismo)
      if (no || (solo && accionDe(k))) { // "rellenar": no pisa lo tuyo; busca un botón libre de esa palanca
        const js = `js${est.palancas[lado].js}`, usados = new Set([...Object.values(est.asig), ...extra.map((x) => x[2])]);
        let libre = null;
        for (let b = 1; b <= est.palancas[lado].botones && !libre; b++) if (!usados.has(`${js}_button${b}`) && !falta(lado, `button${b}`)) libre = `${js}_button${b}`;
        if (libre && !/^(x|y|z|rot[xyz]|slider\d)$/.test(e)) est.asig[id] = libre;
        continue;
      }
      for (const [a, v] of Object.entries(est.asig)) if (v === k) delete est.asig[a];
      est.asig[id] = k;
    }
    pintar();
  }
  const TIPOS = { hosas: { izq: 'solr', der: 'solr' }, hotas: { izq: 'acelerador', der: 'palanca' }, otro: { izq: 'palanca', der: 'palanca' } }; // el dibujo cuando no hay nada conectado
  const LADO = { izq: 'izquierda', der: 'derecha' };
  const tipo = () => TIPOS[est.tipo] ? est.tipo : 'hosas';
  // ---------- 🖼️ Qué dibujo le toca a cada mando: el que eligió el jugador, si no el de su nombre, si no el tipo de arriba ----------
  const ARTES = { solr: 'SOL-R 2', palanca: 'Palanca', inclinada: 'Palanca inclinada', acelerador: 'Acelerador', pedales: 'Pedales', gladiator: 'Gladiator (Kosmosima / EVO)', gladiator_ac: 'Gladiator Kosmosima en ángulo (como acelerador)', scg: 'Gladiator SCG', t16: 'T.16000M', stecs: 'STECS', stem: 'STECS + STEM' };
  // ✨ Mandos con 3D propio (mandos3d.js). En plano usan el dibujo de su tipo, y los puntos que se llaman igual comparten número.
  const EN3D = { gladiator: 'palanca', gladiator_ac: 'inclinada', scg: 'palanca', t16: 'palanca', stecs: 'acelerador', stem: 'acelerador' };
  const POR_CODIGO = { '044FB10A': 't16', '044F0422': 'solr', '044F042A': 'solr', '044FB687': 'acelerador', '044F0404': 'acelerador', '0738A215': 'acelerador', '0738A221': 'acelerador', '33440197': 'acelerador' };
  const adivinar = (m) => POR_CODIGO[m.disp] || (/sol-?r/i.test(m.nombre) ? 'solr' : /gladiator/i.test(m.nombre) ? (/\bscg\b|space combat/i.test(m.nombre) ? 'scg' : 'gladiator') : /t\.?16000/i.test(m.nombre) && !/throttle|twcs/i.test(m.nombre) ? 't16' : /s-?tecs/i.test(m.nombre) ? (/stem/i.test(m.nombre) ? 'stem' : 'stecs') : /omni|\bota?\b/i.test(m.nombre) ? 'inclinada' : /pedal|rudder|tfrp|\btpr\b/i.test(m.nombre) ? 'pedales' : /throttle|twcs|stecs|\btqs?\b|quadrant|acelerador/i.test(m.nombre) ? 'acelerador' : /stick|gladiator|gunfighter|t\.?16000|palanca/i.test(m.nombre) ? 'palanca' : '');
  const modeloDe = (m) => m.disp || m.nombre;
  const mandoDe = (lado) => mandos.find((m) => lados[m.id] === lado);
  const arteDe = (lado) => EN3D[figuraDe(lado)] || figuraDe(lado); // el dibujo plano
  const forma3d = (lado) => { const f = figuraDe(lado); return est.tres !== false && window.Ignis3D && (f === 'solr' || window.Ignis3D.modelos?.[f]) ? f : ''; }; // el 3D que se está viendo
  function figuraDe(lado) {
    const m = mandoDe(lado);
    if (!m) return ARTES[est.arte?.[lado]?.tipo] ? est.arte[lado].tipo : TIPOS[tipo()][lado]; // el último que estuvo conectado
    const t = TIPOS[tipo()][lado];
    return ARTES[est.dibujos?.[modeloDe(m)]] ? est.dibujos[modeloDe(m)] : adivinar(m) || (t === 'solr' ? 'palanca' : t);
  }
  const tituloDe = (lado) => ({ acelerador: '🎚️ Acelerador', pedales: '🦶 Pedales' }[arteDe(lado)] || '🕹️ Palanca') + ({ solr: 1, palanca: 1, inclinada: 1 }[arteDe(lado)] ? ' ' : ' · ') + LADO[lado];
  // Cada fabricante usa un eje distinto para el acelerador y los pedales: se propone uno y el jugador lo cambia si no es ese ("-z" = al revés).
  function motorDe(lado) {
    const m = mandoDe(lado), g = m && est.motor?.[modeloDe(m)];
    if (g) return g; // eje elegido por el jugador
    return (arteDe(lado) === 'pedales' ? ['rotz', 'z', 'x'] : ['z', 'slider1', 'slider2', 'rotz', 'y', 'x']).find((e) => !m || m.ejes[e] != null) || 'z';
  }
  // 🕹️ Mini palanca del pulgar: 'rotx,roty' ("-" = al revés), 'hat1' si el mando la manda como seta, o '' si no tiene. Se propone una y el jugador la enseña si no es esa.
  function miniDe(lado) {
    const m = mandoDe(lado), g = m && est.mini?.[modeloDe(m)], a = arteDe(lado);
    if (g != null) return g;
    if (a === 'pedales') return '';
    const motor = a === 'acelerador' ? motorDe(lado).replace('-', '') : '';
    return (a === 'acelerador' ? ['x,y', 'rotx,roty'] : ['rotx,roty']).find((p) => p.split(',').every((e) => e !== motor && (!m || m.ejes[e] != null))) || '';
  }
  const ejesMini = (lado) => { const p = miniDe(lado).split(','); return p.length === 2 ? p.map((e) => e.replace('-', '')) : []; };
  function valorMini(lado, m) { // [derecha, abajo] de −1 a 1
    const g = miniDe(lado), h = /^hat(\d+)$/.exec(g);
    if (!m || !g) return [0, 0];
    if (h) { const d = m.hat?.[h[1] - 1] || ''; return [/right/.test(d) - /left/.test(d), /down/.test(d) - /up/.test(d)]; }
    return g.split(',').map((e) => { const x = (m.ejes[e.replace('-', '')] || 0) * (e[0] === '-' ? -1 : 1); return Math.abs(x) < .015 ? 0 : x; });
  }
  let apr = null; // enseñando la mini palanca: { id, modelo, base, paso, eje, desde }
  function decirMini(t) { $('mn-ultimo').textContent = t; const b = document.querySelector('.mn-pad .aprendiendo'); if (b) b.textContent = t; }
  function empezarMini(m) {
    apr = { id: m.id, modelo: modeloDe(m), base: { ...m.ejes }, paso: 1, desde: Date.now() }; pintarPads();
    decirMini('🕹️ 1 de 2: empuja la mini palanca hacia la DERECHA y suéltala.');
  }
  function aprenderMini(l, eventos) {
    const m = l.find((x) => x.id === apr.id), fin = (t) => { apr = null; mostrar.lista = null; pintarPads(); pintar(); $('mn-ultimo').textContent = t; };
    if (!m) return fin('⚠️ Se desconectó el mando. Conéctalo y prueba otra vez.');
    if (Date.now() - apr.desde > 30000) return fin('⏱️ No vi moverse la mini palanca, así que lo dejé como estaba.');
    const ev = eventos.find((x) => x.id === apr.id)?.e, h = /^(hat\d+)_/.exec(ev || '');
    if (h) { (est.mini ??= {})[apr.modelo] = h[1]; return fin(`✅ Listo: tu mini palanca funciona como la seta ${h[1].slice(3)}.`); }
    const cambio = Object.keys(m.ejes).filter((e) => m.ejes[e] != null && apr.base[e] != null).map((e) => [e, m.ejes[e] - apr.base[e]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    if (apr.paso === 1) {
      const [e, d] = cambio[0] || []; if (e && Math.abs(d) > .5) { apr.eje = e; apr.x = (d < 0 ? '-' : '') + e; apr.paso = 1.5; decirMini('👍 Suéltala…'); return; }
      const b = /^button(\d+)$/.exec(ev || ''); if (b) decirMini(`🔘 Eso mandó el botón ${b[1]}. Si es tu mini palanca, tu mando la usa como botones: enséñala con «📍 Enseñar los botones».`);
    } else if (apr.paso === 1.5) { if (cambio.every(([, d]) => Math.abs(d) < .25)) { apr.paso = 2; decirMini('🕹️ 2 de 2: ahora empújala hacia ARRIBA y suéltala.'); } }
    else {
      const [e, d] = cambio.find(([k]) => k !== apr.eje) || []; if (!e || Math.abs(d) <= .5) return;
      (est.mini ??= {})[apr.modelo] = `${apr.x},${d > 0 ? '-' : ''}${e}`; fin(`✅ Listo: ya reconozco tu mini palanca (${apr.eje.toUpperCase()} y ${e.toUpperCase()}).`);
    }
  }
  function ejeReal(lado, e) { // «Rellenar» pone el acelerador en el eje que de verdad lo mueve
    if (arteDe(lado) !== 'acelerador') return e;
    const g = motorDe(lado).replace('-', ''), suyo = juego() === 'elite' ? 'z' : 'y'; // donde va el avance en cada juego
    return e === suyo ? g : e === g ? suyo : e;
  }
  // ---------- 🎮 El juego: cada uno con sus acciones, su archivo y lo que le asignaste ----------
  const juego = () => (est.juego === 'elite' ? 'elite' : 'sc');
  const topeDe = (p) => (juego() === 'elite' ? Math.min(TOPE, p.botones) : p.botones);
  const ACC = { sc: [], elite: [] };
  const vacio = () => ({ aprendido: {}, original: null, textoOriginal: '', extra: [], doc: null });
  const guardado = { sc: vacio(), elite: vacio() }; // lo leído de cada juego mientras está abierto el otro
  function usarJuego(j) {
    const de = juego();
    if (de !== j) {
      guardado[de] = { aprendido, original, textoOriginal, extra, doc };
      ({ aprendido, original, textoOriginal, extra, doc } = guardado[j]);
      est.otros ??= {};
      est.otros[de] = { asig: est.asig, nombre: est.nombre };
      const o = est.otros[j] || {};
      est.asig = o.asig || {}; est.nombre = o.nombre || (j === 'elite' ? 'Ignis' : 'Ignis SOL-R 2');
      delete est.otros[j];
      est.juego = j; sel = null; $('mn-panel').dataset.sel = '';
    }
    A = ACC[j]; porId = new Map(A.map((a) => [a.id, a]));
    pintarJuego();
  }
  function pintarJuego() {
    const e = juego() === 'elite';
    document.querySelectorAll('[data-juego]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.juego === juego()));
    document.querySelectorAll('.solo-sc').forEach((x) => { x.hidden = e; });
    document.querySelectorAll('.solo-elite').forEach((x) => { x.hidden = !e; });
    $('mn-cargado').textContent = '';
    $('mn-izq-vivo').dataset.hecho = $('mn-der-vivo').dataset.hecho = '';
  }
  async function elegirJuego(j) { // el botón grande: cambia de juego, lee su archivo y rellena lo vacío
    usarJuego(j);
    if (DECK && !doc) await deckLeer(true); // si ya está leído, no pisa lo que cambiaste
    const antesHabia = Object.keys(est.asig).length;
    rellenarTodo();
    pintarOpciones();
    const libres = ['izq', 'der'].reduce((n, l) => n + entradas(l).filter((x) => /_button\d+$/.test(x.k) && !accionDe(x.k) && !falta(l, x.k.replace(/^js\d+_/, ''))).length, 0);
    $('mn-ultimo').textContent = `✅ ${j === 'elite' ? 'Elite Dangerous' : 'Star Citizen'}: ${antesHabia ? `respeté tus ${antesHabia} asignaciones y ` : ''}agregué ${Object.keys(est.asig).length - antesHabia}.${libres ? ` ${libres === 1 ? 'Queda 1 botón libre' : `Quedan ${libres} botones libres`} para lo que quieras.` : ' No queda ningún botón vacío.'} Revísalo y pulsa «Revisar y guardar»: todavía no cambié nada en el juego.`;
  }
  function ocupada(k, grupo) { return Object.entries(est.asig).some(([id, v]) => v === k && grupoDe(id) === grupo); }
  function poner(id, k) { // solo si la acción está libre y la entrada no hace ya otra cosa en ese mismo modo
    if (!porId.has(id) || est.asig[id] || (IGUALES[id] || []).some((x) => est.asig[x]) || ocupada(k, grupoDe(id))) return false;
    est.asig[id] = k; return true;
  }
  function rellenarTodo() {
    const j = juego();
    if (j === 'elite') {
      const sc = est.otros?.sc?.asig || {};
      for (const lado of ['izq', 'der']) for (const [e, id] of Object.entries(ELITE[lado]).map(([e, id]) => [ejeReal(lado, e), id])) if (!falta(lado, e)) poner(id, `js${est.palancas[lado].js}_${e}`);
      for (const [de, a] of TRADUCE) {
        const m = /^js(\d+)_(button(\d+))$/.exec(sc[de] || ''), lado = m && ['izq', 'der'].find((l) => est.palancas[l].js === Number(m[1]));
        if (lado && Number(m[3]) <= topeDe(est.palancas[lado]) && !falta(lado, m[2])) poner(a, sc[de]);
      }
    } else perfilOrden(true);
    const usados = new Set([...Object.values(est.asig), ...extra.map((x) => x[2])]);
    const pendientes = { izq: RELLENO[j].izq.split(' '), der: RELLENO[j].der.split(' ') };
    for (const lado of ['der', 'izq', 'der', 'izq']) { // segunda vuelta: lo que no cupo en una palanca pasa a la otra
      const lista = pendientes[lado], otra = lado === 'der' ? 'izq' : 'der';
      const todos = [...Array.from({ length: topeDe(est.palancas[lado]) }, (_, i) => `button${i + 1}`), ...HAT.map(([d]) => `hat1_${d}`)];
      for (const e of todos) {
        const k = `js${est.palancas[lado].js}_${e}`;
        if (usados.has(k) || falta(lado, e)) continue;
        while (lista.length && !poner(lista[0], k)) lista.shift();
        if (!lista.length) break;
        lista.shift(); usados.add(k);
      }
      pendientes[otra].push(...lista.splice(0));
    }
    if (j === 'elite') for (const [de, l] of Object.entries(PAREJAS)) if (est.asig[de]) for (const id of l) poner(id, est.asig[de]);
    pintar();
  }
  let sel = null; // entrada elegida: "js1_button3"
  function leer() { try { return JSON.parse(localStorage.getItem(GUARDA)); } catch { return null; } }
  const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify(est)); } catch {} };

  // ---------- Entradas de cada palanca ----------
  function entradas(lado) {
    const p = est.palancas[lado], js = `js${p.js}`, l = [];
    const solr = arteDe(lado) === 'solr';
    const mini = ejesMini(lado), mapa = solr ? mapaDe(lado) : {}, rueda = { [mapa.rs]: ' · Ruedita ⬆️', [mapa.bc]: ' · Ruedita (apretar)', [mapa.rb]: ' · Ruedita ⬇️' };
    for (const [e, n] of EJES) l.push({ k: `${js}_${e}`, n: mini[0] === e ? `Mini palanca ↔ (${e.toUpperCase()})` : mini[1] === e ? `Mini palanca ↕ (${e.toUpperCase()})` : solr && !/^rot[xy]$/.test(e) ? n : { rotz: 'Eje de giro Z', z: 'Eje Z', rotx: 'Eje de giro X', roty: 'Eje de giro Y' }[e] || n, tipo: 'eje' });
    if (!solr) l.push({ k: `${js}_slider2`, n: 'Segunda rueda / deslizador', tipo: 'eje' });
    for (let s = 1; s <= p.setas; s++) for (const [d, ico] of HAT) l.push({ k: `${js}_hat${s}_${d}`, n: `Seta ${s} ${ico}`, tipo: 'boton' });
    for (let b = 1; b <= topeDe(p); b++) l.push({ k: `${js}_button${b}`, n: `Botón ${b}${rueda[`button${b}`] || ''}`, tipo: 'boton' });
    return l;
  }
  function nombreEntrada(k) {
    const lado = ['izq', 'der'].find((l) => k.startsWith(`js${est.palancas[l].js}_`));
    const e = lado && entradas(lado).find((x) => x.k === k);
    return `${lado === 'izq' ? '🕹️ Izquierda' : lado === 'der' ? '🕹️ Derecha' : k.split('_')[0]} · ${e ? e.n : k}`;
  }
  const accionDe = (k) => Object.entries(est.asig).find(([, v]) => v === k)?.[0];
  // 🔴 Teclas que chocan (31 de diciembre de 2026, lista del Claude de escritorio): una entrada con dos acciones o más en el MISMO modo
  // (a pie y en nave pueden repetirse). Sale en rojo en el dibujo, en el panel del botón y en «Revisar y guardar».
  // Ojo: el juego deja una al tocar y otra al mantener en el mismo botón; aquí no se sabe, por eso es un aviso y no se borra nada.
  const chocanCon = (k, id) => Object.entries(est.asig).filter(([x, v]) => v === k && x !== id && grupoDe(x) === grupoDe(id)).map(([x]) => x);
  function choques() {
    const por = {};
    for (const [id, k] of Object.entries(est.asig)) (por[`${grupoDe(id)}|${k}`] ??= []).push(id);
    return Object.entries(por).filter(([, l]) => l.length > 1).map(([gk, l]) => ({ k: gk.slice(gk.indexOf('|') + 1), grupo: gk.slice(0, gk.indexOf('|')), ids: l }));
  }
  const chocaEn = (k) => !!k && Object.values(choques()).some((c) => c.k === k);
  const accionesDe = (k) => Object.entries(est.asig).filter(([, v]) => v === k).map(([id]) => id);
  const grupoDe = (id) => aprendido[id] || porId.get(id)?.map || '';
  const nombresDe = (k) => accionesDe(k).map((id) => porId.get(id)?.n || id).join(' · ');
  function pintarPalanca(lado) {
    const p = est.palancas[lado];
    const prod = productos[p.js];
    $(`mn-${lado}-info`).textContent = prod ? `Instancia js${p.js} · ${prod}` : `Instancia js${p.js}`;
    const solr = arteDe(lado) === 'solr', puntos = todosDe(lado);
    $(`mn-${lado}-t`).textContent = tituloDe(lado);
    const f3 = forma3d(lado), m3 = f3 ? lienzo3d(lado, f3) : null, tiene3d = window.Ignis3D && (solr || window.Ignis3D.modelos?.[figuraDe(lado)]);
    $(`mn-${lado}-dib`).innerHTML = tiene3d || solr ? `<div class="mn-vistas" role="group" aria-label="Vista">${solr || m3 ? `<button type="button" data-vista="frente" data-lado="${lado}" aria-pressed="${vista(lado) === 'frente'}">Frente</button><button type="button" data-vista="atras" data-lado="${lado}" aria-pressed="${vista(lado) === 'atras'}">${solr || arteDe(lado) === 'palanca' ? 'Atrás · gatillos' : 'Atrás · dedos'}</button>` : ''}${m3 ? `<button type="button" data-cam3d="${lado}">Lado</button>` : ''}${window.Ignis3D ? `<button type="button" data-tres="${m3 ? '' : '1'}">${m3 ? '🖼️ Ver en 2D' : '✨ Ver en 3D'}</button>` : ''}</div>` + (m3 ? dibujo3d(lado) : solr ? dibujo(lado) : dibujoPropio(lado)) : dibujoPropio(lado);
    if (m3) montar3d(lado, m3);
    const mapa = mapaDe(lado), hechos = puntos.filter((x) => mapa[x[0]]).length;
    const lst = entradas(lado), puestos = lst.filter((x) => accionDe(x.k)).length;
    $(`mn-${lado}-av`).innerHTML = (puntos.length ? `📍 Botones reconocidos en el dibujo: <b>${hechos} de ${puntos.length}</b> · ` : '') + `Con acción: <b>${puestos}</b><i><b style="width:${puntos.length ? Math.round(hechos / puntos.length * 100) : Math.round(puestos / lst.length * 100)}%"></b></i>`;
    $(`mn-${lado}-copia`).innerHTML = botonCopiar(lado);
    $(`mn-${lado}`).innerHTML = entradas(lado).map((x) => {
      const n = nombresDe(x.k);
      return `<button type="button" class="mn-in${n ? ' puesto' : ''}${chocaEn(x.k) ? ' choca' : ''}${sel === x.k ? ' elegido' : ''}${x.tipo === 'eje' ? ' eje' : ''}" data-in="${x.k}" title="${esc(n)}"><small>${esc(x.n)}</small><b>${n ? esc(n) : '—'}</b></button>`;
    }).join('');
    marcados[lado] = null; // el dibujo es nuevo: vuelve a encender lo apretado
    $(`mn-${lado}-dib`).querySelector('.mn-dibujo')?.addEventListener('keydown', (ev) => { const g = ev.target.closest('[data-punto]'); if (g && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); enPunto(g.dataset.lado, g.dataset.punto); } });
  }
  // ---------- 🖼️ Dibujo propio con la forma de la SOL-R 2 (no es la foto del fabricante) ----------
  // Cada punto se "enseña": tocas el punto y aprietas ese botón en la palanca → queda guardado (est.palancas[lado].mapa).
  const PUNTOS = [ // id, x, y sobre img/mandos/palanca-izq.webp (576 × 864); palanca-der.webp es su espejo (x = 576 − x)
    ['hi', 241, 142, 'h', 'Seta de arriba, lado de afuera'], ['hd', 363, 140, 'h', 'Seta de arriba, lado de adentro'],
    ['hc', 302, 127, 'h', 'Mini palanca del centro'], ['bi', 259, 187, 'b', 'Botón naranja de afuera'], ['bd', 345, 187, 'b', 'Botón naranja de adentro'],
    ['rs', 303, 198, 'p', 'Ruedita del pulgar: girar arriba (adelante)'], ['bc', 303, 222, 'b', 'Ruedita del pulgar: apretar'], ['rb', 303, 246, 'p', 'Ruedita del pulgar: girar abajo (atrás)'],
    ['b1', 112, 567, 'b', 'Base de afuera: interruptor 1'], ['b2', 167, 567, 'b', 'Base de afuera: interruptor 2'],
    ['b3', 110, 601, 'b', 'Base de afuera: botón 3'], ['b4', 166, 601, 'b', 'Base de afuera: botón 4'], ['b5', 108, 629, 'b', 'Base de afuera: botón 5'], ['b6', 166, 629, 'b', 'Base de afuera: botón 6'],
    ['b7', 440, 567, 'b', 'Base de adentro: interruptor 1'], ['b8', 495, 567, 'b', 'Base de adentro: interruptor 2'],
    ['b9', 441, 601, 'b', 'Base de adentro: botón 3'], ['b10', 498, 601, 'b', 'Base de adentro: botón 4'], ['b11', 442, 629, 'b', 'Base de adentro: botón 5'], ['b12', 500, 629, 'b', 'Base de adentro: botón 6'],
    ['ru', 132, 651, 'r', 'Perilla de afuera'], ['pa', 474, 651, 'r', 'Perilla de adentro'],
  ];
  // Vista de atrás (palanca-*-atras.webp, misma medida; las dos palancas van igual, sin espejo)
  const ATRAS = [
    ['pnu', 303, 258, 'p', 'Parte negra del gatillo hacia arriba'], ['pnd', 303, 277, 'p', 'Parte negra del gatillo hacia abajo'],
    ['ga1', 292, 305, 'p', 'Gatillo naranja: primera etapa'], ['ga2', 314, 305, 'p', 'Gatillo naranja: hasta el fondo'],
    ['ab', 360, 160, 'b', 'Botón de atrás de la cabeza'],
  ];
  const TODOS = [...PUNTOS, ...ATRAS];
  // Dibujos propios por tipo de mando (img/mandos/<tipo>-base.webp y -mango.webp, ilustraciones del dueño). El sexto dato: el punto va en la parte que se mueve.
  const PROPIOS = {
    palanca: [['gt', 212, 276, 'b', 'Gatillo', 1], ['s1', 204, 153, 'h', 'Seta izquierda', 1], ['s2', 282, 128, 'h', 'Mini palanca del centro', 1], ['s3', 361, 151, 'h', 'Seta derecha', 1], ['c1', 228, 212, 'b', 'Botón naranja izquierdo', 1], ['c2', 339, 211, 'b', 'Botón naranja derecho', 1], ['c3', 284, 256, 'b', 'Rueda del centro', 1], ['c4', 208, 362, 'b', 'Botón del costado', 1],
      ['k1', 95, 596, 'b', 'Base: botón 1'], ['k2', 146, 593, 'b', 'Base: botón 2'], ['k3', 91, 629, 'b', 'Base: botón 3'], ['k4', 143, 626, 'b', 'Base: botón 4'], ['k5', 87, 665, 'b', 'Base: botón 5'], ['k6', 140, 661, 'b', 'Base: botón 6'], ['k7', 429, 588, 'b', 'Base: botón 7'], ['k8', 479, 590, 'b', 'Base: botón 8'], ['k9', 433, 622, 'b', 'Base: botón 9'], ['k10', 483, 624, 'b', 'Base: botón 10'], ['k11', 436, 657, 'b', 'Base: botón 11'], ['k12', 488, 659, 'b', 'Base: botón 12'], ['k13', 110, 710, 'b', 'Base: perilla'], ['k14', 473, 705, 'b', 'Base: selector']],
    acelerador: [['s1', 466, 248, 'h', 'Seta del medio', 1], ['s2', 505, 213, 'h', 'Seta de arriba', 1], ['s3', 501, 300, 'h', 'Seta de abajo', 1], ['c1', 427, 289, 'b', 'Botón naranja de arriba', 1], ['c2', 402, 391, 'b', 'Botón naranja de abajo', 1], ['c3', 431, 342, 'b', 'Interruptor del pulgar', 1], ['c4', 460, 371, 'b', 'Botón rojo', 1], ['c5', 467, 140, 'b', 'Rueda de arriba', 1], ['c6', 63, 281, 'b', 'Rueda del mango izquierdo', 1],
      ['k1', 110, 482, 'b', 'Base: control 1'], ['k2', 174, 482, 'b', 'Base: control 2'], ['k3', 400, 482, 'b', 'Base: control 3'], ['k4', 460, 482, 'b', 'Base: control 4'], ['k5', 116, 538, 'b', 'Base: control 5'], ['k6', 158, 543, 'b', 'Base: control 6'], ['k7', 114, 601, 'b', 'Base: control 7'], ['k8', 152, 600, 'b', 'Base: control 8'], ['k9', 112, 633, 'b', 'Base: control 9'], ['k10', 151, 632, 'b', 'Base: control 10'], ['k11', 431, 538, 'b', 'Base: control 11'], ['k12', 478, 537, 'b', 'Base: control 12'], ['k13', 434, 570, 'b', 'Base: control 13'], ['k14', 482, 569, 'b', 'Base: control 14'], ['k15', 436, 601, 'b', 'Base: control 15'], ['k16', 486, 600, 'b', 'Base: control 16'], ['k17', 438, 643, 'b', 'Base: control 17'], ['k18', 494, 645, 'b', 'Base: control 18'], ['k19', 80, 685, 'b', 'Base: control 19'], ['k20', 138, 695, 'b', 'Base: control 20'], ['k21', 81, 738, 'b', 'Base: control 21'], ['k22', 135, 751, 'b', 'Base: control 22'], ['k23', 212, 711, 'b', 'Base: control 23'], ['k24', 285, 703, 'b', 'Base: control 24'], ['k25', 445, 691, 'b', 'Base: control 25'], ['k26', 501, 706, 'b', 'Base: control 26'], ['k27', 450, 741, 'b', 'Base: control 27']],
    inclinada: [['gt', 231, 267, 'b', 'Gatillo', 1], ['s1', 201, 141, 'h', 'Seta izquierda', 1], ['s2', 260, 116, 'h', 'Mini palanca del centro', 1], ['s3', 309, 93, 'h', 'Seta derecha', 1], ['c1', 244, 185, 'b', 'Botón naranja izquierdo', 1], ['c2', 324, 143, 'b', 'Botón naranja derecho', 1], ['c3', 294, 176, 'b', 'Interruptor de la cabeza', 1], ['c4', 283, 299, 'b', 'Botón del pulgar', 1],
      ['k1', 122, 603, 'b', 'Base: botón 1'], ['k2', 170, 604, 'b', 'Base: botón 2'], ['k3', 115, 640, 'b', 'Base: botón 3'], ['k4', 164, 642, 'b', 'Base: botón 4'], ['k5', 109, 677, 'b', 'Base: botón 5'], ['k6', 159, 680, 'b', 'Base: botón 6'], ['k7', 423, 618, 'b', 'Base: botón 7'], ['k8', 471, 620, 'b', 'Base: botón 8'], ['k9', 424, 655, 'b', 'Base: botón 9'], ['k10', 475, 657, 'b', 'Base: botón 10'], ['k11', 425, 692, 'b', 'Base: botón 11'], ['k12', 476, 696, 'b', 'Base: botón 12'], ['k13', 130, 729, 'b', 'Base: perilla'], ['k14', 450, 743, 'b', 'Base: selector']],
    pedales: [],
  };
  const PIVOTE = { palanca: [288, 628], inclinada: [295, 619] }; // donde el mango entra en la base
  const PANTALLA = { palanca: [290, 733], acelerador: [326, 758], inclinada: [289, 755] }; // la pantallita del dibujo dice lo último que apretaste
  const MINI = { palanca: [282, 124, 21], inclinada: [260, 112, 21], acelerador: [466, 248, 17] }; // x, y y radio de la mini palanca en cada dibujo
  const PUNTOS3D = Object.fromEntries(Object.entries(window.Ignis3D?.puntos || {}).map(([f, l]) => [f, l.map(([id, forma, n, atras]) => [id, 0, 0, forma, n, 0, atras])]));
  const todosDe = (lado) => PUNTOS3D[forma3d(lado)] || PROPIOS[arteDe(lado)] || TODOS;
  const deAtras = (lado, id) => PUNTOS3D[forma3d(lado)] ? !!todosDe(lado).find((x) => x[0] === id)?.[6] : arteDe(lado) === 'solr' && ATRAS.some((x) => x[0] === id);
  const vista = (lado) => (arteDe(lado) === 'solr' || forma3d(lado)) && (est.vista ??= {})[lado] === 'atras' ? 'atras' : 'frente';
  let ensenar = null; // { lado, id } esperando que aprietes el botón
  const RUEDITA = { rs: 'button37', bc: 'button36', rb: 'button38' }; // de fábrica en las SOL-R 2 (lo comprobó el dueño con las suyas)
  function mapaDe(lado) { // cada modelo guarda el suyo: cambiar de mando no borra lo que ya enseñaste
    const p = est.palancas[lado], a = arteDe(lado);
    if (a === 'solr') {
      const mapa = p.mapa ??= {};
      if (p.ruedita !== 2) { if (mapa.bc === 'button38' && (!mapa.rb || mapa.rb === 'button36')) { delete mapa.bc; delete mapa.rb; } p.ruedita = 2; } // una versión de prueba los tenía al revés
      // la ruedita ya viene puesta, salvo que el jugador haya enseñado otra cosa
      if (!mapa.bc || mapa.bc === RUEDITA.bc) for (const [id, b] of Object.entries(RUEDITA)) if (!mapa[id] && !Object.values(mapa).includes(b)) mapa[id] = b;
      return mapa;
    }
    const m = mandoDe(lado);
    return (p.mapas ??= {})[`${a}:${m ? modeloDe(m) : est.arte?.[lado]?.modelo || ''}`] ??= {};
  }
  // 📥 Copiar lo enseñado de una palanca a la otra: solo si llevan el mismo dibujo, y solo los puntos vacíos (lo ya enseñado se respeta).
  let copiado = null; // { lado, puntos } de la última copia, para deshacerla
  function porCopiar(lado) {
    const otro = lado === 'izq' ? 'der' : 'izq', p = est.palancas[lado];
    if (arteDe(lado) !== arteDe(otro)) return [];
    const mio = mapaDe(lado), usados = new Set(Object.values(mio)), cabe = (e) => { const m = /^(button|hat)(\d+)$/.exec(e); return m && Number(m[2]) <= (m[1] === 'hat' ? p.setas : p.botones); };
    return Object.entries(mapaDe(otro)).filter(([id, e]) => !mio[id] && !usados.has(e) && cabe(e) && todosDe(lado).some((x) => x[0] === id));
  }
  function botonCopiar(lado) {
    const n = porCopiar(lado).length, otro = LADO[lado === 'izq' ? 'der' : 'izq'];
    return (n ? `<button type="button" class="mn-mini-b" data-copiar-mapa="${lado}">📥 Copiar ${n === 1 ? '1 número' : n + ' números'} de la ${otro}</button>` : '') + (copiado?.lado === lado ? `<button type="button" class="mn-mini-b" data-descopiar="1">↩️ Deshacer la copia</button>` : '');
  }
  function copiarMapa(lado) {
    const l = porCopiar(lado); if (!l.length) return;
    Object.assign(mapaDe(lado), Object.fromEntries(l)); copiado = { lado, puntos: l, mapa: mapaDe(lado) }; pintar();
    $('mn-ultimo').textContent = `📥 Copié ${l.length === 1 ? '1 número' : l.length + ' números'} a la ${LADO[lado]}. Aprieta unos cuantos botones y mira si se enciende el punto correcto; si uno no es, toca ese punto y aprieta el botón bueno.`;
  }
  function descopiarMapa() {
    if (!copiado) return;
    for (const [id, e] of copiado.puntos) if (copiado.mapa[id] === e) delete copiado.mapa[id]; // lo que corrigió después se queda
    copiado = null; pintar(); $('mn-ultimo').textContent = '↩️ Quité los números copiados.';
  }
  function hacerPunto(lado, X) {
    const js = `js${est.palancas[lado].js}`, mapa = mapaDe(lado);
    return ([id, x0, y, f, pista]) => {
      const x = X(x0);
      const e = mapa[id]; // 'button35' | 'hat1'
      const k = e ? `${js}_${e.startsWith('hat') ? e + '_up' : e}` : '';
      const a = k && porId.get(accionDe(k));
      const esp = ensenar && ensenar.lado === lado && ensenar.id === id;
      const cls = `z${esp ? ' esperando' : ''}${k && sel && sel.startsWith(`${js}_${e}`) ? ' elegido' : ''}${a ? ' puesto' : ''}${chocaEn(k) ? ' choca' : ''}`;
      const r = f === 'h' ? 22 : f === 'r' || f === 'l' ? 20 : f === 'p' ? 9 : 13;
      const num = e ? e.replace('button', '').replace('hat', 'S') : '?';
      return `<g class="${cls}" data-punto="${id}" data-lado="${lado}" tabindex="0" role="button" aria-label="${esc(pista)}${a ? ': ' + esc(a.n) : ''}"><title>${esc(pista)}${a ? ' → ' + esc(a.n) : e ? '' : ' (sin enseñar)'}</title><circle cx="${x}" cy="${y}" r="${r}"/>${e ? `<text x="${x}" y="${y + 6}" text-anchor="middle">${esc(num)}</text>` : ''}</g>`;
    };
  }
  // ---------- ✨ La misma palanca en 3D (muestra; solr3d.js). El lienzo se guarda entre pinturas; los puntos son los de siempre, puestos encima. ----------
  const lienzos = {};
  function lienzo3d(lado, f) {
    if (lienzos[lado] && lienzos[lado].cual !== f && !lienzos[lado].perdido) { lienzos[lado].soltar(); delete lienzos[lado]; } // cambió el mando
    if (lienzos[lado]?.perdido) { lienzos[lado] = null; est.tres = false; $('mn-ultimo').textContent = '⚠️ La tarjeta de video soltó el dibujo en 3D. Volví al 2D; puedes activarlo otra vez.'; delete lienzos[lado]; return null; }
    if (!(lado in lienzos)) {
      try { lienzos[lado] = window.Ignis3D.crear(lado === 'der', f); } catch (e) { console.warn(e); lienzos[lado] = null; }
      if (!lienzos[lado]) { delete lienzos[lado]; est.tres = false; $('mn-ultimo').textContent = '⚠️ Esta PC o este navegador no puede mostrar el 3D. Sigue el dibujo en 2D.'; return null; }
    }
    return lienzos[lado];
  }
  function dibujo3d(lado) {
    const js = `js${est.palancas[lado].js}`, ficha = (t) => `<rect x="-38" y="-14" width="76" height="28" rx="14" class="ficha"/><text y="5" text-anchor="middle">${t}</text>`;
    const f = forma3d(lado), acel = arteDe(lado) === 'acelerador', g = motorDe(lado).replace('-', '');
    return `<div class="mn-3d" data-lado3d="${lado}"><svg class="mn-dibujo tres" viewBox="0 0 576 720" data-tres3d="${lado}"><title>${ARTES[f]} en 3D (modelo de la Orden, no oficial)</title>
      ${acel ? `<g data-ancla3d="motor">${z(js, g, ficha(g.toUpperCase()), '', 0, 0)}</g>` : `${z(js, 'x', '<path d="M10 330 H80 M10 330 l16 -12 M10 330 l16 12 M566 330 H496 M566 330 l-16 -12 M566 330 l-16 12" class="flecha"/>', 'X', 45, 310)}
      ${z(js, 'y', '<path d="M538 60 V120 M538 60 l-12 16 M538 60 l12 16 M538 120 l-12 -16 M538 120 l12 -16" class="flecha"/>', 'Y', 538, 48)}
      <g data-ancla3d="rotz">${z(js, 'rotz', ficha('Giro Z'), '', 0, 0)}</g>${f === 'solr' ? `<g data-ancla3d="z">${z(js, 'z', ficha('Palanca'), '', 0, 0)}</g>` : ''}`}
      ${todosDe(lado).map(hacerPunto(lado, (x) => x)).join('')}</svg><small>Arrastra para girarla · doble clic en un botón para cambiar su número</small></div>`;
  }
  function montar3d(lado, m3) {
    const caja = $(`mn-${lado}-dib`).querySelector('.mn-3d'), svg = caja.querySelector('svg');
    caja.prepend(m3.canvas);
    const lugar = [...svg.querySelectorAll('[data-punto], [data-ancla3d]')].map((g) => { const c = g.dataset.punto && g.querySelector('circle'); return { g, id: g.dataset.punto || g.dataset.ancla3d, x: c ? Number(c.getAttribute('cx')) : 0, y: c ? Number(c.getAttribute('cy')) : 0 }; });
    m3.alDibujar = () => { for (const l of lugar) { const p = m3.proyectar(l.id), ve = p?.ve; l.g.style.display = ve ? '' : 'none'; if (ve) l.g.setAttribute('transform', `translate(${(p.x * 576 - l.x).toFixed(1)} ${(p.y * 720 - l.y).toFixed(1)})`); } };
    if (m3.vista !== vista(lado)) { m3.vista = vista(lado); m3.camara(m3.vista); }
    m3.alDibujar(); // los puntos quedan en su lugar desde ya, sin parpadeo
    m3.alPerder = () => pintar();
    m3.pedir();
    let de = null; // arrastrar gira; un clic sin mover sigue eligiendo el punto
    caja.addEventListener('pointerdown', (e) => { if (e.button === 0) de = { x: e.clientX, y: e.clientY, va: false }; });
    caja.addEventListener('pointermove', (e) => {
      if (!de || !(e.buttons & 1)) { de = null; return; }
      const dx = e.clientX - de.x, dy = e.clientY - de.y;
      if (!de.va && Math.hypot(dx, dy) < 6) return;
      if (!de.va) { de.va = true; caja.setPointerCapture(e.pointerId); caja.classList.add('gira'); }
      de.x = e.clientX; de.y = e.clientY; m3.girar(dx, dy);
    });
    const fin = () => { de = null; caja.classList.remove('gira'); };
    caja.addEventListener('pointerup', fin); caja.addEventListener('pointercancel', fin);
    caja.addEventListener('dblclick', (e) => { if (!e.target.closest('.z')) m3.camara(vista(lado)); });
  }
  function dibujoPropio(lado) {
    const js = `js${est.palancas[lado].js}`, a = arteDe(lado), l = todosDe(lado), punto = hacerPunto(lado, (x) => x), im = (f) => `<image href="img/mandos/${f}.webp" width="576" height="864"/>`;
    const g = motorDe(lado).replace('-', ''), fijos = l.filter((p) => !p[5]).map(punto).join(''), movil = l.filter((p) => p[5]).map(punto).join('');
    const lcd = PANTALLA[a] ? `<text class="mn-lcd" x="${PANTALLA[a][0]}" y="${PANTALLA[a][1] + 7}" text-anchor="middle"></text>` : '';
    const cab = `<svg class="mn-dibujo propio" viewBox="0 0 576 864" data-arte="${a}" data-cx="${PIVOTE[a]?.[0] || 288}"><title>${ARTES[a]} (ilustración de la Orden)</title>${im(a + '-base')}`;
    // la mini palanca es un recorte del mismo dibujo que se corre un poquito
    const b = MINI[a], bolita = b && miniDe(lado) ? `<clipPath id="mn-bola-${lado}"><circle cx="${b[0]}" cy="${b[1]}" r="${b[2]}"/></clipPath><g class="mn-bola"><g clip-path="url(#mn-bola-${lado})">${im(a + '-mango')}</g><circle class="mn-mini" cx="${b[0]}" cy="${b[1]}" r="6"/></g>` : '';
    if (a === 'acelerador') return `${cab}${lcd}${fijos}<g data-mueve="1">${im('acelerador-mango')}${bolita}${movil}</g>${z(js, g, '<path d="M546 130 V400 M546 130 l-12 16 M546 130 l12 16 M546 400 l-12 -16 M546 400 l12 -16" class="flecha"/>', g.toUpperCase(), 546, 112)}</svg>`;
    if (a === 'pedales') return `${cab}<g data-mueve="1">${im('pedales-mango')}</g><g data-mueve="-1">${im('pedales-mango2')}</g>${z(js, g, '<path d="M200 770 H376 M200 770 l16 -12 M200 770 l16 12 M376 770 l-16 -12 M376 770 l-16 12" class="flecha"/>', g.toUpperCase(), 288, 812)}</svg>`;
    const [cx, cy] = PIVOTE[a];
    return `${cab}${lcd}<g class="mn-mango">${im(a + '-mango')}${bolita}${movil}</g><circle class="mn-giro" cx="${cx}" cy="${cy + 50}" r="9"/>${fijos}
      ${z(js, 'x', '<path d="M12 400 H90 M12 400 l16 -12 M12 400 l16 12 M564 400 H486 M564 400 l-16 -12 M564 400 l-16 12" class="flecha"/>', 'X', 50, 380)}${z(js, 'y', '<path d="M288 8 V50 M288 8 l-12 16 M288 8 l12 16" class="flecha"/>', 'Y', 314, 34)}
      ${z(js, 'rotz', `<ellipse cx="${cx}" cy="${cy}" rx="104" ry="58" class="flecha" stroke-dasharray="10 8"/>`, 'Giro Z', cx + 150, cy - 50)}</svg>`;
  }
  function dibujo(lado) {
    const js = `js${est.palancas[lado].js}`, espejo = lado === 'izq', atras = vista(lado) === 'atras';
    const X = (x) => atras ? (espejo ? x : x - 34) : espejo ? x : 576 - x; // en la foto de atrás, la derecha está 34 px más a la izquierda
    const punto = hacerPunto(lado, X);
    // La misma imagen dos veces: la base quieta y el mango, que se inclina con la palanca de verdad (moverDibujo).
    const img = `<image href="img/mandos/palanca-${espejo ? 'izq' : 'der'}${atras ? '-atras' : ''}.webp" width="576" height="864"/>`;
    const cx = X(302), px = (x) => cx + (espejo ? x - 302 : 302 - x); // contorno del mango: arriba holgado, pegado donde tapa la base
    const m = 'M' + [[60, -60], [560, -60], [560, 440], [386, 462], [383, 494], [362, 515], [374, 545], [372, 572], [345, 592], [262, 592], [235, 574], [235, 540], [246, 522], [186, 500], [180, 455], [60, 440]].map(([x, y]) => `${px(x)} ${y}`).join('L') + 'Z';
    const enMango = (p) => atras || p[2] < 500;
    return `<svg class="mn-dibujo" viewBox="0 0 576 864" data-cx="${cx}"><title>Palanca (ilustración de la Orden)</title>
      <defs><clipPath id="mn-m-${lado}"><path d="${m}"/></clipPath><clipPath id="mn-b-${lado}"><path clip-rule="evenodd" d="M0 0H576V864H0Z ${m}"/></clipPath></defs>
      <g clip-path="url(#mn-b-${lado})">${img}</g><ellipse cx="${cx}" cy="566" rx="62" ry="24" fill="#0a0c0e"/>
      <g class="mn-mango"><g clip-path="url(#mn-m-${lado})">${img}</g>${(atras ? ATRAS : PUNTOS).filter(enMango).map(punto).join('')}<circle class="mn-mini" cx="${X(302)}" cy="127" r="9"${atras ? ' visibility="hidden"' : ''}/></g>
      <circle class="mn-giro" cx="${cx}" cy="589" r="9"/><rect class="mn-pz" x="${cx - 34}" y="640" width="68" height="50" rx="8"/>
      ${atras ? '' : `
      ${z(js, 'x', '<path d="M20 400 H110 M20 400 l16 -12 M20 400 l16 12 M556 400 H466 M556 400 l-16 -12 M556 400 l-16 12" class="flecha"/>', 'X', 50, 380)}
      ${z(js, 'y', '<path d="M288 14 V60 M288 14 l-12 16 M288 14 l12 16" class="flecha"/>', 'Y', 314, 40)}
      ${z(js, 'rotz', `<ellipse cx="${X(302)}" cy="548" rx="78" ry="22" class="flecha" stroke-dasharray="10 8"/>`, 'Giro Z', X(302), 520)}
      ${z(js, 'z', `<rect x="${X(302) - 34}" y="640" width="68" height="50" rx="8" class="flecha"/>`, 'Palanca', X(302), 712)}
`}
      ${(atras ? ATRAS : PUNTOS).filter((p) => !enMango(p)).map(punto).join('')}
    </svg>`;
  }
  const z = (js, k, forma, txt, tx, ty) => `<g class="z eje${sel === `${js}_${k}` ? ' elegido' : ''}" data-in="${js}_${k}" role="button" aria-label="${esc(txt || k)}">${forma}${txt ? `<text x="${tx}" y="${ty}" text-anchor="middle">${esc(txt)}</text>` : ''}</g>`;
  let toque = {}; // el último punto tocado: dos toques seguidos (doble clic) lo reasignan
  function tocarPunto(lado, id) {
    const doble = toque.lado === lado && toque.id === id && Date.now() - toque.t < 500;
    toque = doble ? {} : { lado, id, t: Date.now() };
    if (!doble || modoEnsenar) { enPunto(lado, id); return; }
    if (ensenar?.cambia && ensenar.lado === lado && ensenar.id === id) { dejarDeEsperar(); return; }
    const e = mapaDe(lado)[id];
    ensenar = { lado, id, cambia: true };
    $('mn-ultimo').textContent = `✏️ Aprieta en tu mando de la ${LADO[lado]} el botón que va en «${todosDe(lado).find((p) => p[0] === id)[4]}»${e ? ` (ahora es ${e.replace('button', 'el botón ').replace('hat', 'la seta ')})` : ''}. Para dejarlo como está, pulsa Escape o doble clic otra vez.`;
    pintar();
  }
  function dejarDeEsperar() { ensenar = null; $('mn-ultimo').textContent = 'Lo dejé como estaba.'; pintar(); }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ensenar && !modoEnsenar) dejarDeEsperar(); });
  function enPunto(lado, id) {
    if (!modoEnsenar) ensenar = null; // tocar otro punto cancela lo que estaba esperando
    const e = mapaDe(lado)[id];
    if (modoEnsenar || !e) {
      ensenar = { lado, id };
      $('mn-ultimo').textContent = `📍 Ahora aprieta en tu mando de la ${LADO[lado]}: «${todosDe(lado).find((p) => p[0] === id)[4]}».`;
      pintar(); return;
    }
    sel = `js${est.palancas[lado].js}_${e.startsWith('hat') ? e + '_up' : e}`; $('mn-panel').dataset.sel = ''; pintar();
  }
  let modoEnsenar = false;
  function pintarLista() {
    if (!sel) { $('mn-panel').innerHTML = '<p class="nota" style="text-align:center;margin:2rem 0">👈 Toca un botón, una seta o un eje de tus palancas para elegir qué hace.</p>'; return; }
    const eje = /_(x|y|z|rot[xyz]|slider\d)$/.test(sel);
    const q = Ignis.normalizar($('mn-q')?.value || '');
    const actual = accionDe(sel);
    const lista = A.filter((a) => (eje ? a.tipo === 'eje' : a.tipo !== 'eje') && (!q || Ignis.normalizar(`${a.n} ${a.id}`).includes(q)));
    const grupos = {};
    for (const a of lista) (grupos[a.cat] ??= []).push(a);
    const cab = $('mn-panel').dataset.sel === sel && $('mn-q');
    if (!cab) {
      $('mn-panel').innerHTML = `<div class="mn-pcab"><h3>${esc(nombreEntrada(sel))}</h3>${actual ? '<button type="button" class="boton secundario chico" data-quitar>Quitar</button>' : ''}</div>
        <div id="mn-choca"></div><input type="search" id="mn-q" placeholder="Busca: tren, quantum, minería, misil…" aria-label="Buscar acción"><div id="mn-acc"></div>`;
      $('mn-panel').dataset.sel = sel;
    }
    { const l = actual ? chocanCon(sel, actual) : [], b = $('mn-choca');
      if (b) b.innerHTML = l.length ? `<p class="mn-choca">🔴 Este botón hace ${l.length + 1} cosas en el mismo modo: <b>${esc(porId.get(actual)?.n || actual)}</b> y también ${l.map((x) => `<b>${esc(porId.get(x)?.n || x)}</b>`).join(', ')}. Si una es al tocar y la otra al mantener, el juego las distingue; si no, quita una.</p>` : ''; }
    $('mn-acc').innerHTML = Object.entries(grupos).map(([c, l]) => `<h4>${CAT[c] || c}</h4>${l.map((a) => {
      const en = est.asig[a.id];
      return `<button type="button" class="mn-acc${est.asig[a.id] === sel ? ' elegida' : ''}" data-acc="${esc(a.id)}"><b>${esc(a.n)}</b>${en && en !== sel ? `<small>ya en ${esc(nombreEntrada(en))}</small>` : ''}</button>`;
    }).join('')}`).join('') || '<p class="nota">No encontré esa acción.</p>';
  }
  function pintar() { pintarPalanca('izq'); pintarPalanca('der'); pintarLista(); pintarHoja(); guardar(); }

  // ---------- Hoja "Mi mando" (para imprimir) ----------
  function pintarHoja() {
    const fila = (lado, t) => `<div class="mn-hoja-col"><h3>${t}</h3><ul>${entradas(lado).filter((x) => accionDe(x.k)).map((x) => `<li><span>${esc(x.n)}</span><b>${esc(nombresDe(x.k))}</b></li>`).join('') || '<li><em>Nada asignado todavía</em></li>'}</ul></div>`;
    $('mn-hoja').innerHTML = `<h2>📄 Mi mando · ${esc(est.nombre)}</h2><div class="mn-hoja-dos">${fila('izq', tituloDe('izq'))}${fila('der', tituloDe('der'))}</div>`;
  }

  // ---------- 🎮 Leer y armar el perfil de Elite Dangerous (.binds) ----------
  // Elite llama a cada mando por su código (fabricante + modelo), salvo unos pocos que tienen nombre propio.
  const DISP = { '044FB10A': 'T16000M', '044FB687': 'T16000MTHROTTLE', '044F0402': 'ThrustMasterWarthogJoystick', '044F0404': 'ThrustMasterWarthogThrottle', '044FB108': 'ThrustMasterTFlightHOTASX', '044FB67C': 'ThrustMasterHOTAS4', '044FB67B': 'ThrustMasterHOTAS4', '044FB68D': 'TFlightHotasOne',
    '046DC215': 'LogitechExtreme3DPro', '07382215': 'SaitekX55Joystick', '0738A215': 'SaitekX55Throttle', '07382221': 'SaitekX56Joystick', '0738A221': 'SaitekX56Throttle', '06A30762': 'SaitekX52Pro', '06A3075C': 'SaitekX52', '06A30255': 'SaitekX52', '33440197': 'VPCThrottle', '33440259': 'VPCPanel' };
  const EJE_E = { x: 'Joy_XAxis', y: 'Joy_YAxis', z: 'Joy_ZAxis', rotx: 'Joy_RXAxis', roty: 'Joy_RYAxis', rotz: 'Joy_RZAxis', slider1: 'Joy_UAxis', slider2: 'Joy_VAxis' };
  function dispositivo(lado) { // sin la palanca conectada se supone la SOL-R 2, que es la del dibujo
    const m = mandos.find((x) => lados[x.id] === lado), c = m?.disp || (est.disp ?? {})[lado] || (lado === 'izq' ? '044F042A' : '044F0422');
    if (m?.disp) (est.disp ??= {})[lado] = m.disp;
    return DISP[c] || c;
  }
  const aElite = (e) => { const b = /^button(\d+)$/.exec(e), h = /^hat(\d+)_(\w)(\w+)$/.exec(e); return b ? `Joy_${b[1]}` : h ? `Joy_POV${h[1]}${h[2].toUpperCase()}${h[3]}` : EJE_E[e]; };
  const deElite = (k) => { const b = /^Joy_(\d+)$/.exec(k), h = /^Joy_POV(\d+)(Up|Down|Left|Right)$/.exec(k); return b ? `button${b[1]}` : h ? `hat${h[1]}_${h[2].toLowerCase()}` : Object.keys(EJE_E).find((x) => EJE_E[x] === k); };
  const suelta = (n) => { n.setAttribute('Device', '{NoDevice}'); n.setAttribute('Key', ''); n.replaceChildren(); };
  function cargarBinds(texto, conservar) {
    const d = new DOMParser().parseFromString(texto, 'application/xml');
    if (d.querySelector('parsererror') || d.documentElement.nodeName !== 'Root' || !d.documentElement.getAttribute('PresetName')) throw new Error('Ese archivo no parece un perfil de controles (.binds) de Elite Dangerous.');
    doc = d; textoOriginal = texto;
    const leido = {}, disp = { [dispositivo('izq')]: 'izq', [dispositivo('der')]: 'der' };
    for (const n of d.querySelectorAll('Primary, Secondary, Binding')) {
      const lado = disp[n.getAttribute('Device')], e = lado && deElite(n.getAttribute('Key') || ''), id = n.parentNode.nodeName;
      if (e && porId.has(id) && !n.children.length && !leido[id]) leido[id] = `js${est.palancas[lado].js}_${e}`;
    }
    original = leido;
    if (!conservar || !Object.keys(est.asig).length) est.asig = { ...leido };
    const n = Object.keys(leido).length;
    $('mn-cargado').innerHTML = `✅ Leí tu perfil «<b>${esc(d.documentElement.getAttribute('PresetName'))}</b>»: ${n ? `<b>${n}</b> acciones en tus palancas` : 'todavía no usa tus palancas'}. Tu teclado y tu ratón se conservan.`;
    pintarOpciones(); pintar();
  }
  function armarBinds() {
    if (!doc) throw new Error('Primero hace falta tu perfil de Elite. Abre el juego una vez, cambia cualquier tecla en Opciones → Controles y vuelve a intentarlo.');
    const d = doc.cloneNode(true), raiz = d.documentElement, disp = { izq: dispositivo('izq'), der: dispositivo('der') };
    if (disp.izq === disp.der) throw new Error('Tus dos mandos son del mismo modelo exacto y Elite no los distingue por su código. Asígnalos dentro del juego.');
    const nombre = 'Ignis' + (est.nombre || '').replace(/[^A-Za-z0-9]/g, '').replace(/^ignis/i, '').slice(0, 30);
    raiz.setAttribute('PresetName', nombre);
    for (const n of d.querySelectorAll('Primary, Secondary, Binding')) if (Object.values(disp).includes(n.getAttribute('Device')) && !n.children.length && porId.has(n.parentNode.nodeName)) suelta(n);
    const faltan = [], pisadas = [];
    for (const [id, k] of Object.entries(est.asig)) {
      const m = /^js(\d+)_(.+)$/.exec(k), lado = ['izq', 'der'].find((l) => est.palancas[l].js === Number(m[1]));
      const nodo = [...raiz.children].find((x) => x.nodeName === id), tecla = aElite(m[2]);
      if (!lado || !nodo || !tecla) { faltan.push(id); continue; }
      let en;
      if (porId.get(id).tipo === 'eje') {
        en = nodo.querySelector('Binding');
        const inv = nodo.querySelector('Inverted');
        if (inv && original?.[id] !== k) inv.setAttribute('Value', porId.get(id).inv ? '1' : '0');
      } else {
        const libre = (n) => n?.getAttribute('Device') === '{NoDevice}', [p, s] = [nodo.querySelector('Primary'), nodo.querySelector('Secondary')];
        en = libre(p) ? p : s;
        if (en && !libre(en)) pisadas.push(id);
      }
      if (!en) { faltan.push(id); continue; }
      suelta(en); en.setAttribute('Device', disp[lado]); en.setAttribute('Key', tecla);
    }
    const xml = '<?xml version="1.0" encoding="UTF-8" ?>\r\n' + new XMLSerializer().serializeToString(raiz).replace(/"\/>/g, '" />').replace(/\r?\n/g, '\r\n') + '\r\n';
    return { xml, archivo: `${nombre}.${raiz.getAttribute('MajorVersion')}.${raiz.getAttribute('MinorVersion')}.binds`, nombre, faltan, pisadas };
  }

  // ---------- Leer el actionmaps.xml del jugador ----------
  function cargarXML(texto) {
    const d = new DOMParser().parseFromString(texto, 'application/xml');
    if (d.querySelector('parsererror') || !d.querySelector('ActionMaps, ActionProfiles, actionmap')) throw new Error('Ese archivo no parece un actionmaps.xml de Star Citizen.');
    doc = d; productos = {}; original = null;
    for (const o of d.querySelectorAll('options[type="joystick"]')) productos[o.getAttribute('instance')] = (o.getAttribute('Product') || '').replace(/\s*\{[^}]*\}\s*$/, '').trim();
    let n = 0, maxB = {}, maxH = {};
    est.asig = {}; extra = []; aprendido = {}; // manda lo que ya tienes en el juego; «Rellenar lo que falta» completa el resto
    for (const am of d.querySelectorAll('actionmap')) for (const ac of am.querySelectorAll('action')) {
      const id = ac.getAttribute('name'), grupo = am.getAttribute('name');
      if (aprendido[id] && aprendido[id] !== grupo) { // la misma acción en otro grupo (p. ej. la cámara en nave y en vehículo): se guarda tal cual
        for (const r of ac.querySelectorAll('rebind')) if (/^js\d+_/.test(r.getAttribute('input') || '')) extra.push([grupo, id, r.getAttribute('input')]);
        continue;
      }
      aprendido[id] = grupo;
      for (const r of ac.querySelectorAll('rebind')) {
        const k = (r.getAttribute('input') || '').trim();
        const m = /^js(\d+)_(?:button(\d+)|hat(\d+)_\w+|\w+)$/.exec(k);
        if (!m) continue;
        est.asig[id] = k; n++;
        if (m[2]) maxB[m[1]] = Math.max(maxB[m[1]] || 0, Number(m[2]));
        if (m[3]) maxH[m[1]] = Math.max(maxH[m[1]] || 0, Number(m[3]));
        if (!porId.has(id)) { const a = { id, n: id, cat: 'otras', map: am.getAttribute('name'), tipo: /_(x|y|z|rot[xyz]|slider\d)$/.test(k) ? 'eje' : 'boton' }; A.push(a); porId.set(id, a); }
      }
    }
    original = { ...est.asig }; textoOriginal = texto;
    CAT.otras = '📁 De tu archivo';
    // Si el archivo dice cuál es cuál (Left/Right en el nombre), se acomodan solas
    const inst = Object.keys(productos).filter((i) => productos[i]).map(Number);
    const izq = inst.find((i) => /left|izq|\[l\]/i.test(productos[i])), der = inst.find((i) => /right|der|\[r\]/i.test(productos[i]));
    if (izq) est.palancas.izq.js = izq;
    if (der) est.palancas.der.js = der;
    for (const lado of ['izq', 'der']) {
      const j = est.palancas[lado].js;
      est.palancas[lado].botones = Math.max(est.palancas[lado].botones, maxB[j] || 0);
      est.palancas[lado].setas = Math.max(est.palancas[lado].setas, maxH[j] || 0);
    }
    $('mn-cargado').innerHTML = `✅ Leí tu archivo: <b>${n}</b> asignaciones de joystick${inst.length ? ` en ${inst.map((i) => `js${i}${productos[i] ? ` (${esc(productos[i])})` : ''}`).join(' y ')}` : ''}. Al descargar se conserva todo lo demás (teclado, ratón, opciones). Pulsa <b>🧩 Rellenar lo que falta</b> para completar los botones vacíos con el perfil de la Orden.`;
    pintarOpciones();
    pintar();
  }

  // ---------- 🔎 Revisión antes de descargar ----------
  const IMPORTANTES_E = ['PrimaryFire', 'SecondaryFire', 'HyperSuperCombination', 'UseBoostJuice', 'LandingGearToggle', 'DeployHardpointToggle', 'SelectTarget', 'PitchAxisRaw', 'RollAxisRaw', 'YawAxisRaw', 'ThrottleAxis'];
  const IMPORTANTES = ['v_attack1_group1', 'v_toggle_landing_system', 'v_master_mode_cycle_long', 'v_toggle_qdrive_engagement', 'v_weapon_countermeasure_decoy_launch', 'v_flightready', 'v_pitch', 'v_yaw', 'v_roll', 'v_strafe_longitudinal'];
  function revisarAntes() {
    const nom = (id) => porId.get(id)?.n || id;
    const li = (l) => l.length ? `<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul>` : '<p class="nota">Nada.</p>';
    let h = '';
    if (original) {
      const cambios = [], nuevas = [], quitadas = [];
      for (const [id, k] of Object.entries(est.asig)) { if (!original[id]) nuevas.push(`${esc(nom(id))} → ${esc(nombreEntrada(k))}`); else if (original[id] !== k) cambios.push(`${esc(nom(id))}: ${esc(nombreEntrada(original[id]))} → <b>${esc(nombreEntrada(k))}</b>`); }
      for (const [id, k] of Object.entries(original)) if (!est.asig[id]) quitadas.push(`${esc(nom(id))} (estaba en ${esc(nombreEntrada(k))})`);
      h += `<h3>✏️ Cambiaste ${cambios.length}</h3>${li(cambios)}<h3>➕ Agregaste ${nuevas.length}</h3>${li(nuevas)}<h3>➖ Quitaste ${quitadas.length}</h3>${li(quitadas)}`;
    } else if (juego() === 'sc') h += '<p>No subiste tu <code>actionmaps.xml</code>: el perfil solo lleva lo de las palancas (teclado y ratón quedan como los tenga el juego).</p>';
    { const c = choques(); h += `<h3>🔴 Botones que chocan ${c.length}</h3>${c.length ? li(c.map((x) => `${esc(nombreEntrada(x.k))}: ${x.ids.map((id) => esc(nom(id))).join(' · ')}`)) + '<p class="nota">El mismo botón con dos cosas en el mismo modo. Si una es al tocar y otra al mantener, está bien.</p>' : '<p class="nota">✅ Ningún botón hace dos cosas en el mismo modo.</p>'}`; }
    const faltan = (juego() === 'elite' ? IMPORTANTES_E : IMPORTANTES).filter((id) => !est.asig[id]).map((id) => esc(nom(id)));
    h += `<h3>⚠️ Sin botón en las palancas</h3>${faltan.length ? li(faltan) + '<p class="nota">Puede que las tengas en el teclado; si no, asígnalas.</p>' : '<p class="nota">✅ Lo básico está asignado.</p>'}`;
    { const sin = ['izq', 'der'].reduce((n, l) => n + todosDe(l).filter((x) => !mapaDe(l)[x[0]]).length, 0); if (sin) h += `<p class="nota">📍 Quedan ${sin} puntos del dibujo sin reconocer (no afecta al perfil; solo al dibujo).</p>`; }
    h += '<p class="nota">💾 Tu archivo del juego no se toca: el perfil se baja como archivo nuevo. Si algo sale mal, en el juego vuelves a elegir tu perfil de antes.</p>';
    $('mn-rev-c').innerHTML = h;
    $('mn-rev-copia').hidden = !textoOriginal;
    if ($('mn-rev-juego')) $('mn-rev-juego').hidden = !DECK;
    $('mn-rev').showModal();
  }
  function bajar(texto, nombre) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: 'application/xml' }));
    a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  // ---------- Descargar el perfil ----------
  function armarXML() {
    const nombre = (est.nombre || 'Ignis').replace(/[<>&"]/g, '').slice(0, 40);
    const inst = [est.palancas.izq.js, est.palancas.der.js];
    // Formato de perfil exportado (Controls\Mappings): <ActionMaps profileName> + CustomisationUIHeader + opciones + actionmaps
    const d = document.implementation.createDocument(null, 'ActionMaps');
    const raiz = d.documentElement;
    for (const [k, v] of [['version', '1'], ['optionsVersion', '2'], ['rebindVersion', '2'], ['profileName', nombre]]) raiz.setAttribute(k, v);
    const cab = d.createElement('CustomisationUIHeader');
    cab.setAttribute('label', nombre); cab.setAttribute('description', 'Perfil de Caballeros Ignis'); cab.setAttribute('image', '');
    const dev = d.createElement('devices');
    const kb = d.createElement('keyboard'); kb.setAttribute('instance', '1'); dev.append(kb);
    const ms = d.createElement('mouse'); ms.setAttribute('instance', '1'); dev.append(ms);
    const jss = new Set([...inst, ...Object.keys(productos).map(Number)]);
    for (const i of [...jss].sort()) { const j = d.createElement('joystick'); j.setAttribute('instance', i); dev.append(j); }
    cab.append(dev); raiz.append(cab);
    if (doc) {
      const fuente = doc.querySelector('ActionProfiles[profileName="default"]') || doc.querySelector('ActionProfiles') || doc.documentElement;
      for (const n of fuente.children) if (['options', 'deviceoptions', 'modifiers', 'actionmap'].includes(n.nodeName)) raiz.append(d.importNode(n, true));
    }
    // Quita los joystick de estas dos palancas y vuelve a poner lo elegido (un botón = una acción)
    for (const r of [...d.querySelectorAll('rebind')]) {
      const m = /^js(\d+)_(\S*)/.exec(r.getAttribute('input') || '');
      const ac = r.parentNode;
      if (!m || !inst.includes(Number(m[1]))) continue;
      if (!m[2] && !(est.asig[ac.getAttribute('name')] && grupoDe(ac.getAttribute('name')) === ac.parentNode.getAttribute('name'))) continue; // «js2_ » = lo quitaste del mando: se respeta
      r.remove(); if (!ac.querySelector('rebind')) ac.remove();
    }
    for (const am of [...d.querySelectorAll('actionmap')]) if (!am.querySelector('action')) am.remove();
    const mapa = (n) => { let am = [...d.querySelectorAll('actionmap')].find((x) => x.getAttribute('name') === n); if (!am) { am = d.createElement('actionmap'); am.setAttribute('name', n); raiz.append(am); } return am; };
    for (const [id, k] of Object.entries(est.asig)) {
      const m = /^js(\d+)_/.exec(k);
      if (!m || !inst.includes(Number(m[1]))) continue;
      const am = mapa(aprendido[id] || porId.get(id)?.map || 'spaceship_general');
      let ac = [...am.querySelectorAll('action')].find((x) => x.getAttribute('name') === id);
      if (!ac) { ac = d.createElement('action'); ac.setAttribute('name', id); am.append(ac); }
      const r = d.createElement('rebind'); r.setAttribute('input', k); ac.append(r);
    }
    for (const [g, id, k] of extra) { // las de otros grupos, sin tocar
      const am = mapa(g);
      let ac = [...am.querySelectorAll('action')].find((x) => x.getAttribute('name') === id);
      if (!ac) { ac = d.createElement('action'); ac.setAttribute('name', id); am.append(ac); }
      if (![...ac.querySelectorAll('rebind')].some((r) => r.getAttribute('input') === k)) { const r = d.createElement('rebind'); r.setAttribute('input', k); ac.append(r); }
    }
    let xml = new XMLSerializer().serializeToString(d);
    if (!xml.startsWith('<?xml')) xml = '<?xml version="1.0" encoding="UTF-8"?>\n' + xml;
    return { xml, archivo: `layout_${nombre.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_exported.xml` };
  }
  function exportar() {
    try { const { xml, archivo } = juego() === 'elite' ? armarBinds() : armarXML(); bajar(xml, archivo); } catch (err) { $('mn-ultimo').textContent = '❌ ' + err.message; }
  }
  // 🎛️ Dentro de Ignis Deck: lee tu actionmaps.xml solo y guarda el perfil en la carpeta del juego (Controls\Mappings)
  const DECK = !!window.IGNIS_DECK;
  async function deckApi(url, cuerpo) {
    const r = await fetch(url, cuerpo ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Deck': '1' }, body: JSON.stringify(cuerpo) } : {}).catch(() => { throw new Error('Ignis Deck no responde'); });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `error ${r.status}`);
    return j;
  }
  async function deckLeer(conservar) {
    try {
      if (juego() === 'elite') {
        const j = await deckApi('/api/mandos/elite');
        cargarBinds(j.xml, conservar);
        $('mn-cargado').insertAdjacentHTML('afterbegin', `📂 Leído del juego: <code>${esc(j.ruta)}</code><br>`);
        return;
      }
      const j = await deckApi('/api/mandos/actionmaps');
      cargarXML(j.xml);
      $('mn-cargado').insertAdjacentHTML('afterbegin', `📂 Leído del juego: <code>${esc(j.ruta)}</code><br>`);
    } catch (err) { $('mn-cargado').textContent = '⚠️ ' + err.message + ' (puedes elegir el archivo a mano).'; }
  }
  async function deckGuardar() {
    try {
      if (juego() === 'elite') {
        const b = armarBinds(), j = await deckApi('/api/mandos/elite', { archivo: b.archivo, xml: b.xml });
        $('mn-ultimo').innerHTML = `✅ Perfil nuevo guardado: <code>${esc(j.ruta)}</code>${j.copia ? ` (el anterior quedó como <code>${esc(j.copia)}</code>)` : ''}. Tu perfil de siempre no se tocó. En Elite (si está abierto, ciérralo y ábrelo): Opciones → Controles → arriba, en los ajustes predefinidos, elige «<b>${esc(b.nombre)}</b>».${b.pisadas.length ? ` Ojo: en ${b.pisadas.length} acciones la palanca tomó el lugar de tu segunda tecla (${b.pisadas.map((id) => esc(porId.get(id).n)).join(', ')}).` : ''}`;
        $('mn-ultimo').scrollIntoView({ block: 'center', behavior: 'smooth' }); return;
      }
      const { xml, archivo } = armarXML();
      const j = await deckApi('/api/mandos/guardar', { archivo, xml });
      $('mn-ultimo').innerHTML = `✅ Guardado en el juego: <code>${esc(j.ruta)}</code>${j.copia ? ` (el anterior quedó como <code>${esc(j.copia)}</code>)` : ''}. En Star Citizen: Opciones → Asignación de teclas → Perfiles de control → «${esc(est.nombre)}».`;
      $('mn-ultimo').scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (err) { $('mn-ultimo').textContent = '❌ No pude guardarlo: ' + err.message; }
  }

  // ---------- Opciones de las palancas ----------
  function pintarOpciones() {
    for (const lado of ['izq', 'der']) {
      const p = est.palancas[lado];
      $(`mn-${lado}-js`).value = p.js; $(`mn-${lado}-b`).value = p.botones; $(`mn-${lado}-s`).value = p.setas;
      pintarTablero(lado);
    }
    $('mn-nombre').value = est.nombre;
    for (const r of document.querySelectorAll('[name=mn-hw]')) r.checked = r.value === tipo();
  }

  document.addEventListener('click', (e) => {
    const vb = e.target.closest('[data-vista]');
    if (vb) { (est.vista ??= {})[vb.dataset.lado] = vb.dataset.vista; pintar(); if (est.tres !== false) lienzos[vb.dataset.lado]?.camara(vb.dataset.vista); return; }
    const t3 = e.target.closest('[data-tres]');
    if (t3) { est.tres = !!t3.dataset.tres; pintar(); return; }
    const c3 = e.target.closest('[data-cam3d]');
    if (c3) { lienzos[c3.dataset.cam3d]?.camara('lado'); return; }
    const cm = e.target.closest('[data-copiar-mapa]');
    if (cm) { copiarMapa(cm.dataset.copiarMapa); return; }
    if (e.target.closest('[data-descopiar]')) { descopiarMapa(); return; }
    const pt = e.target.closest('[data-punto]');
    if (pt) { tocarPunto(pt.dataset.lado, pt.dataset.punto); return; }
    if (e.target.id === 'mn-ensenar') { modoEnsenar = !modoEnsenar; e.target.textContent = modoEnsenar ? '✅ Terminar de enseñar' : '📍 Enseñar los botones'; const l1 = todosDe('izq').length ? 'izq' : 'der', p1 = todosDe(l1)[0]; if (!p1) { modoEnsenar = false; e.target.textContent = '📍 Enseñar los botones'; return; } ensenar = modoEnsenar ? { lado: l1, id: p1[0] } : null; if (modoEnsenar) (est.vista ??= {})[l1] = 'frente'; $('mn-ultimo').textContent = modoEnsenar ? `📍 Aprieta en tu mando de la ${LADO[l1]}: «${p1[4]}». Si un punto no existe en tu mando, toca otro.${l1 === 'izq' ? ' Para la derecha, toca un punto de su dibujo.' : ''}` : ''; pintar(); return; }
    if (e.target.id === 'mn-copiar-mapa') { navigator.clipboard?.writeText('IGNIS-MAPA|' + JSON.stringify({ izq: mapaDe('izq'), der: mapaDe('der') })).then(() => { $('mn-ultimo').textContent = '📋 Copiado: mándaselo a Nyme para que sea el mapa de todos los SOL-R 2 de la Orden.'; }); return; }
    const i = e.target.closest('[data-in]');
    if (i) { sel = i.dataset.in; $('mn-panel').dataset.sel = ''; pintar(); if (innerWidth < 1000) $('mn-panel').scrollIntoView({ behavior: 'smooth' }); return; }
    const a = e.target.closest('[data-acc]');
    if (a && sel) {
      const id = a.dataset.acc;
      if (est.asig[id] === sel) { delete est.asig[id]; pintar(); return; } // tocarla otra vez la quita de este botón
      const g = grupoDe(id); // en el mismo grupo, una acción por botón; en otro modo (minería, salvamento…) se pueden sumar
      for (const [k, v] of Object.entries(est.asig)) if (v === sel && grupoDe(k) === g) delete est.asig[k];
      est.asig[id] = sel; pintar(); return;
    }
    if (e.target.closest('[data-quitar]') && sel) { for (const [k, v] of Object.entries(est.asig)) if (v === sel) delete est.asig[k]; $('mn-panel').dataset.sel = ''; pintar(); return; }
    if (e.target.id === 'mn-orden') { if (!Object.keys(est.asig).length || confirm('¿Cargar el perfil de la Orden? Cambia lo que tengas en esos botones. (Si quieres conservar lo tuyo, usa «Rellenar lo que falta».)')) perfilOrden(false); }
    if (e.target.id === 'mn-rellenar') rellenarTodo();
    const jg = e.target.closest('[data-juego]'); if (jg) { elegirJuego(jg.dataset.juego); return; }
    if (e.target.id === 'mn-bajar') revisarAntes();
    if (e.target.id === 'mn-rev-ok') { $('mn-rev').close(); exportar(); }
    if (e.target.id === 'mn-rev-juego') { $('mn-rev').close(); deckGuardar(); }
    if (e.target.id === 'mn-deck-leer') deckLeer(false);
    if (e.target.id === 'mn-rev-no') $('mn-rev').close();
    if (e.target.id === 'mn-rev-copia') bajar(textoOriginal, juego() === 'elite' ? 'elite-copia-original.binds' : 'actionmaps-copia-original.xml');
    if (e.target.id === 'mn-imprimir') window.print();
    if (e.target.id === 'mn-vaciar' && confirm('¿Quitar todo lo asignado a las dos palancas?')) { est.asig = {}; pintar(); }
    if (e.target.id === 'mn-cambiar') { const p = est.palancas; [p.izq.js, p.der.js] = [p.der.js, p.izq.js]; pintarOpciones(); pintar(); }
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'mn-q') pintarLista(); if (e.target.id === 'mn-nombre') { est.nombre = e.target.value; pintarHoja(); guardar(); } });
  document.addEventListener('change', (e) => {
    const m = /^mn-(izq|der)-(js|b|s)$/.exec(e.target.id);
    if (e.target.name === 'mn-hw') { est.tipo = e.target.value; delete est.arte; mostrar.lista = null; pintarPads(); pintarOpciones(); pintar(); return; }
    if (m) { const v = Math.max(1, Math.min(m[2] === 'js' ? 8 : m[2] === 'b' ? 128 : 4, Number(e.target.value) || 1)); est.palancas[m[1]][{ js: 'js', b: 'botones', s: 'setas' }[m[2]]] = v; pintar(); }
    if (e.target.id === 'mn-archivo') { const f = e.target.files[0]; e.target.value = ''; if (f) f.text().then((t) => { const j = /<Root\s+PresetName/.test(t) ? 'elite' : 'sc'; if (j !== juego()) usarJuego(j); return j === 'elite' ? cargarBinds(t) : cargarXML(t); }).catch((err) => { $('mn-cargado').textContent = '❌ ' + err.message; }); }
  });

  // ---------- 🎮 Tus palancas en vivo (solo lee, no manda nada) ----------
  // En Ignis Deck las lee el programa directo de Windows: todos los botones, sin clic y en cualquier navegador.
  // En la web, la Gamepad API del navegador, que solo entrega los primeros 32 botones de cada mando.
  // Las dos entregan lo mismo: { id, nombre, botones, b: [apretados], ejes: { x… de −1 a 1 }, hat: ['up-right'] }
  let deFabrica = ''; // el perfil recién puesto, para saber si el jugador ya cambió algo
  let mandos = [], lados = {}; // lados: id del mando → 'izq' | 'der' | '' (no usar)
  const antes = {};
  function hatDe(v) { // Chrome da la seta como un eje: −1 arriba … 1 arriba-izquierda; >1 suelto
    if (v == null || v < -1.05 || v > 1.05) return '';
    return ['up', 'up-right', 'right', 'down-right', 'down', 'down-left', 'left', 'up-left'][Math.max(0, Math.min(7, Math.round((v + 1) * 3.5)))];
  }
  function repartir(l) { // cuál es cuál: lo que eligió el jugador, si no el nombre ([L]/[R]), si no el orden
    est.mandos ??= {};
    lados = {};
    for (const m of l) if (m.id in est.mandos) lados[m.id] = est.mandos[m.id];
    const libre = (x) => !Object.values(lados).includes(x);
    for (const m of l) if (!(m.id in lados)) { const x = /left|\bizq|\[l\]|\bl$/i.test(m.nombre) ? 'izq' : /right|\bder|\[r\]|\br$/i.test(m.nombre) ? 'der' : null; if (x && libre(x)) lados[m.id] = x; }
    const clase = (m) => { const f = ARTES[est.dibujos?.[modeloDe(m)]] ? est.dibujos[modeloDe(m)] : adivinar(m); return EN3D[f] || f; }, queda = (m) => !(m.id in lados);
    for (const m of l) if (queda(m) && clase(m) === 'acelerador' && libre('izq')) lados[m.id] = 'izq'; // el acelerador va a la izquierda; los pedales, si sobra un lugar
    if (l.some((m) => lados[m.id] === 'izq')) for (const m of l) if (queda(m) && clase(m) !== 'pedales' && libre('der')) lados[m.id] = 'der';
    for (const m of [...l].sort((a, b) => (clase(a) === 'pedales') - (clase(b) === 'pedales'))) if (queda(m)) lados[m.id] = libre('izq') ? 'izq' : libre('der') ? 'der' : '';
  }
  function opciones(m, lado) { // qué dibujo sale y, en aceleradores y pedales, qué eje lo mueve
    const y = est.dibujos?.[modeloDe(m)] || '', a = arteDe(lado), fig = figuraDe(lado), g = motorDe(lado), op = (v, t, s) => `<option value="${v}"${s ? ' selected' : ''}>${t}</option>`;
    let h = `<select data-dibujo="${esc(modeloDe(m))}" aria-label="Dibujo de este mando">${op('', `Dibujo: automático${y ? '' : ` (${ARTES[fig]})`}`, !y)}${Object.entries(ARTES).map(([k, t]) => op(k, 'Dibujo: ' + t, y === k)).join('')}</select>`;
    if (a === 'acelerador' || a === 'pedales') h += `<select data-motor="${esc(modeloDe(m))}" aria-label="Eje que lo mueve">${Object.keys(m.ejes).filter((e) => m.ejes[e] != null).flatMap((e) => [op(e, `Lo mueve: ${e.toUpperCase()}`, g === e), op('-' + e, `Lo mueve: ${e.toUpperCase()} (al revés)`, g === '-' + e)]).join('')}</select>`;
    if (a !== 'pedales') { const mia = apr?.id === m.id, g = miniDe(lado); h += `<button type="button" class="mn-mini-b${mia ? ' aprendiendo' : ''}" data-mini="${esc(m.id)}">🕹️ ${!g ? 'Enseñar mini palanca' : est.mini?.[modeloDe(m)] ? 'Mini palanca aprendida ✅ · enseñar otra vez' : '¿No se mueve la mini palanca? Enseñar'}</button>${g && !mia ? `<button type="button" class="mn-mini-b" data-sin-mini="${esc(modeloDe(m))}">Sin mini palanca</button>` : ''}`; }
    return h;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mini]'), n = e.target.closest('[data-sin-mini]');
    if (b) { e.preventDefault(); const m = mandos.find((x) => x.id === b.dataset.mini); if (apr) { apr = null; pintarPads(); $('mn-ultimo').textContent = 'Cancelado.'; } else if (m) empezarMini(m); }
    if (n) { e.preventDefault(); (est.mini ??= {})[n.dataset.sinMini] = ''; mostrar.lista = null; pintarPads(); pintar(); }
  });
  function pintarPads() {
    repartir(mandos);
    $('mn-pads').innerHTML = mandos.map((m) => {
      const x = lados[m.id], op = (v, t) => `<option value="${v}"${x === v ? ' selected' : ''}>${t}</option>`;
      return `<label class="mn-pad"><span>🟢 ${esc(m.nombre)} · ${m.botones} botones</span><select data-pad="${esc(m.id)}">${op('izq', 'Va a la izquierda')}${op('der', 'Va a la derecha')}${op('', 'No usar')}</select>${x ? opciones(m, x) : ''}</label>`;
    }).join('') || (DECK ? '<span class="nota">🔌 No veo ninguna palanca. Conéctala por USB: aparece aquí sola, sin reiniciar nada.</span>' : '<span class="nota">🔌 No veo ninguna palanca. Conéctala, haz clic en esta página y aprieta cualquier botón.</span>');
  }
  document.addEventListener('change', (e) => {
    const d = e.target.closest('[data-dibujo]'), g = e.target.closest('[data-motor]');
    if (d) { est.dibujos ??= {}; if (d.value) est.dibujos[d.dataset.dibujo] = d.value; else delete est.dibujos[d.dataset.dibujo]; }
    if (g) (est.motor ??= {})[g.dataset.motor] = g.value;
    if (d || g) { ensenar = null; mostrar.lista = null; pintarPads(); pintarOpciones(); pintar(); return; } // la próxima lectura lo deja todo al día
    const s = e.target.closest('[data-pad]'); if (!s) return;
    if (s.value) for (const m of mandos) if (m.id !== s.dataset.pad && lados[m.id] === s.value) est.mandos[m.id] = s.value === 'izq' ? 'der' : 'izq'; // si eran las dos la misma, se cambian
    est.mandos[s.dataset.pad] = s.value; mostrar.lista = null; pintarPads(); pintarOpciones(); pintar();
  });
  // Tablero de cada palanca: mira X/Y, los demás ejes en barras y una luz por botón
  function pintarTablero(lado) {
    const p = est.palancas[lado], js = `js${p.js}`, n = p.botones, tope = topeDe(p);
    const c = $(`mn-${lado}-vivo`), solr = arteDe(lado) === 'solr', mini = ejesMini(lado), hecho = `${juego()}/${js}/${n}/${solr}/${mini}`;
    const nm = (k, t) => (mini[0] === k ? 'Mini ↔' : mini[1] === k ? 'Mini ↕' : t);
    if (c.dataset.hecho === hecho) return;
    c.dataset.hecho = hecho; marcados[lado] = null;
    const eje = (k, t) => `<button type="button" class="mn-eje" data-in="${js}_${k}" title="Elegir qué hace este eje"><span>${t}</span><i><b data-eje="${k}"></b></i></button>`;
    c.innerHTML = `<div class="mn-mira" title="Palanca: izquierda/derecha y adelante/atrás"><i data-mira></i></div>
      <div class="mn-ejes">${eje('x', nm('x', 'X ↔'))}${eje('y', nm('y', 'Y ↕'))}${eje('rotz', solr ? 'Giro' : 'Giro Z')}${eje('z', solr ? 'Base Z' : 'Z')}${eje('rotx', nm('rotx', 'Giro X'))}${eje('roty', nm('roty', 'Giro Y'))}${eje('slider1', nm('slider1', solr ? 'Rueda' : 'Rueda 1'))}${solr ? '' : eje('slider2', nm('slider2', 'Rueda 2'))}</div>
      <div class="mn-luces" aria-label="Botones">${Array.from({ length: n }, (_, i) => `<button type="button" data-in="${js}_button${i + 1}" title="Botón ${i + 1}${i >= tope ? ' (Elite no lo reconoce)' : ''}"${i >= tope ? ' class="fuera"' : ''}>${i + 1}</button>`).join('')}</div>`;
  }
  function moverDibujo(lado, m) {
    const v = (k) => { const x = m?.ejes[k] || 0; return Math.abs(x) < .015 ? 0 : x; };
    const x = v('x'), y = v('y'), mini = valorMini(lado, m), col = $(`mn-${lado}-vivo`);
    const mira = col.querySelector('[data-mira]');
    if (mira) { mira.style.left = `${50 + x * 44}%`; mira.style.top = `${50 + y * 44}%`; }
    for (const b of col.querySelectorAll('[data-eje]')) { const e = m ? v(b.dataset.eje) : 0; b.style.left = `${50 + Math.min(0, e) * 50}%`; b.style.width = `${Math.abs(e) * 50}%`; }
    const svg = $(`mn-${lado}-dib`).querySelector('.mn-dibujo');
    if (!svg) return;
    svg.classList.toggle('vivo', !!m);
    if (svg.dataset.tres3d) { lienzos[lado]?.mover({ x, y, z: figuraDe(lado) === 't16' ? v(motorDe(lado).replace('-', '')) * (motorDe(lado)[0] === '-' ? -1 : 1) : v('z'), rotx: mini[0], roty: mini[1], rotz: v('rotz'), motor: arteDe(lado) === 'acelerador' ? v(motorDe(lado).replace('-', '')) * (motorDe(lado)[0] === '-' ? -1 : 1) : 0 }); return; }
    svg.querySelector('.mn-bola')?.setAttribute('transform', `translate(${(mini[0] * 9).toFixed(1)} ${(mini[1] * 9).toFixed(1)})`);
    if (svg.dataset.arte === 'acelerador' || svg.dataset.arte === 'pedales') {
      const e = motorDe(lado), d = v(e.replace('-', '')) * (e[0] === '-' ? -1 : 1), pedal = svg.dataset.arte === 'pedales';
      svg.querySelectorAll('[data-mueve]').forEach((x) => x.setAttribute('transform', pedal ? `translate(${(-3 * d * x.dataset.mueve).toFixed(1)} ${(12 * d * x.dataset.mueve).toFixed(1)})` : `translate(0 ${(15 + d * 52).toFixed(1)})`));
      return;
    }
    const cx = Number(svg.dataset.cx), cy = PIVOTE[svg.dataset.arte]?.[1] || 566, q = (s) => svg.querySelector(s);
    // Hacia adelante se aleja (más chica), hacia ti se acerca.
    const lejos = 1 + y * .09;
    q('.mn-mango').setAttribute('transform', `translate(${cx} ${cy}) rotate(${(x * 16).toFixed(2)}) scale(${lejos.toFixed(3)} ${(lejos * (1 - Math.abs(y) * .05)).toFixed(3)}) translate(${-cx} ${-cy})`);
    const g = (90 - v('rotz') * 80) * Math.PI / 180;
    if (svg.dataset.arte) { q('.mn-giro').setAttribute('cx', cx + Math.cos(g) * 104); q('.mn-giro').setAttribute('cy', cy + Math.sin(g) * 58); return; }
    q('.mn-giro').setAttribute('cx', cx + Math.cos(g) * 96); q('.mn-giro').setAttribute('cy', 600 + Math.sin(g) * 40);
    q('.mn-pz').setAttribute('transform', `translate(0 ${(v('z') * 26).toFixed(1)})`);
    q('.mn-mini').setAttribute('transform', `translate(${mini[0] * 18} ${mini[1] * 18})`);
  }
  const marcados = { izq: null, der: null };
  function encender(lado, m) { // deja encendido lo que está apretado ahora mismo
    const l = [...(m?.b || []).map((b) => `button${b}`)];
    (m?.hat || []).forEach((h, i) => { for (const d of h ? h.split('-') : []) l.push(`hat${i + 1}_${d}`); });
    const firma = l.join();
    if (marcados[lado] === firma) return;
    marcados[lado] = firma;
    const lcd = $(`mn-${lado}-dib`).querySelector('.mn-lcd'), hay = l.filter((e) => !(est.fijos?.[lado] || []).includes(Number(/^button(\d+)$/.exec(e)?.[1])));
    if (lcd) lcd.textContent = hay.length ? hay.slice(0, 2).map((e) => e.replace('button', 'B').replace(/hat(\d+)_(\w+)/, (_, n, d) => 'S' + n + ({ up: '↑', down: '↓', left: '←', right: '→' }[d]))).join(' ') : 'IGNIS';
    const col = $(`mn-${lado}`).closest('.mn-col'), js = `js${est.palancas[lado].js}`, mapa = mapaDe(lado);
    col.querySelectorAll('.apretado').forEach((x) => x.classList.remove('apretado'));
    if (col.querySelector('[data-tres3d]')) lienzos[lado]?.apretar(l.map((e) => { const h = /^(hat\d+)_(\w+)$/.exec(e), id = Object.entries(mapa).find(([, v]) => v === (h ? h[1] : e))?.[0]; return id && { id, dir: h?.[2] }; }).filter(Boolean));
    for (const e of l) {
      col.querySelectorAll(`[data-in="${js}_${e}"]`).forEach((x) => x.classList.add('apretado'));
      const base = e.replace(/_(up|down|left|right)$/, ''), pid = Object.entries(mapa).find(([, v]) => v === base)?.[0];
      if (pid) col.querySelector(`[data-punto="${pid}"]`)?.classList.add('apretado');
    }
  }
  function mostrar(l, eventos) {
    const lista = l.map((m) => m.id + m.botones).join();
    if (lista !== mostrar.lista) {
      mostrar.lista = lista; mandos = l; pintarPads();
      for (const m of l) {
        const x = lados[m.id], p = x && est.palancas[x]; if (!p) continue;
        const de = est.arte?.[x]?.modelo; // otro mando distinto en ese lado: sus botones son los suyos, no los del anterior
        const usado = Math.max(0, ...Object.values(est.asig).map((v) => Number(new RegExp(`^js${p.js}_button(\\d+)$`).exec(v)?.[1] || 0)));
        p.botones = (de ? de !== modeloDe(m) : arteDe(x) !== 'solr') ? Math.max(m.botones, usado) : Math.max(p.botones, m.botones);
        (est.arte ??= {})[x] = { tipo: figuraDe(x), modelo: modeloDe(m) };
        (est.fijos ??= {})[x] = m.b; // lo que ya viene encendido al conectar: interruptores puestos
        if (m.setas) p.setas = Math.max(m.setas, ...Object.values(est.asig).map((v) => Number(new RegExp(`^js${p.js}_hat(\\d+)_`).exec(v)?.[1] || 0))); // las que tiene de verdad, más las ya usadas
      }
      if (l.length && deFabrica && deFabrica === JSON.stringify(est.asig) && ['izq', 'der'].some((x) => mandoDe(x) && arteDe(x) !== 'solr')) { // primera vez y sin tocar nada: el perfil se acomoda a los mandos que hay
        est.asig = {};
        for (const x of ['izq', 'der']) if (mandoDe(x)) est.palancas[x].botones = Math.max(1, mandoDe(x).botones);
        perfilOrden(false);
      }
      if (l.length) deFabrica = '';
      pintarOpciones(); pintar();
    }
    mandos = l;
    if (apr) { if (l.length || !DECK) aprenderMini(l, eventos); } else for (const { id, e } of eventos) if (lados[id]) marcar(lados[id], e);
    for (const lado of ['izq', 'der']) { const m = l.find((x) => lados[x.id] === lado); moverDibujo(lado, m); encender(lado, m); }
  }
  function marcar(lado, e) {
    const giro = !ensenar && Object.entries(mapaDe(lado)).find(([, v]) => v === e)?.[0];
    if (giro === 'rs' || giro === 'rb') lienzos[lado]?.rueda(giro === 'rs' ? 1 : -1); // cada paso de la ruedita la gira en el 3D
    if (juego() === 'elite' && Number(/^button(\d+)$/.exec(e)?.[1]) > TOPE && !ensenar) {
      $('mn-ultimo').textContent = `⚠️ Es el botón ${e.slice(6)}, y Elite Dangerous solo reconoce hasta el ${TOPE} en cada mando: ese no se puede usar en este juego (en Star Citizen sí).`; return;
    }
    if ($('mn-rev').open) return; // revisando antes de guardar: que un roce no cambie nada
    const mb = /^button(\d+)$/.exec(e), mh = /^hat(\d+)_/.exec(e);
    if (mb && Number(mb[1]) > est.palancas[lado].botones) { est.palancas[lado].botones = Number(mb[1]); pintarOpciones(); }
    if (mh && Number(mh[1]) > est.palancas[lado].setas) { est.palancas[lado].setas = Number(mh[1]); pintarOpciones(); }
    if (ensenar && ensenar.lado === lado) {
      const base = e.startsWith('hat') ? e.replace(/_(up|down|left|right)$/, '') : e;
      const mapa = mapaDe(lado);
      const viejo = mapa[ensenar.id];
      let otro = '';
      for (const [k, v] of Object.entries(mapa)) if (v === base && k !== ensenar.id) { // un botón, un punto: al reasignar, los dos puntos se cambian el número
        if (ensenar.cambia && viejo) { mapa[k] = viejo; otro = todosDe(lado).find((p) => p[0] === k)?.[4] || ''; } else delete mapa[k];
      }
      mapa[ensenar.id] = base;
      const sig = modoEnsenar && todosDe(lado)[todosDe(lado).findIndex((p) => p[0] === ensenar.id) + 1];
      if (sig) (est.vista ??= {})[lado] = deAtras(lado, sig[0]) ? 'atras' : 'frente';
      $('mn-ultimo').textContent = `✅ Guardado: «${todosDe(lado).find((p) => p[0] === ensenar.id)[4]}» es ${base.replace('button', 'el botón ').replace('hat', 'la seta ')}.` + (otro ? ` «${otro}» se quedó con ${viejo.replace('button', 'el botón ').replace('hat', 'la seta ')}.` : '') + (sig ? ` Sigue: «${sig[4]}».` : '');
      ensenar = sig ? { lado, id: sig[0] } : null;
      pintar(); return;
    }
    const k = `js${est.palancas[lado].js}_${e}`;
    const m = /^button(\d+)$/.exec(e);
    if (m && Number(m[1]) > est.palancas[lado].botones) { est.palancas[lado].botones = Number(m[1]); pintarOpciones(); }
    sel = k; $('mn-panel').dataset.sel = ''; pintar();
    { const que = nombresDe(k), txt = e.replace('button', 'el botón ').replace(/^hat(\d+)_/, 'la seta $1 hacia '); // 🔎 «pulsa un botón y te digo qué hace» (lista del Claude de escritorio, punto 11)
      $('mn-ultimo').textContent = que ? `🔎 Pulsaste ${txt} (${LADO[lado] || lado}): ${que}.` : `🔎 Pulsaste ${txt} (${LADO[lado] || lado}): no hace nada todavía. Elige una acción para ponérsela.`; }
    const b = document.querySelector(`.mn-in[data-in="${k}"]`);
    const base = e.startsWith('hat') ? e.replace(/_(up|down|left|right)$/, '') : e;
    const pid = Object.entries(mapaDe(lado)).find(([, v]) => v === base)?.[0];
    if (pid && !ensenar) { const v = deAtras(lado, pid) ? 'atras' : 'frente'; if (vista(lado) !== v) { (est.vista ??= {})[lado] = v; pintar(); } }
    const g = pid && document.querySelector(`[data-punto="${pid}"][data-lado="${lado}"]`);
    if (g) { g.classList.add('brilla'); setTimeout(() => g.classList.remove('brilla'), 1600); }
    if (b) { b.classList.add('brilla'); setTimeout(() => b.classList.remove('brilla'), 1600); }
    const a = porId.get(accionDe(k));
    $('mn-ultimo').textContent = `👉 Apretaste: ${nombreEntrada(k)} ${a ? `(ahora hace «${a.n}»)` : '(libre)'}. Elige su acción a la derecha.`;
  }
  async function leerDeck() { // el programa guarda cada pulsación numerada: ni las más cortas se pierden
    let n = null, ultimo = null, fallos = 0;
    const cuadro = () => { if (ultimo) { mostrar(ultimo.palancas, ultimo.ev); ultimo = null; } };
    for (;;) {
      if (document.hidden) { n = null; await new Promise((r) => setTimeout(r, 400)); continue; } // al volver, no repite lo de antes
      try {
        const j = await (await fetch('/api/mandos/vivo' + (n == null ? '' : `?desde=${n}`))).json();
        n = j.n; fallos = 0;
        j.palancas = j.palancas.filter((p) => p.listo);
        if (ultimo) j.ev = [...ultimo.ev, ...j.ev];
        ultimo = j; requestAnimationFrame(cuadro);
      } catch { if (++fallos === 5) $('mn-pads').innerHTML = '<span class="nota">⚠️ Ignis Deck no responde. ¿Lo cerraste? Ábrelo y recarga esta página.</span>', mostrar.lista = null; }
      await new Promise((r) => setTimeout(r, fallos ? 1000 : 25));
    }
  }
  function leerPads() {
    const l = [], ev = [];
    for (const g of navigator.getGamepads?.() || []) {
      if (!g) continue;
      const a = g.axes, m = { id: g.id + '#' + g.index, nombre: g.id.replace(/\s*\(.*\)\s*$/, '').slice(0, 40) || `Mando ${g.index + 1}`, botones: g.buttons.length,
        b: g.buttons.flatMap((x, i) => x.pressed ? [i + 1] : []), hat: [hatDe(a[9])],
        disp: ((x) => x ? (x[1] + x[2]).toUpperCase() : '')(/Vendor: (\w{4}) Product: (\w{4})/i.exec(g.id)), ejes: { x: a[0], y: a[1], z: a[2], rotx: a[3], roty: a[4], rotz: a[5], slider1: a[6] } };
      const p = antes[m.id];
      if (p) { // lo que ya venía apretado al conectar no cuenta
        for (const b of m.b) if (!p.b.includes(b)) ev.push({ id: m.id, e: `button${b}` });
        if (m.hat[0] !== p.hat[0] && /^(up|down|left|right)$/.test(m.hat[0])) ev.push({ id: m.id, e: `hat1_${m.hat[0]}` });
      }
      antes[m.id] = m; l.push(m);
    }
    if (l.length || mandos.length) mostrar(l, ev);
    requestAnimationFrame(leerPads);
  }

  Promise.all([Ignis.datos('mandos-acciones'), Ignis.datos('mandos-elite')]).then(async ([d, de]) => {
    ACC.sc = d.acciones || []; ACC.elite = de.acciones || [];
    const abierto = juego();
    usarJuego('sc'); // el de Star Citizen se lee siempre: sirve de guía para rellenar los demás
    pintarOpciones(); if (nuevo) { perfilOrden(false); deFabrica = JSON.stringify(est.asig); } else pintar();
    if (DECK) {
      document.querySelectorAll('.solo-deck').forEach((x) => { x.hidden = false; }); document.querySelectorAll('.solo-web').forEach((x) => { x.hidden = true; });
      await deckLeer(); leerDeck();
      if (abierto === 'elite') { usarJuego('elite'); await deckLeer(true); }
    } else if (abierto === 'elite') { usarJuego('elite'); pintarOpciones(); pintar(); }
    if (DECK) return;
    if ('getGamepads' in navigator) requestAnimationFrame(leerPads);
    else $('mn-pads').innerHTML = '<span class="nota">Este navegador no lee mandos. Abre la página en Chrome o Edge en tu PC.</span>';
  }).catch((e) => Ignis.error($('mn-panel'), e));
})();
