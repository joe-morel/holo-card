# Agent guide

holo-card is a static Astro site that shows one thing: the `src/holo-card/` module, a 3D holographic card built with Three.js. Read [README.md](README.md) for how it works and [GLOSSARY.md](GLOSSARY.md) for the vocabulary. Use those terms in code, comments and commits.

## Commands

```bash
pnpm dev      # http://localhost:4321
pnpm check    # type-check .ts and .astro files
pnpm build    # static site in dist/
```

Start the dev server in background mode with `astro dev --background`. Manage it with `astro dev stop`, `astro dev status` and `astro dev logs`.

## Conventions

- Code, comments and commit messages are in English. The text users see in the page is in Spanish.
- Comments explain why, never what. No docstring on a function whose name already says it.
- `src/holo-card/index.ts` is the whole public surface of the module. Keep it small. New behavior goes behind `createHoloCard`, not next to it.
- The sample card lives in `src/data/default-card.ts` and nowhere else. Components and scripts read it from there.
- Styling is Tailwind 4. Write utilities in the markup. The color tokens and the light and dark values are CSS variables in `src/styles/global.css`, exposed to Tailwind in `@theme`, and dark mode follows the `data-theme` attribute.
- A block of markup that appears twice becomes a component, not an `@apply` class. Buttons are `Button.astro` and form fields are `Field.astro`. `@apply` is only for styling slotted children or native dialog states, inside a component `<style>` that starts with `@reference`.
- Keep colors and shadows inside the variants of a component. Two utilities that set the same property fight by CSS order, not by class order.
- Respect `prefers-reduced-motion`, keep tap targets at 44 px or more, and gate hover styles behind `(hover: hover)`.
- `docs/adr/` holds decisions that are hard to reverse and surprising from the code. Do not reopen them without a reason.

## Before a pull request

1. `pnpm check` reports 0 errors.
2. `pnpm build` succeeds.
3. Open the page, tilt the card with the pointer, flip it, switch finishes and open the editor in light and dark themes.

## Astro documentation

Full documentation: https://docs.astro.build
