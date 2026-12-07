import { z } from 'zod';

// zod mirrors of the acore-api contract components (CharacterCard, ListMeta in
// openapi.yaml). src/shared/api/schema.d.ts is generated from the same contract;
// dto.test.ts pins these schemas to it with expectTypeOf so drift fails typecheck.

export const CharacterCardSchema = z.object({
  id: z.number(),
  name: z.string(),
  level: z.number(),
  gender: z.number(),
  genderName: z.enum(['Male', 'Female']),
  race: z.number(),
  raceName: z.string(),
  faction: z.enum(['Alliance', 'Horde']),
  class: z.number(),
  className: z.string(),
  isBot: z.boolean(),
  // Absent for guildless characters (never null), see the contract.
  guild: z.object({ id: z.number(), name: z.string() }).optional(),
});

export const ListMetaSchema = z.object({
  page: z.number(),
  perPage: z.number(),
  total: z.number(),
  locale: z.string(),
  sort: z.string(),
  order: z.enum(['asc', 'desc']),
});

// The success envelope of GET /api/v1/characters: {"data": [...], "meta": {...}}.
export const CharacterListSchema = z.object({
  data: z.array(CharacterCardSchema),
  meta: ListMetaSchema,
});

export type CharacterCard = z.infer<typeof CharacterCardSchema>;
export type ListMeta = z.infer<typeof ListMetaSchema>;
export type CharacterList = z.infer<typeof CharacterListSchema>;
