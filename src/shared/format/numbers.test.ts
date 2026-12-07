import { describe, expect, it } from 'vitest';
import { formatNumber } from './numbers';

describe('formatNumber', () => {
  it('groups thousands the way the locale writes them', () => {
    expect(formatNumber(1522, 'enUS')).toBe('1,522');
    // ru-RU separates with a non-breaking space (plain or narrow, depending on ICU).
    expect(formatNumber(1522, 'ruRU')).toMatch(/^1[\s\u00a0\u202f]522$/);
  });

  it('leaves small numbers alone', () => {
    expect(formatNumber(0, 'enUS')).toBe('0');
    expect(formatNumber(999, 'enUS')).toBe('999');
  });
});
