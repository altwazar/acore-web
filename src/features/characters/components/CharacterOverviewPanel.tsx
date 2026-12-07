import type { CharacterDetail } from '../dto';
import type { Locale } from '../../../shared/i18n';
import { formatDateTime } from '../../../shared/format/dates';
import { formatNumber } from '../../../shared/format/numbers';
import { formatDuration, type DurationUnits } from '../../../shared/format/duration';
import { formatMoney, type MoneyUnits } from '../../../shared/format/money';
import { Empty, StatList, type StatItem } from './StatList';

interface CharacterOverviewPanelProps {
  detail: CharacterDetail;
  info: {
    online: string;
    offline: string;
    noLastSeen: string;
    created: string;
    playTime: string;
    levelTime: string;
    money: string;
    achievements: string;
    achievementCount: string;
    achievementPoints: string;
  };
  pvp: { title: string; honor: string; honorToday: string; kills: string; killsToday: string };
  bot: { type: string };
  botTypeName: string | undefined;
  units: DurationUnits & MoneyUnits;
  locale: Locale;
}

// The tab that always exists: the state of the character (online, played, money)
// and the counters that come with every card — PvP and, when the character has
// any, the summary of achievements. The guild and the identity fields are above
// the tabs, in the header.
export function CharacterOverviewPanel({
  detail,
  info,
  pvp,
  bot,
  botTypeName,
  units,
  locale,
}: CharacterOverviewPanelProps) {
  const status: StatItem[] = [
    {
      // The offline row carries the instant of the logout: logout_time = 0 comes
      // back as null, and then there is no instant to print.
      label: detail.online ? info.online : info.offline,
      value: detail.online ? (
        <span aria-hidden className="text-emerald-400">
          ●
        </span>
      ) : detail.lastSeenAt ? (
        formatDateTime(detail.lastSeenAt, locale)
      ) : (
        <span className="text-slate-400">{info.noLastSeen}</span>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <StatList
        items={[
          ...status,
          { label: info.created, value: formatDateTime(detail.creationDate, locale) },
          {
            label: info.playTime,
            value: formatDuration(detail.timePlayedSeconds, units),
          },
          {
            label: info.levelTime,
            value: formatDuration(detail.levelTimeSeconds, units),
          },
          { label: info.money, value: formatMoney(detail.moneyCopper, units) },
          ...(botTypeName ? [{ label: bot.type, value: botTypeName }] : []),
        ]}
      />

      <StatList
        title={pvp.title}
        items={[
          { label: pvp.honor, value: formatNumber(detail.pvp.honorPoints, locale) },
          { label: pvp.honorToday, value: formatNumber(detail.pvp.honorPointsToday, locale) },
          { label: pvp.kills, value: formatNumber(detail.pvp.kills, locale) },
          { label: pvp.killsToday, value: formatNumber(detail.pvp.killsToday, locale) },
        ]}
      />

      {detail.achievements ? (
        <StatList
          title={info.achievements}
          items={[
            {
              label: info.achievementCount,
              value: formatNumber(detail.achievements.count, locale),
            },
            {
              label: info.achievementPoints,
              value: formatNumber(detail.achievements.points, locale),
            },
          ]}
        />
      ) : (
        // A character without a single achievement: the block exists to say so.
        <StatList items={[{ label: info.achievements, value: <Empty /> }]} />
      )}
    </div>
  );
}
