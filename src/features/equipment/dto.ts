import { z } from 'zod';

// zod mirrors of the equipment components of the contract (EquipmentPayload and
// friends in openapi.yaml). src/shared/api/schema.d.ts is generated from the same
// contract; dto.test.ts pins these schemas to it with expectTypeOf so drift fails
// typecheck.

// A reference object "id + text": the enchant put on the instance, the random
// suffix, the set of the template or the socket bonus. The text is enUS-only on
// this server (the contract's Known data gaps), and an id the dictionaries do not
// know arrives without a name — the number is the only honest thing to show.
export const EquipmentRefSchema = z.object({
  id: z.number(),
  name: z.string().optional(),
});

// One damage group of a weapon. min/max are numbers rather than integers: the
// contract reads item_template.dmg_min, which is a float.
export const EquipmentDamageSchema = z.object({
  min: z.number(),
  max: z.number(),
  type: z.number(),
  // SPELL_SCHOOL_* dictionary key; an unknown code comes without a name.
  typeName: z.string().optional(),
});

// One filled (stat_type_i, stat_value_i) pair of the template; a value may be
// negative (the contract says so), and an unknown ITEM_MOD_* has no name.
export const EquipmentStatSchema = z.object({
  type: z.number(),
  name: z.string().optional(),
  value: z.number(),
});

// A socket of the item. color is the socketColor_i mask (1 Meta, 2 Red, 4 Yellow,
// 8 Blue, 14 Prismatic); what is inserted in it is outside the answer (the
// contract's Known data gaps), so the panel says nothing about gems.
export const EquipmentSocketSchema = z.object({
  color: z.number(),
  colorName: z.string().optional(),
});

// One worn item. Fields the item does not have are absent from the answer rather
// than null: durability only for wearable items, delay/damages only for weapons,
// containerSlots only for bags, sockets/socketBonus/enchant/randomProperty/set for
// the items that carry them.
export const EquipmentItemSchema = z.object({
  // character_inventory.slot, the equipment area 0..19.
  slot: z.number(),
  // EQUIPMENT_SLOT_* key (Head, Neck, ..., Bag1); absent for an unknown code.
  slotName: z.string().optional(),
  // item_instance.guid — this character's copy of the item, the stable id of a row.
  itemGuid: z.number(),
  // item_template.entry — the shared template.
  itemEntry: z.number(),
  // Localized by ?locale=, unlike every other text of the answer.
  name: z.string(),
  // Icon file name, lowercase without extension; the frontend builds the path
  // (model.iconUrl), the API documents it as /images/wow/icons/{size}/<icon>.jpg.
  icon: z.string().optional(),
  quality: z.number(),
  qualityName: z.string().optional(),
  invType: z.number(),
  invTypeName: z.string().optional(),
  itemClass: z.number(),
  itemClassName: z.string().optional(),
  // Meaningful only together with itemClass.
  itemSubclass: z.number(),
  itemSubclassName: z.string().optional(),
  itemLevel: z.number(),
  // RequiredLevel; 0 means no level requirement.
  requiredLevel: z.number(),
  durabilityCurrent: z.number().optional(),
  durabilityMax: z.number().optional(),
  // 0 for items without armor.
  armor: z.number(),
  // Only shields hold a non-zero block on this server.
  block: z.number(),
  // Only bags (ContainerSlots > 0).
  containerSlots: z.number().optional(),
  // Weapon speed in milliseconds; arrives together with damages.
  delay: z.number().optional(),
  damages: z.array(EquipmentDamageSchema).optional(),
  stats: z.array(EquipmentStatSchema).optional(),
  sockets: z.array(EquipmentSocketSchema).optional(),
  socketBonus: EquipmentRefSchema.optional(),
  enchant: EquipmentRefSchema.optional(),
  randomProperty: EquipmentRefSchema.optional(),
  set: EquipmentRefSchema.optional(),
});

// One character's gear: always the complete list, ordered by slot, never
// paginated — the equipment area holds at most twenty slots.
export const EquipmentPayloadSchema = z.object({
  characterId: z.number(),
  characterName: z.string(),
  items: z.array(EquipmentItemSchema),
});

// Meta carries the echoed locale only: item names are the localized part of the
// answer, everything else is a dictionary key of the game tables.
export const EquipmentMetaSchema = z.object({
  locale: z.string(),
});

export const EquipmentResponseSchema = z.object({
  data: EquipmentPayloadSchema,
  meta: EquipmentMetaSchema,
});

export type EquipmentRef = z.infer<typeof EquipmentRefSchema>;
export type EquipmentDamage = z.infer<typeof EquipmentDamageSchema>;
export type EquipmentStat = z.infer<typeof EquipmentStatSchema>;
export type EquipmentSocket = z.infer<typeof EquipmentSocketSchema>;
export type EquipmentItem = z.infer<typeof EquipmentItemSchema>;
export type EquipmentPayload = z.infer<typeof EquipmentPayloadSchema>;
export type EquipmentMeta = z.infer<typeof EquipmentMetaSchema>;
export type EquipmentResponse = z.infer<typeof EquipmentResponseSchema>;
