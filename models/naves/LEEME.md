# Hologramas de naves

Aquí van los `.glb` de las naves para el visor 3D (`js/holoviewer.js`).

## Naves de CIG: no

La FAQ oficial de RSI ("Star Citizen Fankit and Fandom FAQ", sección "3D Models/Printing") dice:

> "No permission is given to post, publish, upload, list, or offer our content to print-on-demand stores, 3d modelling, or other content websites for sale to or download by others."

Un `.glb` en esta web queda en un repositorio público y cualquiera lo puede bajar, así que **no se suben modelos de naves de CIG**: ni del Fankit, ni del Holo Viewer de RSI, ni del `Data.p4k`. El Fankit Agreement solo permite usar marcas y gráficos "para mostrar apoyo".

Aquí solo van modelos **propios de la Orden** (como `models/orden/escudo-orden.glb`) o naves diseñadas por nosotros. Si algún día RSI da un permiso por escrito, se guarda la prueba y se actualiza esta guía.

## Cómo preparar un modelo

1. Comprime con Meshopt (gltfpack de meshoptimizer):
   ```
   npx gltfpack -i nave.glb -o models/naves/nombre-de-la-nave.glb -cc -si 0.5
   ```
   Objetivo: entre 500 KB y 1.5 MB. Si pesa más, baja `-si` (0.3, 0.2…).
2. Agrégala en `datos/hologramas.json` (`naves` o `orden`), con su `glb` y su `credito`.
3. En la página de la nave, `IgnisHolo.boton(contenedor, 'Nombre de la nave')` pone el botón "🛰️ Ver holograma 3D" solo si la nave tiene holograma.
