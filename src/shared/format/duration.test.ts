import { describe, expect, it } from 'vitest';
import { formatDuration, type DurationUnits } from './duration';

const units: DurationUnits = { days: 'd', hours: 'h', minutes: 'm' };

describe('formatDuration', () => {
  it('splits seconds into days, hours and minutes', () => {
    expect(formatDuration(312_600, units)).toBe('3 d 14 h 50 m');
    expect(formatDuration(343_298, units)).toBe('3 d 23 h 21 m');
  });

  it('drops the leading zero units', () => {
    expect(formatDuration(3_600, units)).toBe('1 h');
    expect(formatDuration(2_400, units)).toBe('40 m');
    expect(formatDuration(90, units)).toBe('1 m');
  });

  it('keeps one unit when nothing played', () => {
    expect(formatDuration(0, units)).toBe('0 m');
    // Below a minute plays as zero minutes rather than an empty string.
    expect(formatDuration(59, units)).toBe('0 m');
  });

  it('keeps an empty unit inside the amount', () => {
    expect(formatDuration(3 * 86_400 + 50 * 60, units)).toBe('3 d 0 h 50 m');
  });

  it('takes the unit words from the caller, so the dictionary owns them', () => {
    expect(formatDuration(90_000, { days: 'дн.', hours: 'ч.', minutes: 'мин.' })).toBe(
      '1 дн. 1 ч.',
    );
  });
});
