# Holo card

A collectible card rendered in 3D whose foil reacts to light like a real holographic card. These are the terms used in the code and the docs.

## Language

**Card**:
The 3D object: a gold body with a front face and a back face.
_Avoid_: model, mesh

**Face**:
One side of the card, front or back. Each face has its own card art and foil mask.
_Avoid_: side, page

**Card art**:
The flat artwork of a face: frame, plates, text and stats.
_Avoid_: texture, skin

**Foil mask**:
A second drawing of a face that says, pixel by pixel, how much foil, gold metal and glitter that pixel receives.
_Avoid_: alpha map, stencil

**Artwork**:
The photo shown behind the card art, optionally split into layers.
_Avoid_: image, picture

**Layer**:
One cutout of the photo, either background, midground (the portrait) or foreground (the player front and center). Each layer moves and shines differently.
_Avoid_: plane, depth

**Foil**:
The holographic surface that splits light into colors as the card tilts.
_Avoid_: shine, effect

**Grating**:
The microscopic grooves of the foil. Their direction and spacing decide which colors appear and where.
_Avoid_: pattern, texture

**Finish**:
The kind of grating a card uses: Prism (Prisma), Galaxy (Galaxia) or Ice gold (Hielo oro).
_Avoid_: mode, theme, style

**Intensity**:
How strong the foil looks. 1 is natural and 0 turns it off.
_Avoid_: opacity, brightness

**Lamp**:
A light source the foil reacts to. The card has an elongated key lamp that follows the pointer and a fill lamp on the other side.
_Avoid_: light

## Behavior

**Stage**:
The element the card is shown in.
_Avoid_: container, viewport

**Pose**:
How the card is turned at a given moment, the result of dragging, the pointer position, the keyboard, the gyroscope or the idle sway.
_Avoid_: transform, state

**Flip**:
Turning the card over to show its other face.
_Avoid_: rotate, toggle

**Card mode**:
A full-screen view that shows only the card, locks the page and follows the device's motion. In the page it is labeled "Modo carta".
_Avoid_: fullscreen, lightbox, immersive mode

**Idle**:
The state after about two seconds without interaction, when the card sways on its own.
_Avoid_: resting, sleeping
