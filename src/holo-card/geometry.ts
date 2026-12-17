import * as THREE from 'three';
import { ART } from './art/primitives';

// Real card proportions: 63 × 88 mm.
export const CARD_WIDTH = 2.5;
export const CARD_HEIGHT = 3.5;

const THICKNESS = 0.028;
// Avoids z-fighting between each face and the edge.
const FACE_OFFSET = 0.0006;
// Same radius as the canvas art, converted to scene units.
const CORNER_RADIUS = (ART.radius * CARD_WIDTH) / ART.width;
const CURVE_SEGMENTS = 32;

function roundedCardShape() {
  const w = CARD_WIDTH / 2;
  const h = CARD_HEIGHT / 2;
  const r = CORNER_RADIUS;
  const shape = new THREE.Shape();
  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.absarc(w - r, -h + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(w, h - r);
  shape.absarc(w - r, h - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-w + r, h);
  shape.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-w, -h + r);
  shape.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

function faceGeometry(shape: THREE.Shape, isBack: boolean) {
  const geometry = new THREE.ShapeGeometry(shape, CURVE_SEGMENTS);
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getX(i) + CARD_WIDTH / 2) / CARD_WIDTH, (position.getY(i) + CARD_HEIGHT / 2) / CARD_HEIGHT);
  }
  if (isBack) geometry.rotateY(Math.PI);
  return geometry;
}

export function createCardMesh(frontMaterial: THREE.Material, backMaterial: THREE.Material) {
  const shape = roundedCardShape();
  const bodyGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: THICKNESS,
    bevelEnabled: false,
    curveSegments: CURVE_SEGMENTS,
  }).translate(0, 0, -THICKNESS / 2);
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: '#c99a3c', metalness: 0.85, roughness: 0.32 });

  const front = new THREE.Mesh(faceGeometry(shape, false), frontMaterial);
  front.position.z = THICKNESS / 2 + FACE_OFFSET;
  const back = new THREE.Mesh(faceGeometry(shape, true), backMaterial);
  back.position.z = -THICKNESS / 2 - FACE_OFFSET;

  const group = new THREE.Group();
  group.add(new THREE.Mesh(bodyGeometry, bodyMaterial), front, back);

  return {
    group,
    dispose() {
      bodyGeometry.dispose();
      bodyMaterial.dispose();
      front.geometry.dispose();
      back.geometry.dispose();
    },
  };
}
