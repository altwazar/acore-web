// Item colors of the card. Keys are the numeric codes the API sends, not the
// dictionary names: `quality` and the socket `color` mask are the stable part of
// the answer (a code the dictionaries do not know still reaches the page without
// a name). The palette is the game's own item colors, borrowed for the accent;
// the words beside them stay the data the API sent.
export const QUALITY_COLORS: Record<number, string> = {
  0: '#9d9d9d', // Junk
  1: '#f0f0f0', // Common
  2: '#1eff00', // Uncommon
  3: '#0070dd', // Rare
  4: '#a335ee', // Epic
  5: '#ff8000', // Legendary
  6: '#e6cc80', // Artifact
  7: '#ffd100', // Heirloom
};

// socketColor_i masks: 1 Meta, 2 Red, 4 Yellow, 8 Blue, 14 Prismatic. A color the
// contract does not list has no dot, only its number.
export const SOCKET_COLORS: Record<number, string> = {
  1: '#9a9a9a', // Meta
  2: '#ff271f', // Red
  4: '#fff200', // Yellow
  8: '#488bff', // Blue
  14: '#f2e6b8', // Prismatic
};

export function qualityColor(quality: number): string | undefined {
  return QUALITY_COLORS[quality];
}

export function socketColor(color: number): string | undefined {
  return SOCKET_COLORS[color];
}
