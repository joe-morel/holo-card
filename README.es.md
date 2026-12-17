# holo-card

Carta coleccionable holográfica en 3D para la web. Arrástrala, inclínala, voltéala y edítala. En el celular, el modo carta muestra solo la carta a pantalla completa y la inclina al mover el equipo. El arcoíris del foil se calcula por píxel en un shader GLSL que modela una red de difracción. No es un degradé.

[Demo en vivo](https://holo-card-vert.vercel.app) · [Read in English](README.md)

![La carta inclinándose bajo una lámpara en movimiento](docs/preview.webp)

Este repo existe para mostrar una sola cosa: el módulo [`holo-card`](src/holo-card). La página que lo rodea (hero, controles, editor) es la demo. La carta de muestra es un futbolista, Sebastián Tapia, con una foto dividida en tres capas para que el jugador se despegue del fondo al inclinarla.

## Inicio rápido

Requiere Node 22.23.4 o superior y [pnpm](https://pnpm.io) 11.

```bash
pnpm install
pnpm dev       # http://localhost:4321
pnpm build     # sitio estático en dist/
pnpm preview   # sirve dist/
pnpm check     # revisa tipos de los .ts y .astro
```

El resultado es un sitio estático. Sirve cualquier hosting estático (Vercel, Netlify, Cloudflare Pages, GitHub Pages). La demo corre en Vercel. Si lo publicas en otro lado, cambia `site` en [astro.config.ts](astro.config.ts) por tu URL pública, y define también `base` cuando el sitio vive bajo una ruta, como en GitHub Pages.

La imagen para vistas previas de enlaces es [public/og.jpg](public/og.jpg), de 1200 × 630. Sus etiquetas `og:image` se construyen a partir de `site`, porque necesitan una URL absoluta.

## Usar el componente

`src/holo-card/` es TypeScript plano con una sola dependencia, `three`. Copia la carpeta a cualquier proyecto con Vite. Importa sus shaders con `?raw`, así que el bundler debe soportarlo.

```ts
import { createHoloCard } from './holo-card';

const card = createHoloCard(document.querySelector('#stage')!, {
  data: { name: 'Sebastián Tapia', type: 'Crack / N°10', text: '…', atk: '3000', def: '2500', num: '10', stars: 8 },
  artwork: {
    photo: '/card/photo.jpg',
    layers: { background: '/card/bg.jpg', midground: '/card/mid.jpg', mask: '/card/layers.png' },
  },
});

await card.ready;
card.setFinish('galaxy');
card.onFlip((backVisible) => console.log(backVisible));
```

La página que lo use debe aportar dos cosas:

- **Un escenario con alto.** El canvas rellena el elemento que le pasas, así que dale un alto explícito.
- **Las fuentes de la carta.** Big Shoulders Display (800, 900) y Saira Semi Condensed (500, 600, 700) deben estar cargadas en la página. El arte de la carta se dibuja en un canvas con las fuentes que existan en ese momento. [Base.astro](src/layouts/Base.astro) muestra cómo.

### Opciones

| Opción | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `data` | `CardData` | obligatoria | Nombre, línea de tipo, texto, ATQ, DEF, número y estrellas. |
| `artwork` | `Artwork` | obligatoria | Una `photo` y, opcionalmente, `layers` para el recorte con paralaje. Sin capas, la foto es una sola capa plana. |
| `finish` | `'prism' \| 'galaxy' \| 'ice-gold'` | `'prism'` | Patrón de surcos del foil. |
| `intensity` | `number` | `1` | Fuerza del foil. `0` lo apaga. |
| `gyro` | `boolean` | `true` | Activa el giroscopio en el primer toque en pantallas táctiles. iOS pide permiso en ese momento. |

### Instancia

| Miembro | Descripción |
| --- | --- |
| `ready` | Promesa que se resuelve cuando las fuentes y la obra cargaron y la carta ya se dibujó. |
| `setData(data)` | Redibuja ambas caras. Las llamadas dentro del mismo frame se agrupan. |
| `setFinish(finish)` | Cambia el patrón de surcos. |
| `setIntensity(value)` | Escala el foil. |
| `setArtwork(artwork)` | Cambia la foto. Si una llamada anterior sigue cargando, gana la última. |
| `flip()` | Da vuelta la carta. |
| `enableGyro()` | Inclina la carta con el equipo, tomando su posición actual como neutra. Se resuelve a `'on'`, `'denied'` o `'unsupported'`. Llámalo desde un toque, porque iOS solo pide permiso ahí. |
| `onFlip(callback)` | Se suscribe a los giros. Devuelve la función para cancelar. |
| `dispose()` | Detiene el render y libera listeners, texturas y el contexto WebGL. |

`createHoloCard` lanza `HoloCardUnsupportedError` cuando no hay WebGL, para que la página muestre su propia alternativa.

## Cómo funciona

**Arte en un canvas.** Cada cara se dibuja al cargar en un canvas de 1000 × 1400, dos veces. La primera pasada es el color. La segunda es una máscara de foil donde el canal rojo es la cantidad de foil, el verde es el metal dorado y el azul es la densidad de destellos. Ambas pasadas ejecutan el mismo código, así que la máscara siempre calza con el arte y el editor puede cambiar cualquier texto en vivo.

**Foto en tres capas.** [`tools/make_layers.py`](tools/make_layers.py) recorta la foto en fondo, retrato y jugador, una sola vez y fuera de línea. En el shader cada capa se desplaza distinto al inclinar la carta y recibe distinta cantidad de foil. El fondo destella por completo, el jugador casi nada, y el jugador lleva un borde iridiscente y proyecta sombra sobre las capas de atrás.

**Una red, no un degradé.** El foil real es aluminio con surcos separados por cerca de una micra. La luz de longitud de onda λ sale en el orden m cuando `(v + l)·g = m·λ / d`, donde `v` apunta al ojo, `l` a la lámpara, `g` es la dirección de los surcos y `d` su separación. El shader resuelve λ en cada píxel, para los órdenes 1 y 2, y la convierte a color con el ajuste de Wyman, Sloan y Shirley a las curvas CIE 1931. Las bandas aparecen solo donde los surcos reflejan la lámpara, por eso se deslizan por la carta al inclinarla.

**Acabados.** Prisma usa una red lineal ondulada. Galaxia reparte discos por la carta, cada uno con su propia red. Hielo oro quiebra la superficie en esquirlas de Voronoi, cada una con su red, teñidas de dorado.

**Lámparas.** Una lámpara alargada, muestreada tres veces a lo largo, sigue al puntero. Una lámpara de relleno queda al otro lado. Un estudio procedural se refleja en el marco dorado y en el laminado. Miles de escamas, cada una con su inclinación y su red, destellan solo cuando miran a la lámpara.

**Ejecución.** El render se detiene cuando la carta sale de pantalla. El pixel ratio se limita a 2. Con `prefers-reduced-motion` se apagan el vaivén y el balanceo en reposo. Three.js se carga bajo demanda, así que la página pinta antes de que llegue el chunk 3D.

## Modo carta

El botón "Modo carta" muestra la carta sola, a pantalla completa, y bloquea la página. El resto queda inerte, el scroll se bloquea y la pantalla no se apaga. Pide el giroscopio desde ese mismo toque, así que la carta sigue al celular de inmediato. Si no hay sensor o se niega el permiso, el aviso indica arrastrar. Escape o el botón "Salir" cierran el modo. Donde existe la Fullscreen API, también oculta las barras del navegador. Safari en iPhone no la tiene, así que ahí la carta llena el viewport visible.

Los sensores de movimiento solo funcionan con HTTPS. Probar en un celular por `http://<ip-de-tu-red>:4321` no moverá la carta, así que usa un túnel HTTPS.

## Usar otra foto

```bash
pip install -r tools/requirements.txt
python tools/make_layers.py foto.jpg                    # todo lo detectado va a la capa del frente
python tools/make_layers.py foto.jpg 400 440 860 1490   # x0 y0 x1 y1: recuadro solo del jugador del frente
```

Escribe `photo.jpg`, `bg.jpg`, `mid.jpg` y `layers.png` en `public/card/`. En `layers.png`, el rojo es la capa del retrato y el verde es el jugador. Una foto subida desde el editor no tiene recorte, así que se muestra como una sola capa.

## Estructura del proyecto

```
src/
  holo-card/          el módulo del que trata este repo
    index.ts            superficie pública
    create-holo-card.ts renderer, escena, bucle de render
    pose.ts             puntero, teclado y giroscopio → orientación de la carta
    geometry.ts         cuerpo redondeado con grosor y dos caras
    material.ts         material del shader y sus uniforms
    textures.ts         texturas de las caras y de la obra
    art/                dibujo en canvas: frente, reverso, primitivas, fuentes
    shader/             holo.vert.glsl, holo.frag.glsl
  components/         componentes Astro (Hero, Technique, Editor, Button, Field…)
  scripts/            conexión de la página (main.ts, editor.ts, card-mode.ts)
  data/default-card.ts  la carta de muestra, única fuente de verdad
tools/make_layers.py  foto → capas
docs/adr/             decisiones difíciles de ver desde el código
GLOSSARY.md           vocabulario usado en el código y los docs
```

## Decisiones y vocabulario

[GLOSSARY.md](GLOSSARY.md) define los términos del código y los docs (finish, foil mask, lamp, pose). [docs/adr](docs/adr) registra tres decisiones que de otro modo parecerían raras: el shader propio, el arte dibujado en canvas y el recorte de la foto fuera de línea. Ambos documentos están en inglés.

## Créditos

- Sebastián Tapia, por la foto y por ser la razón de esta carta. Saludos desde Chile 🇨🇱
- [holo.spot](https://github.com/dmitrykurash/holospot) de Dmitry Kurash (MIT), que defiende derivar el color del foil de la física de los surcos.
- Jos Stam, "Diffraction Shaders" (SIGGRAPH 1999) y el capítulo "Simulating Diffraction" de GPU Gems.
- Wyman, Sloan y Shirley, "Simple Analytic Approximations to the CIE XYZ Color Matching Functions" (2013).
- [Three.js](https://threejs.org) y [Astro](https://astro.build).

Hecho por [Joe Morel](https://www.joemorel.dev). Las fotos de `public/card/` son de muestra para mostrar el efecto.
