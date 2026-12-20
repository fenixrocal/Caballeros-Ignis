# 🔥 Caballeros Ignis · La Orden

Web de la comunidad **Caballeros Ignis**: La Orden, sus Sendas y rangos, el bot Ignis, un **Taller de naves** de Star Citizen y, pronto, la traducción del juego al español latino.

## Qué hay aquí
- `index.html`: página principal.
- `dps.html`: el Taller de naves, que es [ProteoDPS](https://braisswc-stack.github.io/ProteoDPS-/) de Braisro28 dentro de la web (`taller.html` lleva ahí).
- `estilos.css` e `img/`: diseño y logo.

## Créditos
- Taller de naves: [ProteoDPS](https://braisswc-stack.github.io/ProteoDPS-/) de Braisro28, con su permiso.

Sitio de fans, no oficial. Star Citizen® y Roberts Space Industries® son marcas de Cloud Imperium Games. No tenemos relación con Cloud Imperium Games.

## 🧰 Páginas

| Página | Qué hace | Datos |
|---|---|---|
| `index.html` | Inicio: la Orden, herramientas, rangos, el bot y cómo unirse | `ajustes.js` |
| `comercio.html` | Rutas de comercio y precios (como `/calcular` y `/precio`) | UEX en vivo |
| `crafteo.html` | Blueprints, misiones y materiales (como `/blueprint` y `/mision`) | `datos/crafteo.json` |
| `mineria.html` | Minerales, mejor configuración y firmas (como `/mineral` y `/firma`) | `datos/mineria.json`, `datos/firmas.json` |
| `hangar.html` | Executive Hangar de Pyro con holograma y cuenta atrás (como `/hangar`); se calibra en el panel | ciclo de la comunidad (Exec_Hangar) |
| `equipo.html` | Armas, armaduras y componentes: dónde comprar (UEX en vivo) y qué misiones dan el blueprint | `datos/objetos.json` + UEX en vivo |
| `naves.html` | Ficha de la nave y dónde comprarla o rentarla (como `/nave`) | UEX en vivo |
| `dps.html` | Taller de naves: ProteoDPS de Braisro28 | ProteoDPS |

Los archivos de `datos/` los genera el bot con `node tools/exportar-web.js` (misma lógica que Ignis, datos del juego de SCMDB).
`comun.js` tiene el menú y el pie de todas las páginas.

## ⚙️ Cambiar colores, foto y textos (solo el dueño)

Entra a **https://fenixrocal.github.io/Caballeros-Ignis/panel.html** con tu llave de GitHub
(el panel explica cómo sacarla: token *fine-grained* solo para este repositorio, con *Contents: Read and write*).
Cambia lo que quieras y pulsa **Guardar**. Sin la llave, el panel no deja ver ni guardar nada.
