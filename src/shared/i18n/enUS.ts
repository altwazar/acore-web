// The message tree of the default locale; every other locale must satisfy the
// same shape (`satisfies Messages`). Plain strings with {placeholders} filled
// through format().
export const enUS = {
  app: {
    title: 'Acore',
    subtitle: 'World of Warcraft character browser',
    nav: { characters: 'Characters' },
  },
  characters: {
    title: 'Characters',
    search: {
      placeholder: 'Search by name…',
      label: 'Name contains',
    },
    filters: {
      heading: 'Filters',
      race: 'Race',
      class: 'Class',
      gender: 'Gender',
      bots: 'Bots',
      guild: 'Guild',
      guildPlaceholder: 'Guild name contains',
      all: 'All',
      clear: 'Clear filters',
    },
    bots: {
      all: 'All',
      bots: 'Bots only',
      players: 'Players only',
    },
    // Column headers are UI text; the values under them (genderName, raceName,
    // className, guild name) come from the API and are rendered exactly as sent,
    // even when the seed data is not localized.
    table: {
      id: 'ID',
      name: 'Name',
      level: 'Level',
      gender: 'Gender',
      race: 'Race',
      class: 'Class',
      guild: 'Guild',
      bots: 'Bots',
    },
    guildless: '—',
    botBadge: 'bot',
    pagination: {
      prev: 'Previous',
      next: 'Next',
      page: 'Page {page} of {pages}',
      total: '{total} found',
    },
  },
  // One character page. The labels are only the headings the API does not answer:
  // every value under them (raceName, className, genderName, rankName, botTypeName,
  // bracket, treeName, skillName, categoryName, guild and team names) is data and
  // is rendered as sent, like in the list.
  character: {
    back: 'Back to characters',
    notFound: 'No such character',
    invalidName: 'A character name is one to twelve Latin letters',
    tabs: {
      overview: 'Overview',
      arena: 'Arena',
      talents: 'Talents',
      skills: 'Skills',
    },
    info: {
      level: 'Level',
      race: 'Race',
      class: 'Class',
      gender: 'Gender',
      faction: 'Faction',
      online: 'Online',
      offline: 'Offline',
      lastSeen: 'Last seen',
      noLastSeen: 'no logout recorded',
      created: 'Created',
      playTime: 'Total play time',
      levelTime: 'Time at this level',
      money: 'Money',
      achievements: 'Achievements',
      achievementPoints: 'Achievement points',
    },
    guild: {
      title: 'Guild',
      rank: 'Rank',
      leaderBadge: 'leader',
    },
    bot: {
      badge: 'bot',
      type: 'Bot type',
    },
    pvp: {
      title: 'PvP',
      honor: 'Honor points',
      honorToday: 'Honor today',
      kills: 'Kills',
      killsToday: 'Kills today',
    },
    arena: {
      teams: 'Arena teams',
      team: 'Team',
      bracket: 'Bracket',
      rating: 'Rating',
      captain: 'captain',
      personal: 'Personal ratings',
      mmr: 'MMR',
      maxMmr: 'Best MMR',
    },
    talents: {
      total: 'Talents learned',
      tree: 'Tree',
      spells: 'Spells',
    },
    skills: {
      name: 'Skill',
      value: 'Value',
      max: 'Max',
      uncategorized: 'Other',
    },
  },
  common: {
    loading: 'Loading…',
    empty: 'Nothing found',
    retry: 'Retry',
    // Words for the numbers the shared formatters split: the API sends seconds
    // (totaltime, leveltime) and one integer of copper.
    units: {
      days: 'd',
      hours: 'h',
      minutes: 'm',
      gold: 'gold',
      silver: 'silver',
      copper: 'copper',
    },
  },
};

export type Messages = typeof enUS;
