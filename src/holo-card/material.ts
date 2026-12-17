import * as THREE from 'three';
import type { Finish } from './types';
import type { ArtworkTextures, FaceTextures } from './textures';
import holoVertexShader from './shader/holo.vert.glsl?raw';
import holoFragmentShader from './shader/holo.frag.glsl?raw';

// The shader picks the groove pattern by number.
const FINISH_INDEX: Record<Finish, number> = { prism: 0, galaxy: 1, 'ice-gold': 2 };

export interface Lamps {
  key: THREE.Vector3;
  fill: THREE.Vector3;
  strip: THREE.Vector3;
}

interface FoilMaterialOptions {
  face: FaceTextures;
  artwork: ArtworkTextures;
  lamps: Lamps;
  showsPhoto: boolean;
}

export function createFoilMaterial({ face, artwork, lamps, showsPhoto }: FoilMaterialOptions) {
  return new THREE.ShaderMaterial({
    vertexShader: holoVertexShader,
    fragmentShader: holoFragmentShader,
    uniforms: {
      uFace: { value: face.color },
      uMask: { value: face.mask },
      uPhoto: { value: artwork.photo },
      uBg: { value: artwork.background },
      uMid: { value: artwork.midground },
      uLayers: { value: artwork.layerMask },
      uTime: { value: 0 },
      uInt: { value: 1 },
      uMode: { value: 0 },
      uHasPhoto: { value: showsPhoto ? 1 : 0 },
      uHasLayers: { value: 0 },
      uTilt: { value: new THREE.Vector2() },
      uPhotoScale: { value: new THREE.Vector2(1, 1) },
      uL1: { value: lamps.key },
      uL2: { value: lamps.fill },
      uStrip: { value: lamps.strip },
    },
  });
}

export function finishIndex(finish: Finish) {
  return FINISH_INDEX[finish];
}
