export interface CardData {
  name: string;
  type: string;
  text: string;
  atk: string;
  def: string;
  num: string;
  stars: number;
}

export type GyroStatus = 'on' | 'denied' | 'unsupported';

export const FINISHES = ['prism', 'galaxy', 'ice-gold'] as const;
export type Finish = (typeof FINISHES)[number];

export interface Artwork {
  photo: string;
  /** Without layers, the photo is a single layer with uniform foil. */
  layers?: {
    background: string;
    midground: string;
    /** R = portrait (midground), G = player (foreground). */
    mask: string;
  };
}

export interface HoloCardOptions {
  data: CardData;
  artwork: Artwork;
  finish?: Finish;
  /** Foil strength multiplier. 1 is natural, 0 turns the foil off. */
  intensity?: number;
  /** Turn the gyroscope on at the first touch on touch screens. On by default. */
  gyro?: boolean;
}

export interface HoloCard {
  /** Resolves once fonts and artwork are loaded and the card has been drawn. */
  readonly ready: Promise<void>;
  setData(data: CardData): void;
  setFinish(finish: Finish): void;
  setIntensity(value: number): void;
  setArtwork(artwork: Artwork): Promise<void>;
  flip(): void;
  /**
   * Starts tilting the card with the device, using its current position as neutral.
   * iOS asks for permission, so call it from a tap handler.
   */
  enableGyro(): Promise<GyroStatus>;
  /** Returns a function that unsubscribes. */
  onFlip(callback: (backVisible: boolean) => void): () => void;
  dispose(): void;
}

export class HoloCardUnsupportedError extends Error {
  constructor() {
    super('WebGL is not available in this browser.');
    this.name = 'HoloCardUnsupportedError';
  }
}
