import type { Artwork, CardData } from '../holo-card';

export const DEFAULT_CARD: CardData = {
  name: 'Sebastián Tapia',
  type: 'Crack / N°10 · Primera Adulta',
  text: 'Cuando el partido se cierra, aparece el 10. Gambeta corta, pase filtrado y sangre fría frente al arco: la cancha se ilumina cada vez que toca la pelota.',
  atk: '3000',
  def: '2500',
  num: '10',
  stars: 8,
};

const asset = (path: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/card/${path}`;

export const DEFAULT_ARTWORK: Artwork = {
  photo: asset('photo.jpg'),
  layers: {
    background: asset('bg.jpg'),
    midground: asset('mid.jpg'),
    mask: asset('layers.png'),
  },
};
