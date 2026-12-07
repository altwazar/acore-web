import { intlTag, type Locale } from '../i18n';

// Timestamps are rendered in UTC: acore-api answers RFC 3339 in UTC and the card
// carries no notion of the viewer's zone, so pinning the zone keeps one card
// showing one instant and keeps the tests independent of the machine's TZ.
// Formatters are cached per locale — creating them per cell is expensive.
const dateTimeFormatters = new Map<Locale, Intl.DateTimeFormat>();

function dateTimeFormatter(locale: Locale): Intl.DateTimeFormat {
  let formatter = dateTimeFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(intlTag[locale], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      // Two-digit 24-hour clock: the card shows UTC instants without a zone
      // marker, so "02:30" must not depend on the 12/24-hour habit of the locale.
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZone: 'UTC',
    });
    dateTimeFormatters.set(locale, formatter);
  }
  return formatter;
}

// An RFC 3339 timestamp from the API as a localized date and time.
export function formatDateTime(iso: string, locale: Locale): string {
  return dateTimeFormatter(locale).format(new Date(iso));
}
