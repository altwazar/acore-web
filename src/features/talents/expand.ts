import type { SpellData, SpellDataMap } from './dto';

// The rank descriptions of /catalog/talent-trees are tooltip templates:
// "$s1%", "Lasts $d.", "${$m2/-60000} min." — the numbers are not in the text,
// the client substitutes them from the spell's effect columns, which the same
// answer carries as `spellData`. This module does that substitution (the rules
// are openapi's SpellData family plus the measurements in acore-api
// discovery/endpoint/api/v1/talents/05-spelldata.sql). What cannot be resolved
// honestly — caster stats ($AP/$SPH/$RAP/$mw are in no endpoint and in no
// database table), named variables, gender and other client markup — stays in
// the text as the code that arrived: the page invents nothing.
//
// One correction against the openapi prose: the `$mN`/`$MN` family reads the
// effect's `basePoints`, not `miscValue`. The data is unambiguous — Improved
// Lay on Hands `${$m2/-60000} min.` divides the cooldown aura's -120001 + 1 ms
// to "2 min" (its miscValue is 11), Crusader Strike `$m2% weapon damage` reads
// 74 + 1 = "75%" (effect 31, miscValue 0). The miscValue columns travel per the
// contract and are not used here.

// Client's sentinel for "until cancelled" in the $d family.
const UNLIMITED_MS = 2_147_483_647;

export interface SubstitutionFormat {
  // Grouping of the page locale; the values themselves are the database's.
  number: (value: number) => string;
  // Joining the two ends of a varying value ("263 to 325").
  range: (min: string, max: string) => string;
  // $d renders as time with a unit word, the template carries none.
  duration: (seconds: number) => string;
}

// One resolvable code: a plain number, two ends of a spread, or time.
type Readout =
  | { kind: 'number'; value: number }
  | { kind: 'spread'; min: number; max: number }
  | { kind: 'duration'; ms: number };

// `$7001m1` names another spell: leading digits are its id, the rest the code;
// plain codes start with a letter. `$/1000;s1` is the client's scaled read:
// the same code divided by the number after `$/` (ms to seconds, rage stored
// times ten). `${...}` is a formula — tried before the plain tokens so its
// inner `$` never gets substituted on its own.
const TOKEN = String.raw`\$\{[^}]*\}|\$\/\d+;\d*[a-zA-Z][a-zA-Z0-9]*|\$(?:\d+)?[a-zA-Z][a-zA-Z0-9]*`;

/**
 * Replaces every resolvable code of one rank's description; anything else is
 * returned untouched, character for character.
 */
export function expandDescription(
  spellId: number,
  description: string,
  spellData: SpellDataMap,
  fmt: SubstitutionFormat,
): string {
  // Without the raw data of this very spell no code can be read — the template
  // stands as the answer sent it.
  if (spellData[String(spellId)] === undefined) return description;
  return description.replace(new RegExp(TOKEN, 'g'), (token) =>
    // Inside a formula the sign survives; a standalone magnitude prints the
    // absolute value the sentence already qualified.
    renderToken(token, String(spellId), spellData, fmt, !token.startsWith('${')),
  );
}

function renderToken(
  token: string,
  ownSpellId: string,
  spellData: SpellDataMap,
  fmt: SubstitutionFormat,
  allowAbs: boolean,
): string {
  const read = readToken(token, ownSpellId, spellData);
  if (read === undefined) return token;
  if (read.kind === 'duration') {
    // "Until cancelled" and the debuff-side negatives have no honest rendering.
    if (read.ms <= 0 || read.ms >= UNLIMITED_MS) return token;
    return fmt.duration(read.ms / 1000);
  }
  if (read.kind === 'spread') {
    // The client prints the range; the sentence picks the words, the sign is
    // the aura's direction and never reaches the tooltip.
    return fmt.range(fmt.number(Math.abs(read.min)), fmt.number(Math.abs(read.max)));
  }
  const value = allowAbs ? Math.abs(read.value) : read.value;
  return fmt.number(value);
}

// Two decimals are the last digits a tooltip ever shows, in a scaled code
// ("0.33 sec") or in a formula alike.
function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Reads one token against the spell it belongs to. `undefined` — the code is
 * not one of the deterministic families, its spell is not in the map, or the
 * column it needs is absent; the caller keeps the code as text.
 */
function readToken(
  token: string,
  ownSpellId: string,
  spellData: SpellDataMap,
): Readout | { kind: 'raw'; value: number } | undefined {
  if (token.startsWith('${')) {
    const value = evaluateFormula(token.slice(2, -1), ownSpellId, spellData);
    return value === undefined ? undefined : { kind: 'raw', value };
  }
  // `$/K;29841o1` — the read of the inner code (its own $NNNN qualifier
  // survives) divided by K: 1000 for ms-to-seconds, 60000 for minutes, 10 for
  // the rage a dbc stores times ten. A quotient is a tooltip decimal, the
  // same two digits the formulas round to. `$d` behind the `;` has no scaled
  // rendering — nothing in the seed uses one.
  const scaled = /^\$\/(\d+);((?:\d+)?[a-zA-Z][a-zA-Z0-9]*)$/.exec(token);
  if (scaled !== null) {
    const divisor = Number(scaled[1]);
    if (divisor === 0) return undefined;
    const inner = readToken(`$${scaled[2]}`, ownSpellId, spellData);
    if (inner === undefined || inner.kind === 'duration') return undefined;
    if (inner.kind === 'spread') {
      return { kind: 'spread', min: round(inner.min / divisor), max: round(inner.max / divisor) };
    }
    return { kind: 'number', value: round(inner.value / divisor) };
  }
  const match = /^\$(?:(\d+))?([a-zA-Z][a-zA-Z0-9]*)$/.exec(token);
  if (match === null) return undefined;
  const spell = spellData[match[1] ?? ownSpellId];
  if (spell === undefined) return undefined;
  return readCode(match[2] ?? '', spell);
}

function readCode(code: string, spell: SpellData): Readout | undefined {
  // sN/oN: the magnitude of effect slot N ($oN is the same read of the
  // periodic slot; the client writes the cooldown sentences with a capital
  // S1, same read). mN/MN the same slot per the note at the top of the file;
  // M is its upper end, which for dieSides = 1 is the value itself.
  const slot = /^([smo]|S)(\d)$/.exec(code);
  if (slot !== null) {
    const effect = spell.effects[Number(slot[2]) - 1];
    if (effect === undefined) return undefined;
    const min = effect.basePoints + 1;
    const max = effect.basePoints + Math.max(effect.dieSides, 1);
    if (slot[1] === 'm') return { kind: 'number', value: min };
    return effect.dieSides > 1 && min !== max
      ? { kind: 'spread', min, max }
      : { kind: 'number', value: min };
  }
  const slotUpper = /^M(\d)$/.exec(code);
  if (slotUpper !== null) {
    const effect = spell.effects[Number(slotUpper[1]) - 1];
    if (effect === undefined) return undefined;
    return { kind: 'number', value: effect.basePoints + Math.max(effect.dieSides, 1) };
  }
  // $h/$hN/$bN — the proc chance, +1 like basePoints, 101 is the client's
  // stored "always", which prints as 100.
  if (/^h\d?$/.test(code) || /^b\d$/.test(code)) {
    return { kind: 'number', value: Math.min(spell.procChance + 1, 100) };
  }
  if (code === 'd' || code === 'D') return { kind: 'duration', ms: spell.durationMs };
  // $n charges, raw.
  if (code === 'n') return { kind: 'number', value: spell.procCharges };
  const radius = /^a(\d)$/.exec(code);
  if (radius !== null) {
    const effect = spell.effects[Number(radius[1]) - 1];
    if (effect?.radiusYards === undefined) return undefined;
    return effect.radiusMaxYards !== undefined && effect.radiusMaxYards !== effect.radiusYards
      ? { kind: 'spread', min: effect.radiusYards, max: effect.radiusMaxYards }
      : { kind: 'number', value: effect.radiusYards };
  }
  // $tN period in milliseconds; the template already carries the unit word.
  const period = /^t(\d)$/.exec(code);
  if (period !== null) {
    const ms = spell.effects[Number(period[1]) - 1]?.periodeMs ?? 0;
    if (ms <= 0) return undefined;
    return { kind: 'number', value: ms / 1000 };
  }
  // $xN chain targets, raw.
  const chain = /^x(\d)$/.exec(code);
  if (chain !== null) return { kind: 'number', value: spell.effects[Number(chain[1]) - 1]?.chainTarget ?? 0 };
  // $u, $lsec, $lpoint, $i, $G: client markup this server's data cannot read.
  return undefined;
}

// --- `${...}` arithmetic ---------------------------------------------------
//
// Formulas are arithmetic over the same codes and plain numbers ("${$m1*0.6}",
// "${0-$m1/1000}", "${$h/2}"). Every leaf must resolve — one caster stat or
// named variable inside and the whole formula stays code, since half a
// substituted expression would be a lie. Inside a formula the sign survives
// ("${$m2/-60000} min." needs its minus), and $d is read in seconds.

function evaluateFormula(
  inner: string,
  ownSpellId: string,
  spellData: SpellDataMap,
): number | undefined {
  const parts = tokenize(inner);
  if (parts === undefined) return undefined;
  let position = 0;

  const peek = () => parts[position];
  const parseExpression = (): number | undefined => {
    let value = parseTerm();
    while (value !== undefined && (peek() === '+' || peek() === '-')) {
      const operator = parts[position++] as '+' | '-';
      const right = parseTerm();
      if (right === undefined) return undefined;
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  };
  const parseTerm = (): number | undefined => {
    let value = parseFactor();
    while (value !== undefined && (peek() === '*' || peek() === '/')) {
      const operator = parts[position++] as '*' | '/';
      const right = parseFactor();
      if (right === undefined) return undefined;
      if (operator === '/') {
        if (right === 0) return undefined;
        value /= right;
      } else {
        value *= right;
      }
    }
    return value;
  };
  const parseFactor = (): number | undefined => {
    const part = peek();
    if (part === undefined) return undefined;
    if (part === '-') {
      position += 1;
      const value = parseFactor();
      return value === undefined ? undefined : -value;
    }
    if (part === '(') {
      position += 1;
      const value = parseExpression();
      if (value === undefined || peek() !== ')') return undefined;
      position += 1;
      return value;
    }
    position += 1;
    const numeric = Number(part);
    if (Number.isFinite(numeric)) return numeric;
    return formulaLeaf(part, ownSpellId, spellData);
  };

  const result = parseExpression();
  if (result === undefined || position !== parts.length || !Number.isFinite(result)) return undefined;
  return round(result);
}

function tokenize(inner: string): string[] | undefined {
  const parts: string[] = [];
  const pattern = /\s+|\d+(?:\.\d+)?|\$(?:\d+)?[a-zA-Z][a-zA-Z0-9]*|[+\-*/()]/g;
  let consumed = 0;
  for (const match of inner.matchAll(pattern)) {
    if (match.index !== consumed) return undefined; // any char outside the grammar
    consumed = (match.index ?? 0) + match[0].length;
    if (!/^\s/.test(match[0])) parts.push(match[0]);
  }
  return consumed === inner.length && parts.length > 0 ? parts : undefined;
}

function formulaLeaf(part: string, ownSpellId: string, spellData: SpellDataMap): number | undefined {
  if (!part.startsWith('$')) return undefined;
  const read = readToken(part, ownSpellId, spellData);
  if (read === undefined) return undefined;
  // A spread has no single value in a formula; its lower end is what the
  // client substitutes (the damage formulas pair mN with MN explicitly).
  if (read.kind === 'spread') return read.min;
  if (read.kind === 'duration') return read.ms / 1000;
  return read.value;
}
