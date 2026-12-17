import * as THREE from 'three';
import { ART, type Ctx, type Pass } from './art/primitives';

function createCanvas() {
  return Object.assign(document.createElement('canvas'), { width: ART.width, height: ART.height });
}

function createCanvasTexture(canvas: HTMLCanvasElement, srgb: boolean, anisotropy: number) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

function createImageTexture(srgb: boolean, anisotropy: number) {
  const texture = new THREE.Texture();
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

export function loadImage(src: string | undefined): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

export function createFaceTextures(anisotropy: number) {
  const colorCanvas = createCanvas();
  const maskCanvas = createCanvas();
  const color = createCanvasTexture(colorCanvas, true, anisotropy);
  const mask = createCanvasTexture(maskCanvas, false, anisotropy);

  return {
    color,
    mask,
    redraw(draw: (ctx: Ctx, pass: Pass) => void) {
      draw(colorCanvas.getContext('2d')!, 'color');
      draw(maskCanvas.getContext('2d')!, 'mask');
      color.needsUpdate = mask.needsUpdate = true;
    },
    dispose() {
      color.dispose();
      mask.dispose();
    },
  };
}

export function createArtworkTextures(anisotropy: number) {
  const photo = createImageTexture(true, anisotropy);
  const background = createImageTexture(true, anisotropy);
  const midground = createImageTexture(true, anisotropy);
  const layerMask = createImageTexture(false, anisotropy);

  return {
    photo,
    background,
    midground,
    layerMask,
    dispose() {
      for (const texture of [photo, background, midground, layerMask]) texture.dispose();
    },
  };
}

export type FaceTextures = ReturnType<typeof createFaceTextures>;
export type ArtworkTextures = ReturnType<typeof createArtworkTextures>;
