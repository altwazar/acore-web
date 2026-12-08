import { z } from 'zod';

// zod mirrors of the auth components of the acore-api contract (LoginRequest,
// TokenCard, AccountCard in openapi.yaml); auth/dto.test.ts pins them to
// src/shared/api/schema.d.ts with expectTypeOf so drift fails typecheck.

// The account row of acore_auth as the API shows it. The dictionary labels
// (gmlevelName, expansionName) are absent for codes the dictionary does not
// know, and the three profile columns are absent rather than null — the login
// answer never has them, /auth/me omits the empty ones.
export const AccountCardSchema = z.object({
  id: z.number(),
  username: z.string(),
  gmlevel: z.number(),
  gmlevelName: z
    .enum(['Player', 'Moderator', 'GameMaster', 'Administrator', 'Console'])
    .optional(),
  isBot: z.boolean(),
  locale: z.string(),
  expansion: z.number(),
  expansionName: z.enum(['Vanilla', 'BurningCrusade', 'WrathOfTheLichKing']).optional(),
  joinDate: z.string().optional(),
  lastLoginDate: z.string().optional(),
  timePlayedSeconds: z.number().optional(),
});

// The answer of POST /api/v1/auth/token. `expiresAt` is the only end of the
// token's life: the server issues no refresh and knows no revocation.
export const TokenCardSchema = z.object({
  token: z.string(),
  // The contract fixes the scheme to Bearer.
  tokenType: z.literal('Bearer'),
  issuedAt: z.string(),
  expiresAt: z.string(),
  account: AccountCardSchema,
});

// The success envelope {"data": ...} — an object without meta.
export const TokenResponseSchema = z.object({ data: TokenCardSchema });

export type AccountCard = z.infer<typeof AccountCardSchema>;
export type TokenCard = z.infer<typeof TokenCardSchema>;
export type TokenResponse = z.infer<typeof TokenResponseSchema>;
