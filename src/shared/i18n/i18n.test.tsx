import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { describe, beforeEach, expect, it } from 'vitest';
import { defaultLocale, format, isLocale, LocaleProvider, useLocale } from '.';
import { enUS } from './enUS';
import { ruRU } from './ruRU';

function Probe(): ReactNode {
  const { locale, setLocale, ui } = useLocale();
  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="title">{ui.app.nav.characters}</span>
      <button type="button" onClick={() => setLocale('ruRU')}>
        switch ruRU
      </button>
    </div>
  );
}

describe('locale dictionaries', () => {
  it('ruRU keeps the exact key set of enUS (satisfies Messages)', () => {
    // The `satisfies` in ruRU.ts already fails typecheck on drift; this guards
    // the runtime record too.
    const keys = (tree: Record<string, unknown>, prefix = ''): string[] =>
      Object.entries(tree).flatMap(([key, value]) =>
        typeof value === 'object' && value !== null
          ? keys(value as Record<string, unknown>, `${prefix}${key}.`)
          : [`${prefix}${key}`],
      );
    expect(keys(ruRU as unknown as Record<string, unknown>)).toEqual(
      keys(enUS as unknown as Record<string, unknown>),
    );
  });

  it('isLocale accepts only locales with message trees', () => {
    expect(isLocale('enUS')).toBe(true);
    expect(isLocale('ruRU')).toBe(true);
    expect(isLocale('deDE')).toBe(false); // in the API allowlist, no tree yet
    expect(isLocale('nonsense')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it('format fills {placeholders}', () => {
    expect(format('Page {page} of {pages}', { page: 2, pages: 7 })).toBe('Page 2 of 7');
    expect(format('{total} found', { total: 0 })).toBe('0 found');
    expect(format('no vars', {})).toBe('no vars');
  });
});

describe('LocaleProvider', () => {
  beforeEach(() => window.localStorage.clear());

  it('defaults to enUS', () => {
    render(
      <LocaleProvider>
        <Probe />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('locale')).toHaveTextContent('enUS');
    expect(screen.getByTestId('title')).toHaveTextContent('Characters');
  });

  it('switches the message tree and persists the choice', async () => {
    render(
      <LocaleProvider>
        <Probe />
      </LocaleProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'switch ruRU' }));
    expect(screen.getByTestId('locale')).toHaveTextContent('ruRU');
    expect(screen.getByTestId('title')).toHaveTextContent('Персонажи');
    expect(window.localStorage.getItem('acore-web.locale')).toBe('ruRU');
  });

  it('restores a persisted locale', () => {
    window.localStorage.setItem('acore-web.locale', 'ruRU');
    render(
      <LocaleProvider>
        <Probe />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('locale')).toHaveTextContent('ruRU');
  });

  it('falls back to the default locale for unknown stored values', () => {
    window.localStorage.setItem('acore-web.locale', 'klingon');
    render(
      <LocaleProvider>
        <Probe />
      </LocaleProvider>,
    );
    expect(screen.getByTestId('locale')).toHaveTextContent(defaultLocale);
  });
});
