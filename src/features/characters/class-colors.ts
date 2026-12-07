// WoW class colors for the table accents; keys are the className dictionary
// keys the API returns (openapi catalog). Unknown keys fall back to default.
export const CLASS_COLORS: Record<string, string> = {
  Warrior: '#c79c6f',
  Paladin: '#f48cba',
  Hunter: '#abd473',
  Rogue: '#fff468',
  Priest: '#ffffff',
  DeathKnight: '#c41e3a',
  Shaman: '#0070dd',
  Mage: '#3fc7eb',
  Warlock: '#8788ee',
  Druid: '#ff7c0a',
};

export function classColor(className: string): string | undefined {
  return CLASS_COLORS[className];
}
