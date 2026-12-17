import { MathUtils } from 'three';
import type { GyroStatus } from './types';

const { clamp, degToRad } = MathUtils;

const IDLE_AFTER_SECONDS = 2.2;
const GYRO_STALE_SECONDS = 1;
// Desktop browsers expose the API but never send readings, so wait this long for the first one.
const GYRO_PROBE_MS = 1000;
const DRAG_THRESHOLD_PX = 7;

export interface PoseFrame {
  rotationX: number;
  rotationY: number;
  /** Y rotation relative to the face looking at the camera, in (-π, π]. Moves the photo layers. */
  relativeY: number;
  /** 0 when idle, 1 while someone interacts. */
  lift: number;
  lightX: number;
  lightY: number;
  fillX: number;
}

export interface Pose {
  step(dt: number, elapsed: number): Readonly<PoseFrame>;
  flip(): void;
  enableGyro(): Promise<GyroStatus>;
  onFlip(callback: (backVisible: boolean) => void): () => void;
  dispose(): void;
}

interface PoseOptions {
  reducedMotion: boolean;
  gyro: boolean;
}

type PermissionedOrientationEvent = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

const now = () => performance.now() / 1000;

export function createPose(stage: HTMLElement, { reducedMotion, gyro: useGyro }: PoseOptions): Pose {
  const abort = new AbortController();
  const { signal } = abort;
  const flipListeners = new Set<(backVisible: boolean) => void>();

  // Multiple of π: 0 shows the front, π the back.
  let restAngle = 0;
  let currentX = 0;
  let currentY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let lastMoveAt = -10;
  let lift = 0;

  const drag = { active: false, moved: false, startX: 0, startY: 0, startAngle: 0, x: 0, y: 0, velocity: 0, lastX: 0, lastTime: 0 };
  let tilt: { x: number; y: number } | null = null;
  let tiltOrigin: { beta: number; gamma: number } | null = null;
  let tiltAt = -10;

  const frame: PoseFrame = { rotationX: 0, rotationY: 0, relativeY: 0, lift: 0, lightX: 0, lightY: 0, fillX: 0 };

  const emitFlip = () => {
    const backVisible = Math.round(restAngle / Math.PI) % 2 !== 0;
    flipListeners.forEach((listener) => listener(backVisible));
  };
  const flip = () => {
    restAngle += Math.PI;
    emitFlip();
  };

  stage.addEventListener(
    'pointermove',
    (event) => {
      const rect = stage.getBoundingClientRect();
      pointerX = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      pointerY = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      lastMoveAt = now();
      if (!drag.active) return;

      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) drag.moved = true;
      if (!drag.moved) return;

      drag.y = drag.startAngle + dx * 0.011;
      drag.x = clamp(dy * 0.006, -0.6, 0.6);
      const time = performance.now();
      drag.velocity = ((event.clientX - drag.lastX) / Math.max(1, time - drag.lastTime)) * 16;
      drag.lastX = event.clientX;
      drag.lastTime = time;
    },
    { signal },
  );

  stage.addEventListener(
    'pointerdown',
    (event) => {
      drag.active = true;
      drag.moved = false;
      drag.startX = drag.lastX = event.clientX;
      drag.startY = event.clientY;
      drag.startAngle = drag.y = currentY;
      drag.x = currentX;
      drag.velocity = 0;
      drag.lastTime = performance.now();
      stage.setPointerCapture(event.pointerId);
    },
    { signal },
  );

  const release = (cancelled: boolean) => {
    if (!drag.active) return;
    drag.active = false;
    if (drag.moved) {
      restAngle = Math.round((drag.y + drag.velocity * 0.18) / Math.PI) * Math.PI;
      emitFlip();
    } else if (!cancelled) {
      flip();
    }
  };
  stage.addEventListener('pointerup', () => release(false), { signal });
  stage.addEventListener('pointercancel', () => release(true), { signal });
  stage.addEventListener('pointerleave', () => { if (!drag.active) lastMoveAt = -10; }, { signal });

  stage.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        flip();
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        restAngle += event.key === 'ArrowLeft' ? -Math.PI : Math.PI;
        emitFlip();
      }
    },
    { signal },
  );

  let gyroListening = false;
  let onFirstReading: (() => void) | null = null;
  const handleOrientation = (event: DeviceOrientationEvent) => {
    if (event.beta == null || event.gamma == null) return;
    tiltOrigin ??= { beta: event.beta, gamma: event.gamma };
    const beta = clamp(event.beta - tiltOrigin.beta, -35, 35);
    const gamma = clamp(event.gamma - tiltOrigin.gamma, -35, 35);
    tilt = { x: degToRad(beta) * 0.9, y: degToRad(gamma) * 1.1 };
    tiltAt = now();
    onFirstReading?.();
    onFirstReading = null;
  };

  // iOS only grants this permission from inside a user gesture, so call this from a tap handler.
  const enableGyro = async (): Promise<GyroStatus> => {
    const orientation = window.DeviceOrientationEvent as PermissionedOrientationEvent | undefined;
    if (!orientation) return 'unsupported';
    if (typeof orientation.requestPermission === 'function') {
      try {
        if ((await orientation.requestPermission()) !== 'granted') return 'denied';
      } catch {
        return 'denied';
      }
    }
    // Whatever pose the device has now becomes the neutral one.
    tiltOrigin = null;
    if (!gyroListening) {
      addEventListener('deviceorientation', handleOrientation, { signal });
      gyroListening = true;
    }
    return new Promise<GyroStatus>((resolve) => {
      const timer = setTimeout(() => {
        onFirstReading = null;
        resolve('unsupported');
      }, GYRO_PROBE_MS);
      onFirstReading = () => {
        clearTimeout(timer);
        resolve('on');
      };
    });
  };
  if (useGyro && matchMedia('(pointer: coarse)').matches) {
    stage.addEventListener('pointerdown', () => void enableGyro(), { once: true, signal });
  }

  return {
    step(dt, elapsed) {
      const idle = now() - lastMoveAt > IDLE_AFTER_SECONDS && !drag.active;
      const tilting = tilt !== null && now() - tiltAt < GYRO_STALE_SECONDS && !drag.active;

      let targetX: number;
      let targetY: number;
      if (tilting && tilt) {
        targetX = tilt.x;
        targetY = restAngle + tilt.y;
        pointerX = clamp(tilt.y / 0.5, -1, 1);
        pointerY = clamp(tilt.x / 0.34, -1, 1);
        lastMoveAt = now();
      } else if (drag.active && drag.moved) {
        targetX = drag.x;
        targetY = drag.y;
      } else if (idle && !reducedMotion) {
        targetX = Math.sin(elapsed * 0.7) * 0.14;
        targetY = restAngle + Math.sin(elapsed * 0.45) * 0.4;
      } else if (idle) {
        targetX = 0;
        targetY = restAngle;
      } else {
        targetX = pointerY * 0.34;
        targetY = restAngle + pointerX * 0.5;
      }

      const smoothing = 1 - Math.exp(-dt * (drag.active ? 14 : 6));
      currentX += (targetX - currentX) * smoothing;
      currentY += (targetY - currentY) * smoothing;
      lift += ((idle ? 0 : 1) - lift) * smoothing;

      frame.rotationX = currentX;
      frame.rotationY = currentY;
      frame.relativeY = Math.atan2(Math.sin(currentY - restAngle), Math.cos(currentY - restAngle));
      frame.lift = lift;
      frame.lightX = -0.35 + (idle ? Math.sin(elapsed * 0.5) * 0.45 : pointerX * 0.55);
      frame.lightY = 0.55 - (idle ? Math.cos(elapsed * 0.37) * 0.15 : pointerY * 0.45);
      frame.fillX = 0.7 - (idle ? Math.sin(elapsed * 0.31) * 0.3 : pointerX * 0.3);
      return frame;
    },
    flip,
    enableGyro,
    onFlip(callback) {
      flipListeners.add(callback);
      return () => flipListeners.delete(callback);
    },
    dispose() {
      abort.abort();
      flipListeners.clear();
    },
  };
}
