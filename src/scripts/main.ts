import { DEFAULT_ARTWORK, DEFAULT_CARD } from '../data/default-card';
import type { CardData, Finish, HoloCard } from '../holo-card';
import { query } from './dom';
import { setupCardMode } from './card-mode';
import { setupEditor } from './editor';

const hero = query<HTMLElement>('[data-hero]');
const stage = query<HTMLElement>('[data-stage]', hero);
const loading = query<HTMLElement>('[data-loading]', hero);
const hint = query<HTMLElement>('[data-hint]', hero);

// Three.js lives in its own chunk: the page paints first and the card loads after.
async function createCard() {
  const { createHoloCard, HoloCardUnsupportedError, FINISHES } = await import('../holo-card');
  try {
    return { card: createHoloCard(stage, { data: DEFAULT_CARD, artwork: DEFAULT_ARTWORK }), finishes: FINISHES };
  } catch (error) {
    if (!(error instanceof HoloCardUnsupportedError)) throw error;
    hero.toggleAttribute('data-unsupported', true);
    loading.textContent = 'Tu navegador no tiene WebGL activo, así que la carta 3D no puede mostrarse.';
    return null;
  }
}

function showCardData(data: CardData) {
  document.querySelectorAll<HTMLElement>('[data-bind]').forEach((element) => {
    element.textContent = String(data[element.dataset.bind as keyof CardData]);
  });
}

function connect(card: HoloCard, finishes: readonly string[]) {
  const isFinish = (value: string): value is Finish => finishes.includes(value);

  const editor = setupEditor({
    defaults: DEFAULT_CARD,
    onData: (data) => {
      card.setData(data);
      showCardData(data);
    },
    onIntensity: (value) => card.setIntensity(value),
    onPhoto: (url) => card.setArtwork({ photo: url }),
    onReset: () => card.setArtwork(DEFAULT_ARTWORK),
  });

  const openEditor = () => {
    // On phones the panel covers the bottom half, so scroll the card up to keep it visible while editing.
    const isPhone = matchMedia('(max-width: 720px)').matches;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = isPhone ? stage.getBoundingClientRect().top + scrollY - 64 : 0;
    scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
    editor.open();
  };

  setupCardMode({ enableGyro: () => card.enableGyro() });

  document.querySelectorAll('[data-open-editor]').forEach((button) => button.addEventListener('click', openEditor));
  document.querySelectorAll('[data-flip]').forEach((button) => button.addEventListener('click', () => card.flip()));

  hero.querySelectorAll<HTMLInputElement>('input[name="finish"]').forEach((input) => {
    input.addEventListener('change', () => {
      if (input.checked && isFinish(input.value)) card.setFinish(input.value);
    });
  });

  const stopWatchingFlips = card.onFlip(() => {
    stopWatchingFlips();
    setTimeout(() => hint.toggleAttribute('data-done', true), 1500);
  });

  card.ready.then(() => {
    loading.toggleAttribute('data-done', true);
    setTimeout(() => loading.remove(), 500);
  });
}

createCard().then((created) => created && connect(created.card, created.finishes));
