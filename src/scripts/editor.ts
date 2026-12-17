import type { CardData } from '../holo-card';
import { query } from './dom';

interface EditorHandlers {
  defaults: CardData;
  onData(data: CardData): void;
  onIntensity(value: number): void;
  onPhoto(url: string): void;
  onReset(): void;
}

function readCardData(form: HTMLFormElement, defaults: CardData): CardData {
  const fields = new FormData(form);
  const value = (name: string) => String(fields.get(name) ?? '').trim();
  const textOrDefault = (name: 'name' | 'type' | 'atk' | 'def' | 'num') => value(name) || defaults[name];

  return {
    name: textOrDefault('name'),
    type: textOrDefault('type'),
    text: value('text'),
    atk: textOrDefault('atk'),
    def: textOrDefault('def'),
    num: textOrDefault('num'),
    stars: Number(value('stars')) || defaults.stars,
  };
}

export function setupEditor({ defaults, onData, onIntensity, onPhoto, onReset }: EditorHandlers) {
  const dialog = query<HTMLDialogElement>('[data-editor]');
  const form = query<HTMLFormElement>('#card-form', dialog);
  const intensityInput = query<HTMLInputElement>('[name="intensity"]', form);
  const intensityOutput = query<HTMLOutputElement>('[data-intensity-output]', form);
  const photoInput = query<HTMLInputElement>('[data-photo-input]', form);
  const photoName = query<HTMLElement>('[data-photo-name]', form);
  const nameInput = query<HTMLInputElement>('[name="name"]', form);

  const showIntensity = () => {
    intensityOutput.value = `${Math.round(Number(intensityInput.value) * 100)} %`;
  };

  let photoUrl: string | null = null;
  const releasePhoto = () => {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = null;
  };

  form.addEventListener('input', (event) => {
    if (event.target === intensityInput) {
      showIntensity();
      onIntensity(Number(intensityInput.value));
    } else if (event.target !== photoInput) {
      onData(readCardData(form, defaults));
    }
  });

  // The form resets after this event fires, so read the restored state on the next tick.
  form.addEventListener('reset', () => {
    releasePhoto();
    photoName.textContent = 'Foto original';
    setTimeout(() => {
      showIntensity();
      onIntensity(Number(intensityInput.value));
      onData(readCardData(form, defaults));
      onReset();
    });
  });

  query('[data-photo-pick]', form).addEventListener('click', () => photoInput.click());
  photoInput.addEventListener('change', () => {
    const file = photoInput.files?.[0];
    if (!file) return;
    releasePhoto();
    photoUrl = URL.createObjectURL(file);
    photoName.textContent = file.name;
    onPhoto(photoUrl);
  });

  dialog.querySelectorAll('[data-editor-close]').forEach((button) => button.addEventListener('click', () => dialog.close()));
  // A click outside the panel lands on the <dialog> itself, not on its content.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });

  return {
    open() {
      dialog.showModal();
      if (matchMedia('(pointer: fine)').matches) nameInput.focus({ preventScroll: true });
    },
  };
}
