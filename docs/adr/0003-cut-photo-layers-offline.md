# Cut photo layers offline

The background, midground and foreground layers are produced once by `tools/make_layers.py` and shipped as images. The browser does not segment the photo. Segmenting in the page would need a model download and seconds of inference, and the card needs its layers at first paint.

## Consequences

A photo uploaded from the editor has no layers, so it renders as a single flat layer without the parallax cutout. A new sample photo needs the Python tool, which needs `rembg`.
