# Compute the foil color from a diffraction model

The rainbow of the foil comes from solving the grating equation for the wavelength at every pixel and converting it to color. It is not an animated gradient or a prebaked texture. A gradient looks right from one angle and fake from the rest, while the grating moves its bands the way real foil does when you tilt it.

## Considered options

- **Gradient overlay.** Cheap and works without WebGL, but it reads as a sticker.
- **A third-party foil kit.** Possible, but this repo is meant to show the card. Writing the shader here keeps the layer mask, the parallax, the per-layer foil amount and the player rim in one readable pass.

## Consequences

The card needs WebGL. There is no gradient fallback, so `createHoloCard` throws `HoloCardUnsupportedError` and the page decides what to show.
