import { isLocale, useLocale, type Locale } from './i18n';

// Language switcher in the header; keys match the API's ?locale= allowlist.
const OPTIONS: Array<{ locale: Locale; label: string }> = [
  { locale: 'enUS', label: 'English' },
  { locale: 'ruRU', label: 'Русский' },
];

export function LocaleSwitcher() {
  const { locale, setLocale } = useLocale();
  return (
    <select
      aria-label="Language"
      value={locale}
      onChange={(event) => {
        const next = event.target.value;
        if (isLocale(next)) setLocale(next);
      }}
      className="rounded border border-slate-700 bg-slate-800 px-2 py-1 text-sm text-slate-100"
    >
      {OPTIONS.map((option) => (
        <option key={option.locale} value={option.locale}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
