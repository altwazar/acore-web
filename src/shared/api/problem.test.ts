import { describe, expect, expectTypeOf, it } from 'vitest';
import problem400 from '../../test/fixtures/problem-400.json';
import type { components } from './schema';
import { ProblemSchema, type Problem } from './problem';

describe('Problem DTO', () => {
  it('stays identical to the generated contract type', () => {
    expectTypeOf<Problem>().toEqualTypeOf<components['schemas']['Problem']>();
  });

  it('accepts the live RFC 9457 body', () => {
    const parsed = ProblemSchema.parse(problem400);
    expect(parsed.status).toBe(400);
    expect(parsed.instance).toBe('/api/v1/characters');
  });

  it('tolerates minimal bodies (only the required trio)', () => {
    const parsed = ProblemSchema.parse({ type: 'about:blank', title: 'Not Found', status: 404 });
    expect(parsed.detail).toBeUndefined();
  });
});
