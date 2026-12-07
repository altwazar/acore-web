import { z } from 'zod';

// zod mirrors of the catalog components of the contract; pinned against
// src/shared/api/schema.d.ts in dto.test.ts. Catalog lists are always complete
// (no pagination), meta only echoes the requested locale.

export const CatalogEntrySchema = z.object({
  code: z.number(),
  name: z.string(),
});

export const CatalogRaceSchema = z.object({
  code: z.number(),
  name: z.string(),
  faction: z.enum(['Alliance', 'Horde']),
});

// A guild directory entry: id feeds ?guildId=, name feeds the substring filter
// ?guildName=. Guild names are data, not dictionary keys, so they are rendered
// as sent (unlike the race/class/gender names above).
export const CatalogGuildSchema = z.object({
  id: z.number(),
  name: z.string(),
});

export const CatalogMetaSchema = z.object({
  total: z.number(),
  locale: z.string(),
});

export const GuildListSchema = z.object({
  data: z.array(CatalogGuildSchema),
  meta: CatalogMetaSchema,
});

export const RaceListSchema = z.object({
  data: z.array(CatalogRaceSchema),
  meta: CatalogMetaSchema,
});

export const SimpleListSchema = z.object({
  data: z.array(CatalogEntrySchema),
  meta: CatalogMetaSchema,
});

export type CatalogEntry = z.infer<typeof CatalogEntrySchema>;
export type CatalogGuild = z.infer<typeof CatalogGuildSchema>;
export type CatalogRace = z.infer<typeof CatalogRaceSchema>;
export type GuildList = z.infer<typeof GuildListSchema>;
export type RaceList = z.infer<typeof RaceListSchema>;
export type SimpleList = z.infer<typeof SimpleListSchema>;
