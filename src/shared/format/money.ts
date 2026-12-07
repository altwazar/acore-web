import { showFilledUnits } from './units';

// characters.money is one integer of copper; the coin names are UI text of the
// message tree, the numbers are the game's own.
export interface MoneyUnits {
  gold: string;
  silver: string;
  copper: string;
}

export interface Money {
  gold: number;
  silver: number;
  copper: number;
}

export const COPPER_PER_SILVER = 100;
export const COPPER_PER_GOLD = 100 * COPPER_PER_SILVER;

export function splitCopper(copper: number): Money {
  const rest = Math.max(0, Math.floor(copper));
  const gold = Math.floor(rest / COPPER_PER_GOLD);
  const silver = Math.floor((rest - gold * COPPER_PER_GOLD) / COPPER_PER_SILVER);
  return { gold, silver, copper: rest - gold * COPPER_PER_GOLD - silver * COPPER_PER_SILVER };
}

// A wallet line: 20497012 becomes "2049 gold 70 silver 12 copper". Only the
// leading empty coin drops out — a fresh character is "20 silver", not
// "0 gold 20 silver" — while a coin inside the amount stays, so 5 gold 12 copper
// of 50012 keeps its "0 silver" rather than reading as 5 gold 12 something.
export function formatMoney(copper: number, units: MoneyUnits): string {
  const wallet = splitCopper(copper);
  return showFilledUnits([
    [wallet.gold, units.gold],
    [wallet.silver, units.silver],
    [wallet.copper, units.copper],
  ]);
}
