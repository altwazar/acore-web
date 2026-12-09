import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import characterTalentsKeles from '../../../test/fixtures/character-talents-keles.json';
import characterTalentsTatasia from '../../../test/fixtures/character-talents-tatasia.json';
import talentTreesPaladin from '../../../test/fixtures/talent-trees-paladin.json';
import { messagesByLocale } from '../../../shared/i18n';
import { CharacterTalentsSchema, TalentTreeCatalogResponseSchema } from '../dto';
import { buildsToOffer } from '../model';
import { TalentTreePanel } from './TalentTreePanel';

// Fixtures of the seeded database: Keles stands in build 2 (13 points: Holy 10,
// Protection 2, Retribution 1), build 1 holds 28 (Retribution 16). The paladin
// reference draws the three trees behind every number.
const keles = CharacterTalentsSchema.parse(characterTalentsKeles.data);
const tatasia = CharacterTalentsSchema.parse(characterTalentsTatasia.data);
const trees = TalentTreeCatalogResponseSchema.parse(talentTreesPaladin).data;
const labels = messagesByLocale.enUS.character.talentTree;
const units = messagesByLocale.enUS.common.units;

function renderPanel(
  builds = buildsToOffer(keles),
  active = keles.activeSpec,
  treesProp = trees,
) {
  render(
    <TalentTreePanel
      builds={builds}
      active={active}
      trees={treesProp}
      labels={labels}
      units={units}
      locale="enUS"
    />,
  );
}

describe('TalentTreePanel', () => {
  it('opens the build the character stands in and marks it active', () => {
    renderPanel();
    expect(screen.getByRole('button', { name: /Build 2/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('active')).toBeInTheDocument();
    expect(screen.getByText('Build 2 · 13 Points')).toBeInTheDocument();
    // The specialization of that build: Holy holds the most points.
    expect(screen.getByText('Specialization')).toBeInTheDocument();
    expect(screen.getByText('Holy', { selector: 'dd' })).toBeInTheDocument();
  });

  it('draws all three trees of the class with their points', () => {
    renderPanel();
    for (const [name, points] of [
      ['Holy', 10],
      ['Protection', 2],
      ['Retribution', 1],
    ] as const) {
      expect(screen.getByRole('heading', { name: new RegExp(name) })).toHaveTextContent(`(${points} Points)`);
    }
    // Three backdrops, each the art file of the tree. jsdom does not parse
    // background shorthand reliably, so the raw style attribute is the witness.
    for (const tab of [0, 1, 2]) {
      expect(document.querySelector(`div[data-tree="${tab}"]`)).toHaveAttribute(
        'style',
        expect.stringContaining(`/images/wow/talents/backgrounds/paladin_${tab + 1}.jpg`),
      );
    }
    // 26 reference nodes per tree, all of them on the grid.
    expect(document.querySelectorAll('button[data-talent]')).toHaveLength(78);
  });

  it('switches the build and repaints the learned ranks', () => {
    renderPanel();
    // Benediction: one rank in build 2, five in build 1.
    expect(
      screen.getByRole('button', { name: 'Benediction — Rank 1 of 5' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Build 1/ }));
    expect(screen.getByText('Build 1 · 28 Points')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Benediction — Rank 5 of 5' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Retribution/ })).toHaveTextContent('(16 Points)');
  });

  it('shows the rank and the learned rank of every node on its badge and name', () => {
    renderPanel();
    const focus = screen.getByRole('button', { name: 'Spiritual Focus — Rank 5 of 5' });
    expect(focus).toHaveTextContent('5/5');
    // A node this build touched only partly keeps its x/y — and an untouched
    // node is still on the grid, with no badge at all.
    expect(
      screen.getByRole('button', { name: 'Benediction — Rank 1 of 5' }),
    ).toHaveTextContent('1/5');
    expect(
      screen.getByRole('button', { name: 'Divine Intellect — not learned' }),
    ).not.toHaveTextContent('/');
  });

  it('reveals the rank description on hover and on keyboard focus', () => {
    renderPanel();
    const focus = screen.getByRole('button', { name: 'Spiritual Focus — Rank 5 of 5' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    fireEvent.mouseEnter(focus);
    const tip = screen.getByRole('tooltip');
    // The description is a template; its $s1 code is substituted from the
    // tree's spellData (20208 effect 1 stores 69, the tooltip says 70%).
    expect(tip).toHaveTextContent('Spiritual Focus');
    expect(tip).toHaveTextContent('Rank 5 of 5');
    expect(tip).toHaveTextContent('Reduces the pushback suffered from damaging attacks');
    expect(tip).toHaveTextContent('by 70%.');
    expect(tip.textContent).not.toContain('$s1');
    fireEvent.mouseLeave(focus);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    // An unlearned node shows rank 1 — the rank the next point would take.
    const unlearned = screen.getByRole('button', { name: 'Divine Intellect — not learned' });
    fireEvent.focus(unlearned);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Increases your total Intellect by 2%.');
    fireEvent.blur(unlearned);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('draws prerequisite lines and skips the dangling reference', () => {
    renderPanel();
    // Protection has no missing target: its lines equal its prerequisites.
    const canvas = document.querySelector('div[data-tree="1"]')!;
    const lines = canvas.querySelectorAll('svg line');
    expect(lines.length).toBeGreaterThan(0);
    // Sanctified Retribution (1756) wants talent 1409, which the reference
    // does not carry: the node sits on its cell and one line is simply absent.
    const retribution = document.querySelector('div[data-tree="2"]')!;
    expect(retribution.querySelector('button[data-talent="1756"]')).toBeInTheDocument();
    expect(retribution.querySelectorAll('svg line').length).toBe(
      trees[2]!.talents.reduce((sum, n) => sum + (n.requires?.length ?? 0), 0) - 1,
    );
  });

  it('leaves a dashed frame when an icon file is not on disk', () => {
    renderPanel();
    const img = document.querySelector('button[data-talent="1432"] img')!;
    expect(img).toHaveAttribute('src', '/images/wow/icons/medium/spell_arcane_blink.jpg');
    fireEvent.error(img);
    expect(document.querySelector('button[data-talent="1432"] [data-talent-icon="missing"]')).toBeInTheDocument();
    // The button keeps every word the reference sent.
    expect(
      screen.getByRole('button', { name: 'Spiritual Focus — Rank 5 of 5' }),
    ).toBeInTheDocument();
  });

  it('states learned rows the reference does not describe as numbers', () => {
    const builds = buildsToOffer(keles);
    const withGhost = structuredClone(builds);
    withGhost[0]!.trees[0]!.talents.push({ talentId: 999999, spellId: 1, rank: 2, maxRank: 3 });
    renderPanel(withGhost, 2 as const);
    fireEvent.click(screen.getByRole('button', { name: /Build 1/ }));
    expect(screen.getByText(/Talents the reference does not describe/)).toHaveTextContent('999999');
    expect(screen.getByText(/Talents the reference does not describe/)).toHaveTextContent('Rank 2 of 3');
  });

  it('says an unlocked empty build is empty instead of hiding it', () => {
    const oneBuildWithSecond = { ...tatasia, hasSecondBuild: true };
    renderPanel(buildsToOffer(oneBuildWithSecond), undefined);
    fireEvent.click(screen.getByRole('button', { name: /Build 2/ }));
    expect(screen.getByText('The build is open, but no points were spent in it')).toBeInTheDocument();
    // The trees are still drawn, every node unlearned.
    expect(document.querySelectorAll('button[data-talent]')).toHaveLength(78);
    expect(document.querySelectorAll('button[data-talent] [class*="bg-black"]')).toHaveLength(0);
  });
});
