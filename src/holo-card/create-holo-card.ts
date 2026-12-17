import * as THREE from 'three';
import { drawBack } from './art/back';
import { loadCardFonts } from './art/fonts';
import { drawFront } from './art/front';
import { CARD_HEIGHT, CARD_WIDTH, createCardMesh } from './geometry';
import { createFoilMaterial, finishIndex, type Lamps } from './material';
import { createPose } from './pose';
import { createArtworkTextures, createFaceTextures, loadImage } from './textures';
import { HoloCardUnsupportedError, type Artwork, type HoloCard, type HoloCardOptions } from './types';

// Share of the stage height or width the card fills.
const FILL_RATIO = 0.86;
const MAX_PIXEL_RATIO = 2;

function createRenderer(stage: HTMLElement) {
  try {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, MAX_PIXEL_RATIO));
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    stage.appendChild(renderer.domElement);
    return renderer;
  } catch {
    throw new HoloCardUnsupportedError();
  }
}

export function createHoloCard(stage: HTMLElement, options: HoloCardOptions): HoloCard {
  const { finish = 'prism', intensity = 1, gyro = true } = options;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const abort = new AbortController();

  const renderer = createRenderer(stage);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const anisotropy = renderer.capabilities.getMaxAnisotropy();

  const frontFace = createFaceTextures(anisotropy);
  const backFace = createFaceTextures(anisotropy);
  const artwork = createArtworkTextures(anisotropy);

  const lamps: Lamps = {
    key: new THREE.Vector3(-0.35, 0.55, 1),
    fill: new THREE.Vector3(0.7, -0.25, 1),
    strip: new THREE.Vector3(1, 0, 0),
  };
  const frontMaterial = createFoilMaterial({ face: frontFace, artwork, lamps, showsPhoto: true });
  const backMaterial = createFoilMaterial({ face: backFace, artwork, lamps, showsPhoto: false });
  const materials = [frontMaterial, backMaterial];
  for (const material of materials) {
    material.uniforms.uMode.value = finishIndex(finish);
    material.uniforms.uInt.value = intensity;
  }

  const card = createCardMesh(frontMaterial, backMaterial);
  scene.add(card.group, new THREE.AmbientLight('#8fb4ff', 0.7));
  const sun = new THREE.DirectionalLight('#fff2d0', 2.2);
  sun.position.set(-2, 3, 4);
  scene.add(sun);

  const resize = () => {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distanceForHeight = CARD_HEIGHT / FILL_RATIO / (2 * tan);
    const distanceForWidth = CARD_WIDTH / FILL_RATIO / (2 * tan * camera.aspect);
    camera.position.set(0, 0, Math.max(distanceForHeight, distanceForWidth));
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  resize();

  const pose = createPose(stage, { reducedMotion, gyro });

  let data = options.data;
  let needsRedraw = false;
  const redraw = () => {
    frontFace.redraw((ctx, pass) => drawFront(ctx, pass, data));
    backFace.redraw((ctx, pass) => drawBack(ctx, pass, data));
    needsRedraw = false;
  };
  // A font that finishes loading after the first draw triggers a redraw.
  document.fonts.addEventListener('loadingdone', () => (needsRedraw = true), { signal: abort.signal });

  const clock = new THREE.Clock();
  let elapsed = 0;
  const renderFrame = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;
    if (needsRedraw) redraw();

    const current = pose.step(dt, elapsed);
    card.group.rotation.set(current.rotationX, current.rotationY, 0);
    card.group.position.y = reducedMotion ? 0 : Math.sin(elapsed * 1.1) * 0.03;
    card.group.scale.setScalar(1 + current.lift * 0.025);
    lamps.key.set(current.lightX, current.lightY, 1);
    lamps.fill.set(current.fillX, -0.25, 1);
    for (const material of materials) {
      material.uniforms.uTime.value = elapsed;
      material.uniforms.uTilt.value.set(current.relativeY, current.rotationX);
    }
    renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(renderFrame);

  // No GPU work while the card is off screen.
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    renderer.setAnimationLoop(entry.isIntersecting ? renderFrame : null);
  });
  visibilityObserver.observe(stage);

  let latestArtwork = 0;
  let disposed = false;
  const setArtwork = async (next: Artwork) => {
    const request = ++latestArtwork;
    const [photo, background, midground, mask] = await Promise.all(
      [next.photo, next.layers?.background, next.layers?.midground, next.layers?.mask].map(loadImage),
    );
    if (disposed || request !== latestArtwork || !photo) return;

    artwork.photo.image = photo;
    artwork.photo.needsUpdate = true;
    const imageAspect = photo.width / photo.height;
    const cardAspect = CARD_WIDTH / CARD_HEIGHT;
    frontMaterial.uniforms.uPhotoScale.value.set(
      imageAspect > cardAspect ? cardAspect / imageAspect : 1,
      imageAspect > cardAspect ? 1 : imageAspect / cardAspect,
    );

    const hasLayers = Boolean(background && midground && mask);
    if (hasLayers) {
      artwork.background.image = background;
      artwork.midground.image = midground;
      artwork.layerMask.image = mask;
      artwork.background.needsUpdate = artwork.midground.needsUpdate = artwork.layerMask.needsUpdate = true;
    }
    frontMaterial.uniforms.uHasLayers.value = hasLayers ? 1 : 0;
  };

  const ready = Promise.all([loadCardFonts(), setArtwork(options.artwork)]).then(redraw);

  return {
    ready,
    setData(next) {
      data = next;
      needsRedraw = true;
    },
    setFinish(next) {
      for (const material of materials) material.uniforms.uMode.value = finishIndex(next);
    },
    setIntensity(value) {
      for (const material of materials) material.uniforms.uInt.value = value;
    },
    setArtwork,
    flip: pose.flip,
    enableGyro: pose.enableGyro,
    onFlip: pose.onFlip,
    dispose() {
      disposed = true;
      abort.abort();
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      pose.dispose();
      card.dispose();
      frontMaterial.dispose();
      backMaterial.dispose();
      frontFace.dispose();
      backFace.dispose();
      artwork.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
