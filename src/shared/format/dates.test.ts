import { describe, expect, it } from 'vitest';
import { formatDateTime } from './dates';

describe('formatDateTime', () => {
  it('renders an RFC 3339 instant with the words of the locale', () => {
    const en = formatDateTime('2026-03-23T02:30:53Z', 'enUS');
    const ru = formatDateTime('2026-03-23T02:30:53Z', 'ruRU');
    // Asserted loosely on purpose: the month name and the punctuation of the
    // pattern come from ICU, which the test runner does not pin.
    expect(en).toContain('2026');
    expect(en).toContain('Mar');
    expect(en).toContain('02:30');
    expect(ru).toContain('2026');
    expect(ru).toContain('02:30');
    expect(ru).not.toBe(en);
  });

  it('keeps the UTC instant of the answer instead of the local zone', () => {
    // 23:30Z stays 23:30 whatever the zone of the machine is; a local rendering
    // would push it into the next day.
    expect(formatDateTime('2026-03-23T23:30:00Z', 'enUS')).toContain('23:30');
  });
});
