import { describe, expect, it } from 'vitest';
import talentTreesPaladin from '../../test/fixtures/talent-trees-paladin.json';
import { TalentTreeCatalogResponseSchema, type SpellEffect, type SpellDataMap } from './dto';
import { expandDescription, type SubstitutionFormat } from './expand';

// The paladin reference: rank descriptions plus the raw effect columns of the
// same spells (dto spellData). Expected texts below quote the live fixture and
// the numbers aowow stores for the seeded spells.
const trees = TalentTreeCatalogResponseSchema.parse(talentTreesPaladin).data;
const holy = trees.find((t) => t.name === 'Holy')!;
const protection = trees.find((t) => t.name === 'Protection')!;
const retribution = trees.find((t) => t.name === 'Retribution')!;

// Bare renderers: the locale-independent shape of the substitution is what is
// under test; model.test.ts covers the locale-bound ones.
const fmt: SubstitutionFormat = {
  number: (v) => String(v),
  range: (min, max) => `${min} to ${max}`,
  duration: (s) => `${s} s`,
};

function rankDescription(tree: (typeof trees)[number], name: string, rank: number) {
  const node = tree.talents.find((n) => n.name === name)!;
  const r = node.ranks.find((x) => x.rank === rank)!;
  return expandDescription(r.spellId, r.description ?? '', tree.spellData, fmt);
}

/** A one-spell map for the cases the seed does not exercise. */
function oneSpell(
  spellId: number,
  spell: {
    durationMs?: number;
    procChance?: number;
    procCharges?: number;
    effects: Partial<SpellEffect>[];
  },
): SpellDataMap {
  const blank: SpellEffect = {
    effectId: 0,
    auraId: 0,
    basePoints: 0,
    dieSides: 1,
    periodeMs: 0,
    miscValue: 0,
    miscValueB: 0,
    triggerSpellId: 0,
    chainTarget: 0,
  };
  return {
    [String(spellId)]: {
      durationMs: spell.durationMs ?? 0,
      procChance: spell.procChance ?? 0,
      procCharges: spell.procCharges ?? 0,
      effects: spell.effects.map((e) => ({ ...blank, ...e })),
    },
  };
}

describe('expandDescription', () => {
  it('substitutes the effect magnitudes of $sN, adding the client offset', () => {
    // Illumination rank 1: effect 2 stores 29, the tooltip says 30% of the
    // mana cost, and $h reads procChance 20 + 1.
    expect(rankDescription(holy, 'Illumination', 1)).toBe(
      'After getting a critical effect from your Flash of Light, Holy Light, or Holy Shock heal spell ' +
        'you have a 21% chance to gain mana equal to 30% of the base cost of the spell.',
    );
  });

  it('prints the sign the sentence already told as the absolute value', () => {
    // Divine Illumination rank 1 stores -51 in a "reduces ... by" sentence:
    // the tooltip says 50%, never -50%. $d is the raw duration.
    expect(rankDescription(holy, 'Divine Illumination', 1)).toBe(
      'Reduces the mana cost of all spells by 50% for 15 s.',
    );
  });

  it('reads another spell named by $NNNN in one hop', () => {
    // Improved Lay on Hands rank 1: spell 20233 carries the -11% aura and the
    // 15 s duration; the -120001 ms cooldown of its own effect 2 divides to 2.
    expect(rankDescription(holy, 'Improved Lay on Hands', 1)).toBe(
      'Grants the target of your Lay on Hands spell 10% reduced physical damage taken for 15 s.  ' +
        'In addition, the cooldown for your Lay on Hands spell is reduced by 2 min.',
    );
    // Blessing of Sanctuary: the mana gain lives in spell 57319, the empty
    // effect slot still carries the +10% stamina of $s2.
    expect(rankDescription(protection, 'Blessing of Sanctuary', 1)).toContain(
      'reducing damage taken from all sources by 3% for 600 s and increasing strength and stamina by 10%.  ' +
        'In addition, when the target blocks, parries, or dodges a melee attack the target will gain 2% of maximum displayed mana.',
    );
    expect(rankDescription(protection, 'Reckoning', 1)).toBe(
      'Gives you a 3% chance after being hit by any damaging attack that the next 4 weapon swings within 8 s will generate an additional attack.',
    );
  });

  it('keeps ${...} formulas whole or drops them whole', () => {
    // Hammer of the Righteous style: every leaf resolves, the formula computes.
    const map = oneSpell(100, {
      durationMs: 0,
      procChance: 0,
      procCharges: 0,
      effects: [{ effectId: 6, basePoints: 0, chainTarget: 3 }],
    });
    expect(expandDescription(100, 'hits ${$x1-1} additional targets', map, fmt)).toBe(
      'hits 2 additional targets',
    );
    // One caster stat inside and the whole formula stays code: the page has
    // no attack power and invents none (openapi SpellData, acore-api README).
    expect(rankDescription(protection, "Avenger's Shield", 1)).toBe(
      'Hurls a holy shield at the enemy, dealing ${$m1+0.07*$SPH+0.07*$AP} to ${$M1+0.07*$SPH+0.07*$AP} ' +
        'Holy damage, Dazing them and then jumping to additional nearby enemies.  Affects 3 total targets.  Lasts 10 s.',
    );
    // The Seal of Command pair: $mw is the weapon damage of the caster.
    const seal = rankDescription(retribution, 'Seal of Command', 1);
    expect(seal).toContain('${0.36*$mw} to ${0.36*$MW} additional Holy damage');
    expect(seal).toContain('${0.19*$mw+0.08*$AP+0.13*$SPH} to ${0.19*$MW+0.08*$AP+0.13*$SPH} Holy damage');
    expect(seal).toContain('Lasts 1800 s.');
  });

  it('rounds formulas to the tooltip digits and keeps their signs', () => {
    const map = oneSpell(100, {
      durationMs: 13000,
      procChance: 0,
      procCharges: 0,
      effects: [{ basePoints: 199 }, { basePoints: 100000 }],
    });
    expect(expandDescription(100, '${$m1/3} and ${$m2/-60000}', map, fmt)).toBe('66.67 and -1.67');
    // $d inside a formula counts in seconds, like ${$d-1} in Mana Tide Totem.
    expect(expandDescription(100, '${$d-1}', map, fmt)).toBe('12');
  });

  it('prints the range a varying value rolls between', () => {
    // dieSides > 1: Desperate Prayer stores 262 with 63 sides, the client
    // shows 263 to 325.
    const map = oneSpell(100, {
      durationMs: 0,
      procChance: 0,
      procCharges: 0,
      effects: [{ basePoints: 262, dieSides: 63 }],
    });
    expect(expandDescription(100, 'heals the caster for $s1.', map, fmt)).toBe('heals the caster for 263 to 325.');
    // $a1 with a differing max is the same read over the radius columns.
    const spread = oneSpell(100, {
      durationMs: 0,
      procChance: 0,
      procCharges: 0,
      effects: [{ effectId: 5, basePoints: 0, radiusYards: 10, radiusMaxYards: 15 }],
    });
    expect(expandDescription(100, 'enemies within $a1 yards', spread, fmt)).toBe(
      'enemies within 10 to 15 yards',
    );
  });

  it('leaves durations the client only half-stored as codes', () => {
    const cases: Array<[number, string]> = [
      [0, 'instant'],
      [2_147_483_647, 'until cancelled'],
      [-1, 'debuff side'],
    ];
    for (const [ms, label] of cases) {
      const map = oneSpell(100, { durationMs: ms, procChance: 0, procCharges: 0, effects: [{}] });
      expect(expandDescription(100, 'Lasts $d.', map, fmt), label).toBe('Lasts $d.');
    }
  });

  it('reads $tN, $n and $xN raw and caps the proc chance at 100', () => {
    const map = oneSpell(100, {
      durationMs: 0,
      procChance: 101,
      procCharges: 2,
      effects: [{ effectId: 6, periodeMs: 3000, chainTarget: 5 }],
    });
    expect(expandDescription(100, 'every $t1 sec, $x1 targets, $n charges, $h% proc', map, fmt)).toBe(
      'every 3 sec, 5 targets, 2 charges, 100% proc',
    );
  });

  it('scales the $/K; markup of the cooldown and rage sentences', () => {
    // Improved Judgements: the cooldown aura stores milliseconds with the
    // sign flipped, and the client divides them back out.
    expect(rankDescription(retribution, 'Improved Judgements', 1)).toBe(
      'Decreases the cooldown of your Judgement spells by 1 sec.',
    );
    expect(rankDescription(retribution, 'Improved Judgements', 2)).toBe(
      'Decreases the cooldown of your Judgement spells by 2 sec.',
    );
    // The capital S1, the minutes form, the rage a dbc stores times ten, a
    // third of a second, and the scaled read of another spell all divide the
    // same two decimals a formula keeps.
    const scaled = {
      ...oneSpell(100, {
        effects: [{ basePoints: -501 }, { basePoints: -120001 }, { basePoints: 49 }, { basePoints: -334 }],
      }),
      ...oneSpell(29841, { effects: [{ effectId: 1, basePoints: 19 }] }),
    };
    expect(expandDescription(100, '$/1000;S1, $/60000;S2, $/10;s3, $/1000;S4, $/10;29841o1', scaled, fmt)).toBe(
      '0.5, 2, 5, 0.33, 2',
    );
    // No scaled rendering of a duration exists in the seed: it stays code.
    expect(expandDescription(100, 'Lasts $/1000;d.', oneSpell(100, { durationMs: 13000, effects: [{}] }), fmt)).toBe(
      'Lasts $/1000;d.',
    );
  });

  it('keeps every code the data cannot answer, character for character', () => {
    const map = oneSpell(100, { durationMs: 0, procChance: 0, procCharges: 0, effects: [{}] });
    const text =
      '$<mult> $?s55675[6][5] $G friend;friends; $/1000;31834s1 $lsec $u $53659m9 $m4 $s9 stay.';
    expect(expandDescription(100, text, map, fmt)).toBe(text);
  });

  it('returns the template untouched when the spell itself is not in the map', () => {
    expect(expandDescription(999, 'by $s1% for $d.', protection.spellData, fmt)).toBe('by $s1% for $d.');
  });
});
