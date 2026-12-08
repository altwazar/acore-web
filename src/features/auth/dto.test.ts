import { describe, expect, expectTypeOf, it } from 'vitest';
import type { components, paths } from '../../shared/api/schema';
import authMe from '../../test/fixtures/auth-me.json';
import authToken from '../../test/fixtures/auth-token.json';
import {
  AccountCardSchema,
  TokenCardSchema,
  TokenResponseSchema,
  type AccountCard,
  type TokenCard,
  type TokenResponse,
} from './dto';

describe('auth DTO types', () => {
  it('stay identical to the generated contract types', () => {
    // Fails typecheck (tsc -b) when openapi.yaml drifts from these zod schemas.
    expectTypeOf<AccountCard>().toEqualTypeOf<components['schemas']['AccountCard']>();
    expectTypeOf<TokenCard>().toEqualTypeOf<components['schemas']['TokenCard']>();
    expectTypeOf<TokenResponse>().toEqualTypeOf<
      paths['/api/v1/auth/token']['post']['responses'][200]['content']['application/json']
    >();
  });
});

describe('auth DTO schemas', () => {
  it('accept the live login answer', () => {
    const parsed = TokenResponseSchema.parse(authToken);
    expect(parsed.data.tokenType).toBe('Bearer');
    expect(parsed.data.account.username).toBe('TESTUSER');
    // The default TTL of the token, one hour, is visible in the fixture.
    expect(Date.parse(parsed.data.expiresAt) - Date.parse(parsed.data.issuedAt)).toBe(3_600_000);
  });

  it('leave the profile columns out of the login account (the contract says so)', () => {
    const account = TokenResponseSchema.parse(authToken).data.account;
    expect(Object.keys(account)).not.toContain('joinDate');
    expect(Object.keys(account)).not.toContain('lastLoginDate');
  });

  it('accept the live /auth/me account, which re-reads those columns', () => {
    const account = AccountCardSchema.parse((authMe as { data: unknown }).data);
    expect(account.joinDate).toBe('2026-01-05T12:00:00Z');
    expect(account.timePlayedSeconds).toBe(3600);
  });

  it('require every field of a card and the Bearer literal', () => {
    const card = TokenResponseSchema.parse(authToken).data;
    const withoutType: Record<string, unknown> = { ...card };
    delete withoutType.tokenType;
    expect(TokenCardSchema.safeParse(withoutType).success).toBe(false);
    expect(TokenCardSchema.safeParse({ ...card, tokenType: 'Basic' }).success).toBe(false);
  });

  it('keep an account without dictionary labels', () => {
    const parsed = AccountCardSchema.parse({
      id: 1,
      username: 'X',
      gmlevel: 9,
      isBot: false,
      locale: 'enUS',
      expansion: 7,
    });
    expect(parsed.gmlevelName).toBeUndefined();
    expect(parsed.expansionName).toBeUndefined();
  });
});
