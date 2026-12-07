import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import characterFull from '../../../test/fixtures/character-full.json';
import characterPlain from '../../../test/fixtures/character-plain.json';
import characterAddclassBot from '../../../test/fixtures/character-addclass-bot.json';
import { CharacterDetailSchema } from '../dto';
import { CharacterOverviewPanel } from './CharacterOverviewPanel';

const info = {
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
};
const pvp = {
  title: 'PvP',
  honor: 'Honor points',
  honorToday: 'Honor today',
  kills: 'Kills',
  killsToday: 'Kills today',
};
const units = { days: 'd', hours: 'h', minutes: 'm', gold: 'gold', silver: 'silver', copper: 'copper' };

function renderOverview(fixture: unknown, botTypeName: string | undefined) {
  render(
    <CharacterOverviewPanel
      detail={CharacterDetailSchema.parse(fixture)}
      info={info}
      pvp={pvp}
      bot={{ type: 'Bot type' }}
      botTypeName={botTypeName}
      units={units}
      locale="enUS"
    />,
  );
}

describe('CharacterOverviewPanel', () => {
  it('prints the state, the wallet and the play time of the answer', () => {
    renderOverview(characterFull.data, characterFull.data.botTypeName);
    // One integer of copper becomes the coins of the game, one of seconds the units.
    expect(screen.getByText('2049 gold 70 silver 12 copper')).toBeInTheDocument();
    expect(screen.getByText('3 d 14 h 50 m')).toBeInTheDocument();
    // logout_time of an offline character is the instant we show after its state.
    expect(screen.getByText('Offline')).toBeInTheDocument();
    expect(screen.getByText('Nov 30, 2026, 04:41')).toBeInTheDocument();
    // The bot row is the name the answer gives the type.
    expect(screen.getByText('RNDbot')).toBeInTheDocument();
  });

  it('keeps the zeros of a character who never logged in', () => {
    renderOverview(characterPlain.data, undefined);
    // An empty wallet and an empty clock still say zero, they are not left blank.
    expect(screen.getByText('0 copper')).toBeInTheDocument();
    expect(screen.getAllByText('0 m')).toHaveLength(2);
    expect(screen.queryByText('Bot type')).not.toBeInTheDocument();
  });

  it('says so when there is no logout instant to print', () => {
    renderOverview({ ...characterPlain.data, lastSeenAt: null, online: false }, undefined);
    expect(screen.getByText('no logout recorded')).toBeInTheDocument();
  });

  it('groups the PvP counters with the locale', () => {
    renderOverview(characterFull.data, undefined);
    expect(screen.getByRole('heading', { name: 'PvP' })).toBeInTheDocument();
    expect(screen.getByText('35,229')).toBeInTheDocument();
    expect(screen.getByText('4,936')).toBeInTheDocument();
    expect(screen.getByText('304')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('shows the summary of the achievements the card counts', () => {
    renderOverview(characterFull.data, undefined);
    expect(screen.getByRole('heading', { name: 'Achievements' })).toBeInTheDocument();
    expect(screen.getByText('Count')).toBeInTheDocument();
    expect(screen.getByText('31')).toBeInTheDocument();
    expect(screen.getByText('305')).toBeInTheDocument();
  });

  it('shows the dash for a character without a single achievement', () => {
    renderOverview(characterPlain.data, undefined);
    // The row stays, its value is the dash of the list: there is nothing to count.
    expect(screen.getByText('Achievements')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('names the bot type of a bot that is not the random one', () => {
    renderOverview(characterAddclassBot.data, 'AddClass');
    expect(screen.getByText('Bot type')).toBeInTheDocument();
    expect(screen.getByText('AddClass')).toBeInTheDocument();
    // 2000 copper: the two empty coins on the edges drop out of the line.
    expect(screen.getByText('20 silver')).toBeInTheDocument();
  });
});
