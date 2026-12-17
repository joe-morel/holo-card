import type { GyroStatus } from '../holo-card';
import { query } from './dom';
import { isolate } from './isolate';

interface CardModeHandlers {
  enableGyro(): Promise<GyroStatus>;
}

const HINT_VISIBLE_MS = 4000;
const HINTS: Record<GyroStatus, string> = {
  on: 'Mueve el celular para inclinar la carta · toca para voltear',
  denied: 'Sin permiso de movimiento. Arrastra para girar · toca para voltear',
  unsupported: 'Arrastra para girar · toca para voltear',
};

export function setupCardMode({ enableGyro }: CardModeHandlers) {
  const viewport = query<HTMLElement>('[data-viewport]');
  const exitButton = query<HTMLButtonElement>('[data-exit-card-mode]', viewport);
  const hint = query<HTMLElement>('[data-card-mode-hint]', viewport);
  const root = document.documentElement;

  let active = false;
  let opener: HTMLElement | null = null;
  let restoreInert = () => {};
  let wakeLock: WakeLockSentinel | null = null;
  let hintTimer: ReturnType<typeof setTimeout> | undefined;

  const keepScreenOn = async () => {
    try {
      wakeLock = (await navigator.wakeLock?.request('screen')) ?? null;
    } catch {}
  };

  const showHint = (status: GyroStatus) => {
    hint.textContent = HINTS[status];
    hint.removeAttribute('data-done');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => hint.toggleAttribute('data-done', true), HINT_VISIBLE_MS);
  };

  async function enter(from: HTMLElement) {
    if (active) return;
    active = true;
    opener = from;

    // The iOS motion permission and fullscreen both need the tap that got us here, so ask first.
    const gyro = enableGyro();
    viewport.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});

    viewport.toggleAttribute('data-card-mode', true);
    root.toggleAttribute('data-card-mode', true);
    hint.toggleAttribute('data-done', true);
    restoreInert = isolate(viewport);
    exitButton.focus();
    void keepScreenOn();
    showHint(await gyro);
  }

  async function exit() {
    if (!active) return;
    active = false;
    clearTimeout(hintTimer);
    viewport.removeAttribute('data-card-mode');
    root.removeAttribute('data-card-mode');
    restoreInert();
    void wakeLock?.release().catch(() => {});
    wakeLock = null;
    // Leaving fullscreen drops focus, so give it back only once that has finished.
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    opener?.focus();
  }

  document.querySelectorAll<HTMLElement>('[data-enter-card-mode]').forEach((button) => {
    button.addEventListener('click', () => void enter(button));
  });
  exitButton.addEventListener('click', () => void exit());
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape') void exit();
  });
  // Leaving fullscreen with the system gesture also leaves the mode.
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) void exit();
  });
  // The browser drops the wake lock when the tab is hidden.
  document.addEventListener('visibilitychange', () => {
    if (active && document.visibilityState === 'visible') void keepScreenOn();
  });
}
