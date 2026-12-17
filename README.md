# holo-card

A 3D holographic trading card for the web. Drag it, tilt it, flip it, edit it. On a phone, card mode shows only the card full screen and tilts it as you move the device. The rainbow on the foil is computed per pixel in a GLSL shader that models a diffraction grating. It is not a gradient.

[Live demo](https://holo-card-vert.vercel.app) · [Leer en español](README.es.md)

![The card tilting under a moving lamp](docs/preview.webp)

This repo exists to show one thing: the [`holo-card`](src/holo-card) module. The page around it (hero, controls, editor) is the demo. The sample card is a footballer, Sebastián Tapia, with a photo split into three layers so the player lifts off the background when you tilt.

## Quick start

Requires Node 22.23.4 or newer and [pnpm](https://pnpm.io) 11.

```bash
pnpm install
pnpm dev       # http://localhost:4321
pnpm build     # static site in dist/
pnpm preview   # serve dist/
pnpm check     # type-check .ts and .astro files
```

The output is a static site. Any static host works (Vercel, Netlify, Cloudflare Pages, GitHub Pages). The demo runs on Vercel. If you host it elsewhere, change `site` in [astro.config.ts](astro.config.ts) to your public URL, and also set `base` when the site lives under a path, as on GitHub Pages.

The share image for link previews is [public/og.jpg](public/og.jpg), 1200 × 630. Its `og:image` tags are built from `site`, because they need an absolute URL.

## Use the component

`src/holo-card/` is plain TypeScript with one dependency, `three`. Copy the folder into any Vite-based project. It imports its shaders with `?raw`, so the bundler must support that.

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

Two things the host page has to provide:

- **A stage with a height.** The canvas fills the element you pass, so give it an explicit height.
- **The card fonts.** Big Shoulders Display (800, 900) and Saira Semi Condensed (500, 600, 700) must be loaded in the page. The card art is drawn on a canvas with whatever fonts exist at that moment. [Base.astro](src/layouts/Base.astro) shows how.

### Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `CardData` | required | Name, type line, text, ATQ, DEF, number and star count. |
| `artwork` | `Artwork` | required | A `photo`, plus optional `layers` for the parallax cutout. Without layers the photo is one flat layer. |
| `finish` | `'prism' \| 'galaxy' \| 'ice-gold'` | `'prism'` | Groove pattern of the foil. |
| `intensity` | `number` | `1` | Foil strength. `0` turns it off. |
| `gyro` | `boolean` | `true` | Turn the gyroscope on at the first touch on touch screens. iOS asks for permission then. |

### Instance

| Member | Description |
| --- | --- |
| `ready` | Promise that resolves once fonts and artwork are loaded and the card is drawn. |
| `setData(data)` | Redraws both faces. Calls made in the same frame are batched. |
| `setFinish(finish)` | Switches the groove pattern. |
| `setIntensity(value)` | Scales the foil. |
| `setArtwork(artwork)` | Swaps the photo. A later call wins if an earlier one is still loading. |
| `flip()` | Turns the card over. |
| `enableGyro()` | Tilts the card with the device, using its current position as neutral. Resolves to `'on'`, `'denied'` or `'unsupported'`. Call it from a tap, because iOS only asks for permission there. |
| `onFlip(callback)` | Subscribes to flips. Returns a function that unsubscribes. |
| `dispose()` | Stops rendering and frees listeners, textures and the WebGL context. |

`createHoloCard` throws `HoloCardUnsupportedError` when WebGL is not available, so the host page can show its own fallback.

## How it works

**Card art on a canvas.** Each face is drawn at runtime on a 1000 × 1400 canvas, twice. The first pass is the color. The second is a foil mask where the red channel is foil amount, green is gold metal and blue is glitter density. Both passes run the same drawing code, so the mask always lines up with the art, and the editor can change any text live.

**Three photo layers.** [`tools/make_layers.py`](tools/make_layers.py) cuts the photo into background, portrait and player, once, offline. In the shader each layer shifts by a different amount as the card tilts and receives a different amount of foil. The background glitters fully, the player barely at all, and the player gets an iridescent rim and a shadow on the layers behind.

**A grating, not a gradient.** Real foil is aluminium with grooves about one micron apart. Light of wavelength λ leaves at order m when `(v + l)·g = m·λ / d`, where `v` points to the eye, `l` to the lamp, `g` is the groove direction and `d` the spacing. The shader solves that for λ at every pixel, for orders 1 and 2, and converts λ to color with the Wyman, Sloan and Shirley fit of the CIE 1931 curves. Bands appear only where the grooves mirror the lamp, so they slide across the card as you tilt it.

**Finishes.** Prism uses a wavy linear grating. Galaxy puts discs on the card, each with its own grating. Ice gold breaks the surface into Voronoi shards, each with its own grating, tinted gold.

**Lamps.** An elongated lamp, sampled three times along its length, follows the pointer. A fill lamp sits on the other side. A procedural studio reflects in the gold frame and the clear coat. Thousands of flakes, each with its own tilt and grating, flash only when they face the lamp.

**Runtime.** Rendering stops when the card is off screen. The pixel ratio is capped at 2. With `prefers-reduced-motion` the idle sway and bobbing are off. Three.js is loaded on demand, so the page paints before the 3D chunk arrives.

## Card mode

The "Modo carta" button shows the card alone, full screen, and locks the page. The rest of the page becomes inert, scrolling is blocked and the screen stays on. It asks for the gyroscope from that same tap, so the card follows the phone right away. If there is no sensor or the permission is denied, the hint says to drag instead. Escape or the "Salir" button leaves the mode. Where the Fullscreen API exists, it hides the browser bars too. iPhone Safari does not have it, so there the card fills the visible viewport.

Motion sensors only work on HTTPS. Testing on a phone through `http://<your-lan-ip>:4321` will not move the card, so use an HTTPS tunnel.

## Use another photo

```bash
pip install -r tools/requirements.txt
python tools/make_layers.py photo.jpg                    # everything detected goes to the front layer
python tools/make_layers.py photo.jpg 400 440 860 1490   # x0 y0 x1 y1: box around the front player only
```

It writes `photo.jpg`, `bg.jpg`, `mid.jpg` and `layers.png` into `public/card/`. In `layers.png`, red is the portrait layer and green is the player. A photo uploaded from the editor has no cutout, so it renders as a single layer.

## Project layout

```
src/
  holo-card/          the module this repo is about
    index.ts            public surface
    create-holo-card.ts renderer, scene, render loop
    pose.ts             pointer, keyboard and gyroscope → card orientation
    geometry.ts         rounded body with thickness and two faces
    material.ts         shader material and its uniforms
    textures.ts         face and artwork textures
    art/                canvas drawing: front, back, primitives, fonts
    shader/             holo.vert.glsl, holo.frag.glsl
  components/         Astro components (Hero, Technique, Editor, Button, Field…)
  scripts/            page wiring (main.ts, editor.ts, card-mode.ts)
  data/default-card.ts  the sample card, single source of truth
tools/make_layers.py  photo → layers
docs/adr/             decisions that are hard to see from the code
GLOSSARY.md           vocabulary used in the code and docs
```

## Decisions and vocabulary

[GLOSSARY.md](GLOSSARY.md) defines the terms used in code and docs (finish, foil mask, lamp, pose). [docs/adr](docs/adr) records three decisions that would otherwise look odd: the in-repo shader, the canvas-drawn card art, and the offline photo cutout.

## Credits

- Sebastián Tapia, for the photo and the reason this card exists. Greetings from Chile 🇨🇱
- [holo.spot](https://github.com/dmitrykurash/holospot) by Dmitry Kurash (MIT), which makes the case for deriving foil color from groove physics.
- Jos Stam, "Diffraction Shaders" (SIGGRAPH 1999) and the GPU Gems chapter "Simulating Diffraction".
- Wyman, Sloan and Shirley, "Simple Analytic Approximations to the CIE XYZ Color Matching Functions" (2013).
- [Three.js](https://threejs.org) and [Astro](https://astro.build).

Made by [Joe Morel](https://www.joemorel.dev). The photos in `public/card/` are samples to show the effect.
