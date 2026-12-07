// Both the coin wallet and the play-time counters are "biggest unit first"
// lines. Empty units drop at the edges only: "20 silver" rather than
// "0 gold 20 silver", but a zero between two filled units stays, because
// dropping it would describe a different amount. A line of nothing keeps its
// smallest unit, so it reads as zero of something instead of an empty string.
export function showFilledUnits(parts: Array<[number, string]>): string {
  const first = parts.findIndex(([value]) => value > 0);
  if (first === -1) return formatUnit(parts[parts.length - 1]!);
  const last = parts.reduce((acc, [value], index) => (value > 0 ? index : acc), first);
  return parts.slice(first, last + 1).map(formatUnit).join(' ');
}

function formatUnit([value, unit]: [number, string]): string {
  return `${value} ${unit}`;
}
