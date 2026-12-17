# Draw card art on a canvas at runtime

Each face is drawn on a 2D canvas when the page loads, twice: once for color and once for the foil mask. The faces are not shipped as images. Both passes run the same drawing code, so the mask lines up with the art by construction, and the editor can change the name, text and stats live.

## Consequences

Fonts must be loaded before the first draw, and the host page owns that. The text fitting and wrapping logic lives in code. A static PNG face would be simpler, but it could not be edited.
