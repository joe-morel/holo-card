"""Cut a photo into the layers the card uses.

Usage:
  pip install -r tools/requirements.txt
  python tools/make_layers.py photo.jpg [x0 y0 x1 y1]

The optional box (in pixels of the original photo) encloses ONLY the front player.
With it, three layers are separated (background, portrait, player). Without it,
everything the model detects as a figure goes to the front layer.

Writes photo.jpg, bg.jpg, mid.jpg and layers.png to public/card/
(layers.png: R = portrait layer, G = front player).
"""
import sys, os
import numpy as np, cv2
from PIL import Image
from rembg import remove, new_session

src_path = sys.argv[1]
box = tuple(map(int, sys.argv[2:6])) if len(sys.argv) >= 6 else None
out = os.path.join(os.path.dirname(__file__), '..', 'public', 'card')
os.makedirs(out, exist_ok=True)

im = Image.open(src_path).convert('RGB')
session = new_session('isnet-general-use')
allm = np.array(remove(im, session=session, only_mask=True, post_process_mask=True))
if box:
    fg = np.zeros_like(allm)
    fg[box[1]:box[3], box[0]:box[2]] = np.array(remove(im.crop(box), session=session, only_mask=True, post_process_mask=True))
else:
    fg = allm.copy()

W = 1024; H = round(im.height * W / im.width)
img = cv2.resize(cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR), (W, H), interpolation=cv2.INTER_AREA)
allm = np.maximum(cv2.resize(allm, (W, H)), cv2.resize(fg, (W, H))); fg = cv2.resize(fg, (W, H))

def plate(img, mask, dil, scale):
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (dil, dil))
    m = cv2.dilate((mask > 60).astype(np.uint8) * 255, k)
    sw, sh = W // scale, H // scale
    inp = cv2.inpaint(cv2.resize(img, (sw, sh), interpolation=cv2.INTER_AREA), cv2.resize(m, (sw, sh), interpolation=cv2.INTER_NEAREST), 6, cv2.INPAINT_TELEA)
    up = cv2.resize(cv2.GaussianBlur(inp, (0, 0), 3.5), (W, H), interpolation=cv2.INTER_CUBIC)
    a = cv2.GaussianBlur(m, (0, 0), 6).astype(np.float32)[..., None] / 255
    return (img * (1 - a) + up * a).astype(np.uint8)

cv2.imwrite(os.path.join(out, 'photo.jpg'), img, [cv2.IMWRITE_JPEG_QUALITY, 86])
cv2.imwrite(os.path.join(out, 'bg.jpg'), plate(img, allm, 41, 4), [cv2.IMWRITE_JPEG_QUALITY, 82])
cv2.imwrite(os.path.join(out, 'mid.jpg'), plate(img, fg, 31, 2), [cv2.IMWRITE_JPEG_QUALITY, 84])
cv2.imwrite(os.path.join(out, 'layers.png'), cv2.merge([np.zeros_like(fg), fg, cv2.subtract(allm, fg)]))
print('Capas listas en', os.path.abspath(out))
