import { intlTag, type Locale } from '../i18n';

// Counts (ratings, honor points, kills) get the grouping of the locale; the
// values themselves come from the API and are not re-localized in any other way.
const numberFormatters = new Map<Locale, Intl.NumberFormat>();

function numberFormatter(locale: Locale): Intl.NumberFormat {
  let formatter = numberFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.NumberFormat(intlTag[locale]);
    numberFormatters.set(locale, formatter);
  }
  return formatter;
}

export function formatNumber(value: number, locale: Locale): string {
  return numberFormatter(locale).format(value);
}
