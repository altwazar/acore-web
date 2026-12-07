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
  common: {
    loading: 'Loading…',
    empty: 'Nothing found',
    retry: 'Retry',
  },
};

export type Messages = typeof enUS;
