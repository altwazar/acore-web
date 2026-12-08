import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import characterFull from '../../../test/fixtures/character-full.json';
import characterGuildLeader from '../../../test/fixtures/character-guild-leader.json';
import { CharacterDetailResponseSchema, type TalentSpec, type TalentSpecBit } from '../dto';
import { activeSpecOf, talentSpecs } from '../model';
import { CharacterTalentsPanel } from './CharacterTalentsPanel';

const labels = {
  builds: 'Talent builds',
  build: 'Build {n}',
  active: 'active',
  spec: 'Specialization',
  tree: 'Tree',
  points: 'Points',
  open: 'The build is open, but no points were spent in it',
};

// The card page hands the panel what model.ts derived from the answer, so the
// fixtures go through the same path here.
function renderCard(fixture: unknown) {
  const detail = CharacterDetailResponseSchema.parse(fixture).data;
  render(
    <CharacterTalentsPanel
      specs={talentSpecs(detail)}
      active={activeSpecOf(detail)}
      labels={labels}
      locale="enUS"
    />,
  );
}

function renderBuilds(specs: TalentSpec[], active: TalentSpecBit | undefined) {
  render(<CharacterTalentsPanel specs={specs} active={active} labels={labels} locale="enUS" />);
}

// The specialization line and its value — the value repeats tree names that are
// also in the table, so only the line itself identifies it.
function specLine() {
  return screen.getByText('Specialization').closest('div')!;
}

describe('CharacterTalentsPanel', () => {
  it('shows the one build of a one-build character without a switcher', () => {
    renderCard(characterFull);
    expect(screen.queryByRole('group', { name: 'Talent builds' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    // 2 Tatasia: 71 points, Protection 53 over Retribution 18.
    expect(screen.getByText('Build 1 · 71 Points')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Protection/ }).textContent).toContain('53');
    expect(screen.getByRole('row', { name: /Retribution/ }).textContent).toContain('18');
    expect(specLine()).toHaveTextContent('Protection');
  });

  it('opens on the active build of a two-build character and marks it', () => {
    renderCard(characterGuildLeader);
    expect(screen.getByRole('group', { name: 'Talent builds' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Build 1/ })).toHaveAttribute('aria-pressed', 'false');
    const standing = screen.getByRole('button', { name: /Build 2/ });
    expect(standing).toHaveAttribute('aria-pressed', 'true');
    expect(standing).toHaveTextContent('active');
    // 2507 Keles stands in build 2: 13 points, Holy 10 over Protection 2 and
    // Retribution 1, so Holy names the specialization.
    expect(screen.getByText('Build 2 · 13 Points')).toBeInTheDocument();
    expect(specLine()).toHaveTextContent('Holy');
  });

  it('switches to the other build and re-reads it', () => {
    renderCard(characterGuildLeader);
    fireEvent.click(screen.getByRole('button', { name: /Build 1/ }));
    expect(screen.getByText('Build 1 · 28 Points')).toBeInTheDocument();
    // Build 1 spent 7/5/16: Retribution dominates there.
    expect(specLine()).toHaveTextContent('Retribution');
    expect(screen.getByRole('row', { name: /Retribution/ }).textContent).toContain('16');
    // The marker stays on the build the character stands in, not on the button.
    expect(screen.getByRole('button', { name: /Build 2/ })).toHaveTextContent('active');
  });

  it('offers the open second build and says it holds no points', () => {
    // The state the fixtures cannot show: the seed unlocked the second build on
    // Keles but spent points in both, so the empty half is written here — the
    // server drops a build without rows, leaving only the flag to tell of it.
    const card = structuredClone(characterGuildLeader) as { data: Record<string, unknown> };
    card.data.talents = {
      specs: [{ spec: 1, points: 28, trees: [{ tab: 1, treeName: 'Holy', points: 7 }] }],
    };
    renderCard(card);
    fireEvent.click(screen.getByRole('button', { name: /Build 2/ }));
    expect(screen.getByText('Build 2 · 0 Points')).toBeInTheDocument();
    expect(screen.getByText(labels.open)).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    // No trees, no specialization to name.
    expect(screen.queryByText('Specialization')).not.toBeInTheDocument();
  });

  it('orders the trees by tab and shows a tree the dictionary lacks as a number', () => {
    renderBuilds(
      [
        {
          spec: 1,
          points: 9,
          trees: [
            { tab: 2, treeName: 'Retribution', points: 5 },
            { tab: 1, points: 4 },
          ],
        },
      ],
      undefined,
    );
    const rows = screen.getAllByRole('row').slice(1);
    expect(within(rows[0]!).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['1', '4']);
    expect(within(rows[1]!).getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      'Retribution',
      '5',
    ]);
  });
});
