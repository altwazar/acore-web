import { showFilledUnits } from './units';

// The API answers durations as the seconds the server stores them (characters
// .totaltime and .leveltime), so splitting them is presentation and the unit
// words are UI text from the message tree.
export interface DurationUnits {
  days: string;
  hours: string;
  minutes: string;
}

const MINUTE_SECONDS = 60;
const HOUR_SECONDS = 60 * MINUTE_SECONDS;
const DAY_SECONDS = 24 * HOUR_SECONDS;

// Whole minutes only: seconds of a play-time counter are noise in a browser.
// Zero units drop at the edges only, so 40 minutes of play read as "40 m" while
// "3 d 0 h 50 m" keeps its empty hours; the zero of a fresh level-1 character
// still says "0 m".
export function formatDuration(totalSeconds: number, units: DurationUnits): string {
  let rest = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(rest / DAY_SECONDS);
  rest -= days * DAY_SECONDS;
  const hours = Math.floor(rest / HOUR_SECONDS);
  rest -= hours * HOUR_SECONDS;
  const minutes = Math.floor(rest / MINUTE_SECONDS);

  const parts: Array<[number, string]> = [
    [days, units.days],
    [hours, units.hours],
    [minutes, units.minutes],
  ];
  return showFilledUnits(parts);
}
