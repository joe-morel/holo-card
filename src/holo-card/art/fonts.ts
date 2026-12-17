const CARD_FONTS = [
  '900 80px "Big Shoulders Display"',
  '800 46px "Big Shoulders Display"',
  '500 30px "Saira Semi Condensed"',
  '700 30px "Saira Semi Condensed"',
  '600 20px "Saira Semi Condensed"',
];

const FONT_TIMEOUT_MS = 2500;

// The canvas draws with whatever font exists at that moment, so wait for them to load,
// but never block the card for longer than the timeout on a slow network.
export async function loadCardFonts(): Promise<void> {
  const loaded = Promise.all(CARD_FONTS.map((font) => document.fonts.load(font))).then(() => undefined);
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS));
  await Promise.race([loaded.catch(() => undefined), timeout]);
}
