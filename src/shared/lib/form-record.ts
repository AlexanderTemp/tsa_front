export type WithoutNulls<Item extends object> = { [Key in keyof Item]?: Exclude<Item[Key], null> }

export function withoutNulls<Item extends object>(record: Item): WithoutNulls<Item> {
  return Object.fromEntries(Object.entries(record).filter(([, value]) => value !== null)) as WithoutNulls<Item>
}
