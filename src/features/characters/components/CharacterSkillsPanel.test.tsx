import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import characterFull from '../../../test/fixtures/character-full.json';
import { CharacterSkillSchema } from '../dto';
import { CharacterSkillsPanel } from './CharacterSkillsPanel';

const labels = { name: 'Skill', value: 'Value', max: 'Max', uncategorized: 'Other' };

function renderSkills(skills: unknown[]) {
  render(
    <CharacterSkillsPanel skills={skills.map((skill) => CharacterSkillSchema.parse(skill))} labels={labels} />,
  );
}

// One table per category of the answer; the assertions pick one of them by heading.
function panel(title: string) {
  return within(screen.getByRole('heading', { name: title }).closest('section')!);
}

describe('CharacterSkillsPanel', () => {
  it('groups the rows of the answer under the categories it names', () => {
    renderSkills(characterFull.data.skills);
    // Tatasia is a Paladin: the categories of her 38 rows, in the order of the contract.
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      'Weapons',
      'Class',
      'Armor',
      'Secondary',
      'Languages',
      'Professions',
      'Generic',
    ]);
    expect(panel('Weapons').getByText('Swords')).toBeInTheDocument();
    expect(panel('Weapons').getByRole('columnheader', { name: 'Value' })).toBeInTheDocument();
  });

  it('keeps the value and the cap of every skill', () => {
    renderSkills([
      { skill: 43, skillName: 'Swords', category: 1, categoryName: 'Weapons', value: 300, max: 400 },
    ]);
    const row = screen.getByRole('row', { name: /Swords/ });
    expect(row.querySelectorAll('td')).toHaveLength(3);
    expect(row.textContent).toContain('300');
    expect(row.textContent).toContain('400');
  });

  it('puts the rows whose category has no name under one last heading', () => {
    renderSkills([
      { skill: 415, skillName: 'Defensive Stance', value: 1, max: 1 },
      { skill: 7, skillName: 'Orcish', categoryName: 'Languages', value: 1, max: 1 },
      { skill: 417, skillName: 'Defensive Stance 2', value: 1, max: 1 },
    ]);
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(['Languages', 'Other']);
    const other = panel('Other');
    expect(other.getByText('Defensive Stance')).toBeInTheDocument();
    expect(other.getByText('Defensive Stance 2')).toBeInTheDocument();
  });

  it('shows the id of a skill whose name the dictionary does not know', () => {
    renderSkills([{ skill: 9999, category: 6, categoryName: 'Weapons', value: 1, max: 5 }]);
    expect(screen.getByRole('row', { name: /9999/ })).toBeInTheDocument();
  });
});
