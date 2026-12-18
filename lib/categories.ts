export const CATEGORY_IDS = ["podatki", "dodatki", "uwv", "svb", "gemeente", "raty"] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export function isCategoryId(value: string): value is CategoryId {
  return (CATEGORY_IDS as readonly string[]).includes(value);
}
