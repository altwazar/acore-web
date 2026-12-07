import { describe, expect, it } from 'vitest';
import { COPPER_PER_GOLD, COPPER_PER_SILVER, formatMoney, splitCopper, type MoneyUnits } from './money';

const units: MoneyUnits = { gold: 'gold', silver: 'silver', copper: 'copper' };

describe('splitCopper', () => {
  it("uses the game's rate of 100 copper to a silver and 100 silver to a gold", () => {
    expect(COPPER_PER_SILVER).toBe(100);
    expect(COPPER_PER_GOLD).toBe(10_000);
    expect(splitCopper(20_497_012)).toEqual({ gold: 2049, silver: 70, copper: 12 });
    expect(splitCopper(134_289)).toEqual({ gold: 13, silver: 42, copper: 89 });
    expect(splitCopper(2_000)).toEqual({ gold: 0, silver: 20, copper: 0 });
    expect(splitCopper(0)).toEqual({ gold: 0, silver: 0, copper: 0 });
  });
});

describe('formatMoney', () => {
  it('renders every coin the wallet holds', () => {
    expect(formatMoney(20_497_012, units)).toBe('2049 gold 70 silver 12 copper');
    expect(formatMoney(134_289, units)).toBe('13 gold 42 silver 89 copper');
  });

  it('drops the empty coin at the edges only', () => {
    expect(formatMoney(2_000, units)).toBe('20 silver');
    expect(formatMoney(99, units)).toBe('99 copper');
    // A zero inside the amount stays: dropping it would read as another wallet.
    expect(formatMoney(50_012, units)).toBe('5 gold 0 silver 12 copper');
  });

  it('shows zero as zero copper', () => {
    expect(formatMoney(0, units)).toBe('0 copper');
  });
});
