// The message tree of the default locale; every other locale must satisfy the
// same shape (`satisfies Messages`). Plain strings with {placeholders} filled
// through format().
export const enUS = {
  app: {
    title: 'Acore',
    subtitle: 'World of Warcraft character browser',
    nav: { characters: 'Characters' },
  },
  // Sign-in with a game account. The API answers every sign-in refusal in
  // English whatever ?locale= says, so these labels are ours, as everywhere.
  auth: {
    title: 'Sign in',
    subtitle: 'Sign in with your game account to browse the characters.',
    username: 'Account',
    password: 'Password',
    submit: 'Sign in',
    badUsername: 'Enter the account name, up to 32 characters',
    badPassword: 'Enter the password',
    invalidCredentials: 'Wrong account name or password',
    forbidden: 'This account cannot use the API: it is locked, banned or a bot account',
    tooMany: 'Too many sign-in attempts, try again in {seconds} s',
    tooManySoon: 'Too many sign-in attempts, try again later',
    failed: 'Sign-in failed, try again later',
    signedInAs: 'Signed in as {username}',
    logout: 'Sign out',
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
      faction: 'Faction',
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
    // The three states of ?faction=. These words are ours: they name the control,
    // while the faction of a row is a value the API sends and prints as sent.
    factions: {
      all: 'All',
      alliance: 'Alliance',
      horde: 'Horde',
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
      equipment: 'Equipment',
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
      noLastSeen: 'no logout recorded',
      created: 'Created',
      playTime: 'Total play time',
      levelTime: 'Time at this level',
      money: 'Money',
      achievements: 'Achievements',
      achievementCount: 'Count',
      achievementPoints: 'Points',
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
      // {n} is the specMask bit — the only id a build has, the database keeps no
      // build names (acore-api discovery/endpoint/api/v1/characters/03-spec.sql).
      builds: 'Talent builds',
      build: 'Build {n}',
      active: 'active',
      spec: 'Specialization',
      tree: 'Tree',
      points: 'Points',
      // A build the server reports as open but with no talent rows anywhere.
      open: 'The build is open, but no points were spent in it',
    },
    // The talent tab drawn as the client's talent window. Tree and talent names
    // and the rank descriptions are reference data — enUS-only on this server,
    // printed as sent; the $-codes of the descriptions are substituted from the
    // answer's spellData (features/talents/expand.ts) and the codes the data
    // cannot answer stay in the text. Only the wording around them is ours.
    talentTree: {
      builds: 'Talent builds',
      build: 'Build {n}',
      active: 'active',
      spec: 'Specialization',
      points: 'Points',
      open: 'The build is open, but no points were spent in it',
      rankOf: 'Rank {rank} of {max}',
      unlearned: 'not learned',
      // Learned rows the class reference does not describe — the seed has none,
      // the line exists so points never vanish from the picture.
      missing: 'Talents the reference does not describe',
      // A value the spell rolls between ($sN with dieSides > 1) prints both ends.
      range: '{from} to {to}',
    },
    // Words of the gear panel. Only the row labels are ours: the values they carry
    // — Head, Rare, Shoulders, Strength, Meta — are the dictionary keys the API
    // sends with every row, and they are printed as sent whatever the locale is
    // (as with raceName and className). Item names are the localized part.
    equipment: {
      empty: 'Nothing is equipped',
      itemLevel: 'Item level',
      requiredLevel: 'Requires level',
      durability: 'Durability',
      armor: 'Armor',
      block: 'Block',
      containerSlots: 'Slots',
      speed: 'Speed',
      damage: 'Damage',
      stats: 'Stats',
      sockets: 'Sockets',
      socketBonus: 'Socket bonus',
      enchant: 'Enchant',
      set: 'Set',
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
      // Spell durations in tooltips ($d) count down in seconds.
      seconds: 's',
      // Weapon speed travels in milliseconds (item_template.delay).
      milliseconds: 'ms',
      gold: 'gold',
      silver: 'silver',
      copper: 'copper',
    },
  },
};

export type Messages = typeof enUS;
