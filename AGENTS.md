# Agent guide

holo-card is a static Astro site that shows one thing: the `src/holo-card/` module, a 3D holographic card built with Three.js. Read [README.md](README.md) for how it works and [GLOSSARY.md](GLOSSARY.md) for the vocabulary. Use those terms in code, comments and commits.

## Commands

```bash
npm run dev      # http://localhost:4321
npm run check    # type-check .ts and .astro files
npm run build    # static site in dist/
```

Start the dev server in background mode with `astro dev --background`. Manage it with `astro dev stop`, `astro dev status` and `astro dev logs`.

## Conventions

- Code, comments and commit messages are in English. The text users see in the page is in Spanish.
- Comments explain why, never what. No docstring on a function whose name already says it.
- `src/holo-card/index.ts` is the whole public surface of the module. Keep it small. New behavior goes behind `createHoloCard`, not next to it.
- The sample card lives in `src/data/default-card.ts` and nowhere else. Components and scripts read it from there.
- A block of markup or CSS that appears twice becomes a component. Buttons are `Button.astro` and form fields are `Field.astro`.
- Respect `prefers-reduced-motion`, keep tap targets at 44 px or more, and gate hover styles behind `(hover: hover)`.
- `docs/adr/` holds decisions that are hard to reverse and surprising from the code. Do not reopen them without a reason.

## Before a pull request

1. `npm run check` reports 0 errors.
2. `npm run build` succeeds.
3. Open the page, tilt the card with the pointer, flip it, switch finishes and open the editor in light and dark themes.

## Astro documentation

Full documentation: https://docs.astro.build
