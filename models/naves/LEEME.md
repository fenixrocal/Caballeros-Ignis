# Hologramas de naves

Aquí van los `.glb` de las naves para el visor 3D (`js/holoviewer.js`).

## Antes de poner una nave aquí

Los modelos de las naves son de Roberts Space Industries / Cloud Imperium Games. Este repositorio es público: lo que se sube aquí se puede descargar desde GitHub aunque la web no tenga botón de descarga. Por eso **solo se sube un modelo si RSI/CIG lo permite** para mostrarlo en una web de fans (por ejemplo, los modelos del Fankit, si su acuerdo lo permite, o un permiso por escrito).

Nunca:
- Archivos sacados del `Data.p4k` del juego.
- Mallas copiadas del Holo Viewer del sitio de RSI.
- Modelos de otras personas sin su permiso.

## Cómo preparar un modelo

1. Comprime con Meshopt (gltfpack de meshoptimizer):
   ```
   npx gltfpack -i nave.glb -o models/naves/nombre-de-la-nave.glb -cc -si 0.5
   ```
   Objetivo: entre 500 KB y 1.5 MB. Si pesa más, baja `-si` (0.3, 0.2…).
2. Agrégala en `datos/hologramas.json` → `naves`, con su `glb`, el `credito` (siempre a RSI/CIG) y el enlace `rsi` a su página oficial.
3. En la página de la nave, `IgnisHolo.boton(contenedor, 'Nombre de la nave')` pone el botón "🛰️ Ver holograma 3D" solo si la nave tiene holograma.
