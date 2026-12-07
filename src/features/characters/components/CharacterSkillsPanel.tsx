import type { CharacterSkill } from '../dto';
import { groupSkills } from '../model';
import { Code, Panel, TableHead } from './StatList';

interface CharacterSkillsPanelProps {
  skills: CharacterSkill[];
  labels: { name: string; value: string; max: string; uncategorized: string };
}

// The rows arrive in the order of the skill ids; the panel lays them out by the
// category the answer names with each row (model.groupSkills). A row whose skill
// or category has no name in the dictionary shows the number it does have.
export function CharacterSkillsPanel({ skills, labels }: CharacterSkillsPanelProps) {
  return (
    <div className="space-y-3">
      {groupSkills(skills).map((group) => (
        <Panel key={group.categoryName ?? 'uncategorized'} title={group.categoryName ?? labels.uncategorized}>
          <table className="w-full border-collapse text-sm">
            <TableHead
              columns={[{ label: labels.name }, { label: labels.value, numeric: true }, { label: labels.max, numeric: true }]}
            />
            <tbody>
              {group.skills.map((skill) => (
                <tr key={skill.skill} className="border-b border-slate-800/60">
                  <td className="py-1.5 pr-3">{skill.skillName ?? <Code value={skill.skill} />}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">{skill.value}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">{skill.max}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      ))}
    </div>
  );
}
