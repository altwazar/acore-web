import type { Messages } from './enUS';

export const ruRU = {
  app: {
    title: 'Acore',
    subtitle: 'Браузер персонажей World of Warcraft',
    nav: { characters: 'Персонажи' },
  },
  characters: {
    title: 'Персонажи',
    search: {
      placeholder: 'Поиск по имени…',
      label: 'Имя содержит',
    },
    filters: {
      heading: 'Фильтры',
      race: 'Раса',
      class: 'Класс',
      gender: 'Пол',
      bots: 'Боты',
      guild: 'Гильдия',
      guildPlaceholder: 'Точное имя гильдии',
      all: 'Все',
      clear: 'Сбросить фильтры',
    },
    bots: {
      all: 'Все',
      bots: 'Только боты',
      players: 'Только игроки',
    },
    table: {
      id: 'ID',
      name: 'Имя',
      level: 'Уровень',
      gender: 'Пол',
      race: 'Раса',
      class: 'Класс',
      guild: 'Гильдия',
      bots: 'Боты',
    },
    genderValues: {
      Male: 'Мужской',
      Female: 'Женский',
    },
    faction: {
      Alliance: 'Альянс',
      Horde: 'Орда',
    },
    guildless: '—',
    botBadge: 'бот',
    pagination: {
      prev: 'Назад',
      next: 'Вперёд',
      page: 'Страница {page} из {pages}',
      total: 'Найдено: {total}',
    },
  },
  common: {
    loading: 'Загрузка…',
    empty: 'Ничего не найдено',
    retry: 'Повторить',
  },
} satisfies Messages;
