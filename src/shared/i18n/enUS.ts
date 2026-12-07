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
      guildPlaceholder: 'Exact guild name',
      all: 'All',
      clear: 'Clear filters',
    },
    bots: {
      all: 'All',
      bots: 'Bots only',
      players: 'Players only',
    },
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
    // The API sends genderName untranslated (Male/Female) in every locale, so
    // these are frontend-side labels keyed by the contract's values.
    genderValues: {
      Male: 'Male',
      Female: 'Female',
    },
    faction: {
      Alliance: 'Alliance',
      Horde: 'Horde',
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
